import React, { useEffect, useMemo, useState, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { StatCard } from '../components/StatCard';
import { SalesLine, WeeklyBars } from '../components/Charts';
import { theme } from '../components/Theme';
import { supabase } from '../supabase/client';
import { Segmented } from '../components/Segmented';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Animated } from 'react-native';

export default function Dashboard() {
  const [weeklyOrders, setWeeklyOrders] = useState<number[] | null>(null);
  const [weeklyLabels, setWeeklyLabels] = useState<string[] | null>(null);
  const [last5Orders, setLast5Orders] = useState<number[] | null>(null);
  const [last5Labels, setLast5Labels] = useState<string[] | null>(null);
  const [revenueSeries, setRevenueSeries] = useState<number[] | null>(null);
  const [revenueLabels, setRevenueLabels] = useState<string[] | null>(null);
  const [totalOrders, setTotalOrders] = useState<number | null>(null);
  const [uniqueCustomers, setUniqueCustomers] = useState<number | null>(null);
  const [range, setRange] = useState<'1d'|'1w'|'1m'|'1y'|'all'>('1d');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [totalSales, setTotalSales] = useState<number>(0);
  const [avgOrderValue, setAvgOrderValue] = useState<number>(0);
  const animOrders = useState(new Animated.Value(0))[0];
  const animCustomers = useState(new Animated.Value(0))[0];
  const [momGrowthPct, setMomGrowthPct] = useState<number>(0);
  const [ordersGrowthPct, setOrdersGrowthPct] = useState<number>(0);
  const [customersGrowthPct, setCustomersGrowthPct] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [animatedRevenue, setAnimatedRevenue] = useState<number>(0);
  const [animatedOrders, setAnimatedOrders] = useState<number>(0);
  const [animatedCustomers, setAnimatedCustomers] = useState<number>(0);

  useEffect(() => {
    const fetchMetrics = async () => {
      setIsLoading(true);
      
      const now = new Date();
      let start = new Date(now);
      let labels: string[] = [];
      let points = 7;
      switch (range) {
        case '1d':
          points = 24;
          start.setHours(0,0,0,0);
          labels = Array.from({ length: 24 }, (_, i) => `${i}`);
          break;
        case '1m':
          points = 30;
          start.setDate(now.getDate() - 29);
          labels = Array.from({ length: points }, (_, i) => `D${i+1}`);
          break;
        case '1y':
          points = 12;
          start = new Date(now.getFullYear(), 0, 1);
          labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
          break;
        case 'all':
          points = 7; // Show last 7 days for chart, but totals will be ALL data
          start.setDate(now.getDate() - 6);
          labels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
          break;
        default:
          points = 7;
          start.setDate(now.getDate() - 6);
          labels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
      }

      // Compute start/end for 1d relative to selectedDate (using UTC to match Supabase)
      const windowNow = new Date();
      const startForDay = new Date(selectedDate);
      startForDay.setUTCHours(0,0,0,0);
      const endForDay = new Date(selectedDate);
      endForDay.setUTCHours(23,59,59,999);

      const { data: orders, error } = await supabase
        .from('orders')
        .select('created_at,total_amount,user_id,status,payment_status')
        .gte('created_at', range === 'all' ? '2020-01-01' : (range === '1d' ? startForDay : start).toISOString())
        .lte('created_at', range === 'all' ? now.toISOString() : (range === '1d' ? endForDay : now).toISOString())
        .eq('payment_status', 'completed')
        .order('created_at', { ascending: false })
        .limit(range === 'all' ? 2000 : range === '1y' ? 1000 : range === '1m' ? 500 : 100);

      if (error) {
        // Fallback to mock if RLS blocks or network fails
        setWeeklyOrders([20, 45, 28, 80, 99, 43, 65]);
        setRevenueSeries([120, 140, 135, 140, 160, 180, 220]);
        setTotalOrders(4818);
        setUniqueCustomers(1228);
        return;
      }

      const buckets = Array(points).fill(0) as number[];
      const revenue = Array(points).fill(0) as number[];

      const indexFor = (d: Date) => {
        if (range === '1d') {
          return d.getUTCHours(); // Use UTC hours to match our UTC date filtering
        }
        if (range === '1m') {
          const diff = Math.floor((d.getTime() - start.getTime()) / (24*60*60*1000));
          return Math.max(0, Math.min(points-1, diff));
        }
        if (range === '1y') {
          return d.getUTCMonth(); // Use UTC month
        }
        if (range === 'all') {
          // For "All", show last 7 days in chart but totals include all data
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - 6);
          weekStart.setUTCHours(0,0,0,0);
          const diff = Math.floor((d.getTime() - weekStart.getTime()) / (24*60*60*1000));
          return Math.max(0, Math.min(6, diff));
        }
        const diff = Math.floor((d.getTime() - start.getTime()) / (24*60*60*1000));
        return Math.max(0, Math.min(points-1, diff));
      };

      // Calculate totals separately from chart buckets
      const unique = new Set<string>();
      let ordersCount = 0;
      let salesSum = 0;
      
      orders?.forEach((o) => {
        const d = new Date(o.created_at as unknown as string);
        const idx = indexFor(d);
        
        // Only add to buckets if the index is valid for the current range
        if (idx >= 0 && idx < points) {
          buckets[idx] += 1;
          const amt = Number(o.total_amount ?? 0);
          revenue[idx] += amt;
        }
        
        // Always count totals for the entire time range
        salesSum += Number(o.total_amount ?? 0);
        ordersCount += 1;
        if (o.user_id) unique.add(String(o.user_id));
      });

      setWeeklyOrders(buckets);
      setWeeklyLabels(labels);
      setRevenueSeries(revenue);
      setRevenueLabels(labels);
      setTotalOrders(ordersCount);
      setUniqueCustomers(unique.size);
      setTotalSales(salesSum);
      setAvgOrderValue(ordersCount > 0 ? salesSum / ordersCount : 0);

      // animate values
      Animated.timing(animOrders, { toValue: ordersCount, duration: 300, useNativeDriver: false }).start();
      Animated.timing(animCustomers, { toValue: unique.size, duration: 300, useNativeDriver: false }).start();
      
      setIsLoading(false);

      // compute growth vs previous window
      const prevStartBase = (range === '1d' ? startForDay : start);
      const prevEndBase = (range === '1d' ? endForDay : now);
      const duration = prevEndBase.getTime() - prevStartBase.getTime();
      const pStart = new Date(prevStartBase.getTime() - duration);
      const pEnd = new Date(prevEndBase.getTime() - duration);
      const { data: prevOrders } = await supabase
        .from('orders')
        .select('total_amount,created_at,user_id,status,payment_status')
        .gte('created_at', pStart.toISOString())
        .lte('created_at', pEnd.toISOString())
        .eq('payment_status', 'completed')
        .limit(100);
      const prevSum = (prevOrders || []).reduce((a: number, o: any) => a + Number(o.total_amount || 0), 0);
      const growth = prevSum > 0 ? ((salesSum - prevSum) / prevSum) * 100 : 0;
      setMomGrowthPct(growth);

      // orders growth and customers growth
      const prevOrdersCount = (prevOrders || []).length;
      setOrdersGrowthPct(prevOrdersCount > 0 ? ((ordersCount - prevOrdersCount) / prevOrdersCount) * 100 : 0);

      const prevUnique = new Set<string>();
      (prevOrders || []).forEach((o: any) => {
        if (o.user_id) prevUnique.add(String(o.user_id));
      });
      const prevUniqueCount = prevUnique.size;
      setCustomersGrowthPct(prevUniqueCount > 0 ? ((unique.size - prevUniqueCount) / prevUniqueCount) * 100 : 0);

      // Last 5 days orders for "Orders" chart (labels as weekdays)
      const dLabels: string[] = [];
      const dData: number[] = [];
      for (let i = 4; i >= 0; i--) {
        const dayStart = new Date();
        dayStart.setHours(0,0,0,0);
        dayStart.setDate(dayStart.getDate() - i);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23,59,59,999);
        const count = (orders || []).filter((o: any) => {
          const t = new Date(o.created_at).getTime();
          return t >= dayStart.getTime() && t <= dayEnd.getTime();
        }).length;
        const wd = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dayStart.getDay()];
        dLabels.push(wd);
        dData.push(count);
      }
      setLast5Labels(dLabels);
      setLast5Orders(dData);
    };
    fetchMetrics();

    // Realtime updates
    const channel = supabase
      .channel('orders-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => fetchMetrics())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [range, selectedDate]);

  // Animate revenue number
  useEffect(() => {
    const animateRevenue = () => {
      const startValue = 0;
      const endValue = totalSales || 0;
      const duration = 1000; // 1 second
      const steps = 60; // 60 steps for smooth animation
      const stepDuration = duration / steps;
      const stepValue = (endValue - startValue) / steps;
      
      let currentStep = 0;
      const timer = setInterval(() => {
        currentStep++;
        const currentValue = startValue + (stepValue * currentStep);
        setAnimatedRevenue(Math.round(currentValue));
        
        if (currentStep >= steps) {
          setAnimatedRevenue(endValue);
          clearInterval(timer);
        }
      }, stepDuration);
    };

    if (totalSales > 0) {
      animateRevenue();
    }
  }, [totalSales]);

  // Animate orders number
  useEffect(() => {
    const animateOrders = () => {
      const startValue = 0;
      const endValue = totalOrders || 0;
      const duration = 800; // 0.8 seconds
      const steps = 50; // 50 steps for smooth animation
      const stepDuration = duration / steps;
      const stepValue = (endValue - startValue) / steps;
      
      let currentStep = 0;
      const timer = setInterval(() => {
        currentStep++;
        const currentValue = startValue + (stepValue * currentStep);
        setAnimatedOrders(Math.round(currentValue));
        
        if (currentStep >= steps) {
          setAnimatedOrders(endValue);
          clearInterval(timer);
        }
      }, stepDuration);
    };

    if (totalOrders > 0) {
      animateOrders();
    }
  }, [totalOrders]);

  // Animate customers number
  useEffect(() => {
    const animateCustomers = () => {
      const startValue = 0;
      const endValue = uniqueCustomers || 0;
      const duration = 600; // 0.6 seconds
      const steps = 40; // 40 steps for smooth animation
      const stepDuration = duration / steps;
      const stepValue = (endValue - startValue) / steps;
      
      let currentStep = 0;
      const timer = setInterval(() => {
        currentStep++;
        const currentValue = startValue + (stepValue * currentStep);
        setAnimatedCustomers(Math.round(currentValue));
        
        if (currentStep >= steps) {
          setAnimatedCustomers(endValue);
          clearInterval(timer);
        }
      }, stepDuration);
    };

    if (uniqueCustomers > 0) {
      animateCustomers();
    }
  }, [uniqueCustomers]);
  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.pageTitle}>Canteen Overview</Text>
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => setShowPicker(true)}><Text style={styles.actionText}>Filter</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]} onPress={() => Alert.alert('Export', 'Exporting...')}><Text style={[styles.actionText, styles.primaryText]}>Export</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#ef4444' }]} onPress={async () => {
          try {
            await supabase.auth.signOut();
            console.log('Manual logout successful');
          } catch (error) {
            console.log('Logout error:', error);
          }
        }}><Text style={[styles.actionText, { color: theme.white }]}>Logout</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Total Revenue</Text>
        <Segmented
          options={[
            { key: '1d', label: 'Today' },
            { key: '1w', label: 'Week' },
            { key: '1m', label: 'Month' },
            { key: '1y', label: 'Year' },
            { key: 'all', label: 'All' },
          ] as const}
          value={range}
          onChange={(val) => setRange(val)}
          style={{ marginTop: 8, marginBottom: 8 }}
        />
        <Text style={styles.kpi}>{formatINR(animatedRevenue)}</Text>
        <Text style={momGrowthPct >= 0 ? styles.trendPositive : styles.trendNegative}>
          {(momGrowthPct >= 0 ? '+' : '') + momGrowthPct.toFixed(1)}% from last {rangeLabel(range)}
        </Text>
        <SalesLine data={revenueSeries ?? [120, 140, 135, 140, 160, 180, 220]} labels={revenueLabels ?? undefined} />
      </View>

      <View style={styles.grid}>
        <View style={{ flex: 1 }}>
          <StatCard
            label="Total Orders"
            value={animatedOrders.toLocaleString()}
            trend={`${ordersGrowthPct >= 0 ? '+' : ''}${ordersGrowthPct.toFixed(1)}%`}
            positive={(ordersGrowthPct ?? 0) >= 0}
          />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard
            label="Customers"
            value={animatedCustomers.toLocaleString()}
            trend={`${customersGrowthPct >= 0 ? '+' : ''}${customersGrowthPct.toFixed(1)}%`}
            positive={(customersGrowthPct ?? 0) >= 0}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Orders</Text>
        <WeeklyBars data={last5Orders ?? [0,0,0,0,0]} labels={last5Labels ?? ['','','','','']} />
      </View>
    </ScrollView>
    {showPicker && (
      <DateTimePicker
        value={selectedDate}
        mode="date"
        display="spinner"
        onChange={(_, d) => {
          if (d) setSelectedDate(d);
          setShowPicker(false);
        }}
      />
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: theme.background, paddingBottom: 32 },
  pageTitle: { color: theme.white, fontSize: 22, fontWeight: '700', marginBottom: 12 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#1b1e24', borderRadius: 12 },
  primaryBtn: { backgroundColor: theme.accent },
  actionText: { color: theme.text, fontWeight: '600' },
  primaryText: { color: theme.white },
  card: { backgroundColor: theme.surface, borderRadius: 16, padding: 12, marginTop: 14, borderWidth: 1, borderColor: theme.border },
  cardTitle: { color: theme.text, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  kpi: { color: theme.white, fontSize: 26, fontWeight: '800', marginBottom: 4 },
  trendPositive: { color: theme.positive, marginBottom: 8, fontWeight: '600' },
  trendNegative: { color: '#ef4444', marginBottom: 8, fontWeight: '600' },
  grid: { flexDirection: 'row', gap: 12, marginTop: 14 },
});

function formatINR(amount: number) {
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `₹${amount.toFixed(2)}`;
  }
}

function rangeLabel(r: '1d'|'1w'|'1m'|'1y'|'all') {
  switch (r) {
    case '1d': return 'day';
    case '1w': return 'week';
    case '1m': return 'month';
    case '1y': return 'year';
    default: return 'week';
  }
}


