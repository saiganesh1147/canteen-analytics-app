import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SalesLine } from '../components/Charts';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';

interface OrderItem {
  id?: string;
  name: string;
  quantity: number;
  price: number;
  category?: string;
}

interface TopItem {
  menu_item_id: string;
  name: string;
  total_quantity: number;
  total_revenue: number;
  category: string;
}

export default function ItemsScreen() {
  const { theme } = useTheme();
  const [topItems, setTopItems] = useState<TopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<number[]>([100,150,120,160,180,200,220]);
  const [timeRange, setTimeRange] = useState<'1w' | '1m' | '1y' | 'all'>('1w');

  useEffect(() => {
    const fetchTopItems = async () => {
      try {
        setLoading(true);
        
        // Calculate date range based on timeRange
        const now = new Date();
        let startDate: Date;
        
        switch (timeRange) {
          case '1w':
            startDate = new Date(now);
            startDate.setDate(now.getDate() - 7);
            break;
          case '1m':
            startDate = new Date(now);
            startDate.setMonth(now.getMonth() - 1);
            break;
          case '1y':
            startDate = new Date(now);
            startDate.setFullYear(now.getFullYear() - 1);
            break;
          case 'all':
            startDate = new Date('2020-01-01'); // Very early date to get all data
            break;
          default:
            startDate = new Date(now);
            startDate.setDate(now.getDate() - 7);
        }
        
        
        // Fetch order items with menu item details using proper joins
        const { data: orderItems, error } = await supabase
          .from('order_items')
          .select(`
            id,
            quantity,
            price,
            order_id,
            orders!inner(
              id,
              total_amount,
              payment_status,
              created_at
            ),
            menu_items!inner(
              id,
              name,
              description,
              categories!inner(
                id,
                name
              )
            )
          `)
          .eq('orders.payment_status', 'completed')
          .gte('orders.created_at', startDate.toISOString())
          .lte('orders.created_at', now.toISOString())
          .order('created_at', { ascending: false });




        // Create maps to track items and categories
        const itemsMap = new Map<string, TopItem>();
        const categoryMap = new Map<string, { name: string; total_quantity: number; total_revenue: number }>();

        // Process each order item
        orderItems.forEach((orderItem: any) => {
          const itemName = orderItem.menu_items?.name || 'Unknown Item';
          const category = orderItem.menu_items?.categories?.name || 'General';
          const quantity = orderItem.quantity || 0;
          const price = Number(orderItem.price) || 0;
          const revenue = quantity * price;

          if (itemsMap.has(itemName)) {
            const existing = itemsMap.get(itemName)!;
            existing.total_quantity += quantity;
            existing.total_revenue += revenue;
          } else {
            itemsMap.set(itemName, {
              id: orderItem.menu_items?.id || orderItem.id,
              name: itemName,
              total_quantity: quantity,
              total_revenue: revenue,
              category: category,
              price: price
            });
          }
          
        });

        // Convert map to array and sort by revenue
        const topItemsData = Array.from(itemsMap.values())
          .sort((a, b) => b.total_revenue - a.total_revenue)
          .slice(0, 10);
        setTopItems(topItemsData);

        // Generate chart data from top items - ensure valid numbers
        const chartData = topItemsData.slice(0, 7).map(item => {
          const quantity = item.total_quantity || 0;
          return isNaN(quantity) || !isFinite(quantity) ? 0 : quantity;
        });
        
        // Ensure we have at least 7 data points for the chart
        while (chartData.length < 7) {
          chartData.push(0);
        }
        
        setChartData(chartData);

      } catch (error) {
        console.error('Error fetching top items:', error);
        setTopItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTopItems();
  }, [timeRange]);

  const styles = StyleSheet.create({
    container: { paddingBottom: 16 },
    headerContainer: {
      backgroundColor: theme.accent,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 16,
      marginBottom: 16,
    },
    pageTitle: { color: '#ffffff', fontSize: 26, fontWeight: '800' },
    contentPadding: { paddingHorizontal: 16 },
    title: { color: theme.white, fontSize: 20, fontWeight: '700', marginBottom: 12 },
    subTitle: { color: theme.text, fontWeight: '700', marginBottom: 8 },
    card: { backgroundColor: theme.surface, borderRadius: 16, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: theme.border },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: theme.border, paddingHorizontal: 12, backgroundColor: theme.surface },
    firstRow: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
    name: { color: theme.text, flex: 1 },
    meta: { color: theme.muted, width: 100 },
    value: { color: theme.white, fontWeight: '700', width: 80, textAlign: 'right' },
    segmentedContainer: {
      flexDirection: 'row',
      backgroundColor: theme.background,
      borderRadius: 12,
      padding: 6,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: theme.border,
    },
    segment: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      alignItems: 'center',
    },
    segmentActive: {
      backgroundColor: theme.accent,
    },
    segmentText: {
      color: theme.text,
      fontWeight: '600',
      fontSize: 14,
    },
    segmentTextActive: {
      color: theme.white,
    },
    segmentDisabled: {
      opacity: 0.5,
    },
    segmentTextDisabled: {
      opacity: 0.5,
    },
    loadingContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 40,
    },
    loadingText: {
      color: theme.text,
      marginTop: 12,
      fontSize: 16,
    },
  });

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.accent }} edges={['top']}>
        <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text style={{ color: theme.white, marginTop: 16 }}>Loading top items...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.accent }} edges={['top']}>
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
      data={topItems}
      keyExtractor={(item, index) => item.menu_item_id || index.toString()}
      ListHeaderComponent={
        <>
          <View style={styles.headerContainer}>
            <Text style={styles.pageTitle}>Items</Text>
          </View>
          <View style={styles.contentPadding}>
          <Text style={styles.title}>Top Selling Items</Text>
          
          {/* Time Range Filter */}
          <View style={styles.segmentedContainer}>
            {(['1w', '1m', '1y', 'all'] as const).map((range) => (
              <TouchableOpacity
                key={range}
                style={[
                  styles.segment,
                  timeRange === range && styles.segmentActive,
                  loading && styles.segmentDisabled
                ]}
                onPress={() => !loading && setTimeRange(range)}
                disabled={loading}
              >
                <Text style={[
                  styles.segmentText,
                  timeRange === range && styles.segmentTextActive,
                  loading && styles.segmentTextDisabled
                ]}>
                  {range === '1w' ? 'Week' : 
                   range === '1m' ? 'Month' : 
                   range === '1y' ? 'Year' : 'All'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Loading items...</Text>
            </View>
          ) : (
            <>
              <View style={styles.card}>
                <SalesLine data={chartData} />
              </View>
              <View style={[styles.card, { marginBottom: 0 }]}> 
                <Text style={styles.subTitle}>Items</Text>
              </View>
            </>
          )}
          </View>
        </>
      }
      renderItem={({ item, index }) => (
        <View style={[styles.row, index === 0 ? styles.firstRow : null]}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.meta}>{item.total_quantity} sold</Text>
          <Text style={styles.value}>₹{item.total_revenue}</Text>
        </View>
      )}
      ListFooterComponent={<View style={{ height: 16 }} />}
    />
    </SafeAreaView>
  );
}


