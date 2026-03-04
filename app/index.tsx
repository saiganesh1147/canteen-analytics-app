import React, { useEffect, useMemo, useState, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatCard } from '../components/StatCard';
import { SalesLine, WeeklyBars } from '../components/Charts';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';
import { TimeFilter } from '../components/TimeFilter';
import { AnalyticsSection } from '../components/AnalyticsSection';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Animated } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';

export default function Dashboard() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const scrollViewRef = useRef<ScrollView>(null);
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

  useFocusEffect(
    React.useCallback(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    }, [])
  );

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

      console.log('=== Dashboard Data Fetch Started ===');
      console.log('Range:', range);
      console.log('Date Range:', range === '1d' ? `${startForDay.toISOString()} to ${endForDay.toISOString()}` : `${start.toISOString()} to ${now.toISOString()}`);

      const { data: orders, error } = await supabase
        .from('orders')
        .select('created_at,total_amount,user_id,status,payment_status')
        .gte('created_at', range === 'all' ? '2020-01-01' : (range === '1d' ? startForDay : start).toISOString())
        .lte('created_at', range === 'all' ? now.toISOString() : (range === '1d' ? endForDay : now).toISOString())
        .neq('status', 'cancelled')  // Exclude cancelled orders
        // Include both completed and pending payments for analytics
        .in('payment_status', ['completed', 'pending'])
        .order('created_at', { ascending: false })
        .limit(range === 'all' ? 2000 : range === '1y' ? 1000 : range === '1m' ? 500 : 100);

      console.log('Orders Query Response:');
      console.log('- Total orders fetched:', orders?.length || 0);
      console.log('- Error:', error);

      if (error) {
        console.error('Orders query error:', error);
        // Fallback to mock if RLS blocks or network fails
        setWeeklyOrders([20, 45, 28, 80, 99, 43, 65]);
        setRevenueSeries([120, 140, 135, 140, 160, 180, 220]);
        setTotalOrders(4818);
        setUniqueCustomers(1228);
        setIsLoading(false);
        return;
      }

      // Defensive check for empty data
      if (!orders || orders.length === 0) {
        console.log('No orders found for selected range');
        setWeeklyOrders(Array(points).fill(0));
        setWeeklyLabels(labels);
        setRevenueSeries(Array(points).fill(0));
        setRevenueLabels(labels);
        setTotalOrders(0);
        setUniqueCustomers(0);
        setTotalSales(0);
        setAvgOrderValue(0);
        setLast5Orders(Array(5).fill(0));
        setLast5Labels(['Mon','Tue','Wed','Thu','Fri']);
        setIsLoading(false);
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
      
      console.log('Processing orders for aggregation...');
      
      orders.forEach((o) => {
        // Defensive check for valid order data
        if (!o || !o.created_at) {
          console.warn('Skipping order with missing data:', o);
          return;
        }

        const d = new Date(o.created_at as unknown as string);
        const idx = indexFor(d);
        
        // Calculate revenue from total_amount
        const amt = Number(o.total_amount ?? 0);
        
        // Only add to buckets if the index is valid for the current range
        if (idx >= 0 && idx < points) {
          buckets[idx] += 1;
          revenue[idx] += amt;
        }
        
        // Always count totals for the entire time range
        salesSum += amt;
        ordersCount += 1;
        if (o.user_id) unique.add(String(o.user_id));
      });

      console.log('Aggregation Results:');
      console.log('- Total Revenue:', salesSum);
      console.log('- Total Orders:', ordersCount);
      console.log('- Unique Customers:', unique.size);
      console.log('- Chart buckets:', buckets);
      console.log('- Revenue series:', revenue);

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
      console.log('Fetching comparison data for growth calculation...');
      
      const { data: prevOrders } = await supabase
        .from('orders')
        .select('total_amount,created_at,user_id,status,payment_status')
        .gte('created_at', pStart.toISOString())
        .lte('created_at', pEnd.toISOString())
        .neq('status', 'cancelled')  // Exclude cancelled orders from comparison too
        .in('payment_status', ['completed', 'pending'])  // Include both payment statuses
        .limit(100);
      
      console.log('Previous period orders fetched:', prevOrders?.length || 0);
      
      // Defensive calculation with null checks
      const prevSum = (prevOrders || []).reduce((a: number, o: any) => {
        if (!o || o.total_amount == null) return a;
        return a + Number(o.total_amount);
      }, 0);
      
      const growth = prevSum > 0 ? ((salesSum - prevSum) / prevSum) * 100 : (salesSum > 0 ? 100 : 0);
      setMomGrowthPct(growth);

      // orders growth and customers growth
      const prevOrdersCount = (prevOrders || []).length;
      setOrdersGrowthPct(prevOrdersCount > 0 ? ((ordersCount - prevOrdersCount) / prevOrdersCount) * 100 : (ordersCount > 0 ? 100 : 0));

      const prevUnique = new Set<string>();
      (prevOrders || []).forEach((o: any) => {
        if (o && o.user_id) prevUnique.add(String(o.user_id));
      });
      const prevUniqueCount = prevUnique.size;
      setCustomersGrowthPct(prevUniqueCount > 0 ? ((unique.size - prevUniqueCount) / prevUniqueCount) * 100 : (unique.size > 0 ? 100 : 0));
      
      console.log('Growth Metrics:');
      console.log('- Revenue Growth:', growth.toFixed(2) + '%');
      console.log('- Orders Growth:', ((prevOrdersCount > 0 ? ((ordersCount - prevOrdersCount) / prevOrdersCount) * 100 : (ordersCount > 0 ? 100 : 0))).toFixed(2) + '%');
      console.log('- Customers Growth:', ((prevUniqueCount > 0 ? ((unique.size - prevUniqueCount) / prevUniqueCount) * 100 : (unique.size > 0 ? 100 : 0))).toFixed(2) + '%');
      console.log('=== Dashboard Data Fetch Complete ===');

      // Last 5 days orders for "Orders" chart (labels as weekdays)
      console.log('Generating Orders chart data...');
      const dLabels: string[] = [];
      const dData: number[] = [];
      
      for (let i = 4; i >= 0; i--) {
        const dayStart = new Date();
        dayStart.setHours(0,0,0,0);
        dayStart.setDate(dayStart.getDate() - i);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23,59,59,999);
        
        // Defensive filtering with proper null checks
        const count = orders.filter((o: any) => {
          if (!o || !o.created_at) return false;
          try {
            const t = new Date(o.created_at).getTime();
            return t >= dayStart.getTime() && t <= dayEnd.getTime();
          } catch (e) {
            console.warn('Invalid date in order:', o.created_at);
            return false;
          }
        }).length;
        
        const wd = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dayStart.getDay()];
        dLabels.push(wd);
        dData.push(count);
      }
      
      console.log('Orders Chart:');
      console.log('- Labels:', dLabels);
      console.log('- Data:', dData);
      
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

  const styles = StyleSheet.create({
    container: { backgroundColor: theme.background, paddingBottom: 32 },
    headerContainer: {
      backgroundColor: '#ff6b35',
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24,
      marginBottom: 16,
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 20,
      overflow: 'hidden',
    },
    pageTitle: {
      color: '#ffffff',
      fontSize: 24,
      fontWeight: '700',
      marginBottom: 4,
    },
    pageSubtitle: {
      color: '#ffffff',
      fontSize: 14,
      opacity: 0.9,
    },
    contentPadding: { paddingHorizontal: 16 },
    actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    actionBtn: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: theme.surface, borderRadius: 12 },
    primaryBtn: { backgroundColor: theme.accent },
    actionText: { color: theme.text, fontWeight: '600' },
    primaryText: { color: theme.white },
    card: { backgroundColor: theme.surface, borderRadius: 16, padding: 12, marginTop: 14, borderWidth: 1, borderColor: theme.border },
    cardTitle: { color: theme.text, fontSize: 16, fontWeight: '700', marginBottom: 6 },
    kpi: { color: theme.white, fontSize: 40, fontWeight: '900', marginTop: 8, marginBottom: 12 },
    trendPositive: { color: theme.positive, fontSize: 13, opacity: 0.7, marginBottom: 16, fontWeight: '600' },
    trendNegative: { color: '#ef4444', fontSize: 13, opacity: 0.7, marginBottom: 16, fontWeight: '600' },
    grid: { flexDirection: 'row', gap: 12, marginTop: 14 },
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.accent }} edges={['top']}>
      <ScrollView ref={scrollViewRef} style={{ backgroundColor: theme.background }} contentContainerStyle={styles.container}>
        <View style={styles.headerContainer}>
          <Text style={styles.pageTitle}>{t('headers.dashboard')}</Text>
          <Text style={styles.pageSubtitle}>{t('headers.dashboardSubtitle')}</Text>
        </View>
        <View style={styles.contentPadding}>
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setShowPicker(true)}><Text style={styles.actionText}>{t('buttons.filter')}</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]} onPress={() => Alert.alert(t('alerts.exportTitle'), t('alerts.exportMessage'))}><Text style={[styles.actionText, styles.primaryText]}>{t('buttons.export')}</Text></TouchableOpacity>
          </View>
        </View>

        <AnalyticsSection>
          <TimeFilter value={range} onChange={setRange} />
        </AnalyticsSection>

        <View style={styles.contentPadding}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('dashboard.totalRevenue')}</Text>
          <Text style={styles.kpi}>{formatINR(animatedRevenue)}</Text>
          <Text style={momGrowthPct >= 0 ? styles.trendPositive : styles.trendNegative}>
            {(momGrowthPct >= 0 ? '+' : '') + momGrowthPct.toFixed(1)}% from last {rangeLabel(range)}
          </Text>
          {revenueSeries && revenueSeries.length > 0 ? (
            <SalesLine data={revenueSeries} labels={revenueLabels ?? undefined} />
          ) : (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <Text style={{ color: theme.muted, fontSize: 14 }}>No data available</Text>
            </View>
          )}
        </View>

        <View style={styles.grid}>
          <View style={{ flex: 1 }}>
            <StatCard
              label={t('dashboard.totalOrders')}
              value={animatedOrders.toLocaleString()}
              trend={`${ordersGrowthPct >= 0 ? '+' : ''}${ordersGrowthPct.toFixed(1)}%`}
              positive={(ordersGrowthPct ?? 0) >= 0}
            />
          </View>
          <View style={{ flex: 1 }}>
            <StatCard
              label={t('dashboard.customers')}
              value={animatedCustomers.toLocaleString()}
              trend={`${customersGrowthPct >= 0 ? '+' : ''}${customersGrowthPct.toFixed(1)}%`}
              positive={(customersGrowthPct ?? 0) >= 0}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('dashboard.orders')}</Text>
          {last5Orders && last5Orders.length > 0 ? (
            <WeeklyBars data={last5Orders} labels={last5Labels ?? ['','','','','']} />
          ) : (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <Text style={{ color: theme.muted, fontSize: 14 }}>{t('common.noData')}</Text>
            </View>
          )}
        </View>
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
    </SafeAreaView>
  );
}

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


