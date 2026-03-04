import React, { useEffect, useState, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, RefreshControl, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { TimeFilter as TimeFilterComponent } from '../components/TimeFilter';
import { AnalyticsSection } from '../components/AnalyticsSection';
import { ScreenHeader } from '../components/ScreenHeader';
import { SalesLine } from '../components/Charts';

type TimeFilter = '1d' | '1w' | '1m' | '1y' | 'all';

interface TopSellingItem {
  menu_item_id: string;
  item_name: string;
  total_quantity_sold: number;
  order_count: number;
  total_revenue: string;
}

interface SlowMovingItem {
  menu_item_id: string;
  item_name: string;
  category_name?: string;
  total_quantity_sold: number;
  days_since_last_sale: number | null;
}

interface RevenueSummary {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  revenueChange: number;
}

interface CategoryPerformance {
  category: string;
  revenue: number;
  percentage: number;
}

export default function ReportsScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollView>(null);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('1w');
  const [topItems, setTopItems] = useState<TopSellingItem[]>([]);
  const [slowMovingItems, setSlowMovingItems] = useState<SlowMovingItem[]>([]);
  const [revenueSummary, setRevenueSummary] = useState<RevenueSummary>({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    revenueChange: 0,
  });
  const [salesTrendData, setSalesTrendData] = useState<number[]>([]);
  const [salesTrendLabels, setSalesTrendLabels] = useState<string[]>([]);
  const [categoryPerformance, setCategoryPerformance] = useState<CategoryPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, [])
  );

  useEffect(() => {
    const fetchData = async () => {
      await Promise.all([
        fetchRevenueSummary(),
        fetchSalesTrend(),
        fetchCategoryPerformance(),
        fetchTopSellingItems(),
        fetchSlowMovingItems()
      ]);
      if (isInitialLoad) {
        setIsInitialLoad(false);
      }
    };
    fetchData();
  }, [timeFilter]);

  const getTimeFilterSQL = (filter: TimeFilter): string => {
    switch (filter) {
      case '1d':
        return "o.created_at >= CURRENT_DATE";
      case '1w':
        return "o.created_at >= NOW() - INTERVAL '7 days'";
      case '1m':
        return "o.created_at >= NOW() - INTERVAL '30 days'";
      case '1y':
        return "o.created_at >= NOW() - INTERVAL '1 year'";
      case 'all':
        return "TRUE";
    }
  };
  const fetchRevenueSummary = async () => {
    try {
      const now = new Date();
      let startDate: Date | null = null;
      let previousStartDate: Date | null = null;

      if (timeFilter === '1d') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        previousStartDate = new Date(startDate.getTime() - 24 * 60 * 60 * 1000);
      } else if (timeFilter === '1w') {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        previousStartDate = new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (timeFilter === '1m') {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        previousStartDate = new Date(startDate.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (timeFilter === '1y') {
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        previousStartDate = new Date(startDate.getTime() - 365 * 24 * 60 * 60 * 1000);
      }

      // Fetch current period orders
      const ordersQuery = supabase
        .from('orders')
        .select('id, total, created_at')
        .eq('payment_status', 'completed');

      if (startDate) {
        ordersQuery.gte('created_at', startDate.toISOString());
      }

      const { data: currentOrders, error: currentError } = await ordersQuery;

      if (currentError) throw currentError;

      const totalRevenue = currentOrders?.reduce((sum, order) => sum + (Number(order.total) || 0), 0) || 0;
      const totalOrders = currentOrders?.length || 0;
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Fetch previous period for comparison
      let revenueChange = 0;
      if (previousStartDate && startDate) {
        const prevQuery = supabase
          .from('orders')
          .select('total')
          .eq('payment_status', 'completed')
          .gte('created_at', previousStartDate.toISOString())
          .lt('created_at', startDate.toISOString());

        const { data: prevOrders } = await prevQuery;
        const prevRevenue = prevOrders?.reduce((sum, order) => sum + (Number(order.total) || 0), 0) || 0;

        if (prevRevenue > 0) {
          revenueChange = ((totalRevenue - prevRevenue) / prevRevenue) * 100;
        } else if (totalRevenue > 0) {
          revenueChange = 100;
        }
      }

      setRevenueSummary({
        totalRevenue,
        totalOrders,
        averageOrderValue,
        revenueChange,
      });
    } catch (error) {
      console.error('Error fetching revenue summary:', error);
    }
  };

  const fetchSalesTrend = async () => {
    try {
      const now = new Date();
      let days = 7;
      
      if (timeFilter === '1d') days = 24; // 24 hours
      else if (timeFilter === '1w') days = 7;
      else if (timeFilter === '1m') days = 30;
      else if (timeFilter === '1y') days = 12; // 12 months
      else days = 30; // all time default to 30 days

      const dataPoints: number[] = [];
      const labels: string[] = [];

      for (let i = days - 1; i >= 0; i--) {
        let startDate: Date;
        let endDate: Date;
        let label: string;

        if (timeFilter === '1d') {
          // Hourly for today
          const hour = now.getHours() - i;
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.max(0, hour));
          endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
          label = `${startDate.getHours()}h`;
        } else if (timeFilter === '1y') {
          // Monthly for year
          const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
          startDate = monthDate;
          endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
          label = monthDate.toLocaleDateString('en', { month: 'short' });
        } else {
          // Daily
          const dayDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
          startDate = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate());
          endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
          label = dayDate.toLocaleDateString('en', { month: 'short', day: 'numeric' });
        }

        const { data, error } = await supabase
          .from('orders')
          .select('total')
          .eq('payment_status', 'completed')
          .gte('created_at', startDate.toISOString())
          .lt('created_at', endDate.toISOString());

        if (!error) {
          const revenue = data?.reduce((sum, order) => sum + (Number(order.total) || 0), 0) || 0;
          dataPoints.push(revenue);
          labels.push(label);
        } else {
          dataPoints.push(0);
          labels.push(label);
        }
      }

      setSalesTrendData(dataPoints);
      setSalesTrendLabels(labels);
    } catch (error) {
      console.error('Error fetching sales trend:', error);
    }
  };

  const fetchCategoryPerformance = async () => {
    try {
      const now = new Date();
      let startDate: Date | null = null;

      if (timeFilter === '1d') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (timeFilter === '1w') {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (timeFilter === '1m') {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (timeFilter === '1y') {
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      }

      // Fetch orders in the time range
      const ordersQuery = supabase
        .from('orders')
        .select('id')
        .eq('payment_status', 'completed');

      if (startDate) {
        ordersQuery.gte('created_at', startDate.toISOString());
      }

      const { data: orders } = await ordersQuery;
      const orderIds = orders?.map(o => o.id) || [];

      if (orderIds.length === 0) {
        setCategoryPerformance([]);
        return;
      }

      // Fetch order items with menu item and category data
      const { data: orderItems } = await supabase
        .from('order_items')
        .select(`
          quantity,
          price,
          menu_items!inner(
            categories!inner(
              name
            )
          )
        `)
        .in('order_id', orderIds);

      // Aggregate by category
      const categoryMap = new Map<string, number>();

      orderItems?.forEach((item: any) => {
        const categories = item.menu_items?.categories;
        const categoryName = Array.isArray(categories) ? categories[0]?.name : categories?.name;
        
        if (categoryName) {
          const revenue = (Number(item.quantity) || 0) * (Number(item.price) || 0);
          categoryMap.set(categoryName, (categoryMap.get(categoryName) || 0) + revenue);
        }
      });

      const totalRevenue = Array.from(categoryMap.values()).reduce((sum, val) => sum + val, 0);

      const categoryData: CategoryPerformance[] = Array.from(categoryMap.entries())
        .map(([category, revenue]) => ({
          category,
          revenue,
          percentage: totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0,
        }))
        .sort((a, b) => b.revenue - a.revenue);

      setCategoryPerformance(categoryData);
    } catch (error) {
      console.error('Error fetching category performance:', error);
    }
  };
  const fetchTopSellingItems = async () => {
    try {
      if (isInitialLoad) {
        setLoading(true);
      }
      setError(null);

      console.log('=== Fetching Top Selling Items ===');
      console.log('Time Filter:', timeFilter);
      
      // Query using RPC or direct query with time filtering
      const { data, error: queryError } = await supabase.rpc('get_top_selling_items', {
        time_filter: timeFilter,
        limit_count: 20
      });

      if (queryError) {
        // Fallback to manual aggregation if RPC doesn't exist
        console.log('RPC not found, using manual query. Error:', queryError.message);
        await fetchTopSellingItemsManual();
        return;
      }

      console.log('RPC Response:', data);
      console.log('Number of items returned:', data?.length || 0);
      setTopItems(data || []);
    } catch (err) {
      console.error('Error fetching top selling items:', err);
      setError('Failed to load top selling items');
      setTopItems([]);
    } finally {
      if (isInitialLoad) {
        setLoading(false);
      }
    }
  };

  const fetchTopSellingItemsManual = async () => {
    try {
      console.log('=== Manual Query Started ===');
      
      // Calculate time range
      let startDate: Date | null = null;
      if (timeFilter === '1d') {
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
      } else if (timeFilter === '1w') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
      } else if (timeFilter === '1m') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
      } else if (timeFilter === '1y') {
        startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 1);
      }

      console.log('Time range:', startDate ? startDate.toISOString() : 'All time');

      // First, fetch orders to get valid order IDs (this respects RLS)
      const ordersQuery = supabase
        .from('orders')
        .select('id, created_at, status')
        .neq('status', 'cancelled');

      if (startDate) {
        ordersQuery.gte('created_at', startDate.toISOString());
      }

      const { data: ordersData, error: ordersError } = await ordersQuery;

      console.log('Orders Query Response:');
      console.log('- Orders fetched:', ordersData?.length || 0);
      console.log('- Error:', ordersError);

      if (ordersError) {
        console.error('Orders query error:', ordersError);
        throw ordersError;
      }

      if (!ordersData || ordersData.length === 0) {
        console.log('No orders found for the selected time period');
        setTopItems([]);
        setError(null); // Clear any previous errors
        return;
      }

      // Get order IDs with defensive checks
      const orderIds = ordersData
        .map(o => o?.id)
        .filter((id): id is string => id != null && id !== undefined);
      
      console.log('Valid order IDs count:', orderIds.length);

      // Defensive check: ensure we have valid order IDs
      if (orderIds.length === 0) {
        console.log('No valid order IDs extracted from orders');
        setTopItems([]);
        setError(null);
        return;
      }

      // Fetch order_items for these orders with menu_items info
      const { data: orderItemsData, error: itemsError } = await supabase
        .from('order_items')
        .select(`
          quantity,
          price,
          order_id,
          menu_item_id,
          menu_items!inner (
            id,
            name
          )
        `)
        .in('order_id', orderIds);

      console.log('Order Items Query Response:');
      console.log('- Items fetched:', orderItemsData?.length || 0);
      console.log('- Error:', itemsError);

      if (itemsError) {
        console.error('Order items query error:', itemsError);
        throw itemsError;
      }

      if (!orderItemsData || orderItemsData.length === 0) {
        console.log('No order items found for the selected orders');
        setTopItems([]);
        setError(null);
        return;
      }

      // Aggregate data manually
      const itemMap = new Map<string, TopSellingItem>();
      
      orderItemsData.forEach((item: any) => {
        const menuItemId = item?.menu_item_id;
        
        // Skip items with invalid menu_item_id
        if (!menuItemId) {
          console.warn('Skipping order item with missing menu_item_id:', item);
          return;
        }
        
        const menuItem = Array.isArray(item.menu_items) ? item.menu_items[0] : item.menu_items;
        const itemName = menuItem?.name || 'Unknown';
        
        if (!itemMap.has(menuItemId)) {
          itemMap.set(menuItemId, {
            menu_item_id: menuItemId,
            item_name: itemName,
            total_quantity_sold: 0,
            order_count: 0,
            total_revenue: '0',
          });
        }

        const existing = itemMap.get(menuItemId)!;
        const quantity = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;
        
        existing.total_quantity_sold += quantity;
        existing.order_count += 1;
        
        // Defensive revenue calculation
        const currentRevenue = parseFloat(existing.total_revenue) || 0;
        const itemRevenue = price * quantity;
        existing.total_revenue = (currentRevenue + itemRevenue).toFixed(2);
      });

      // Convert to array and sort
      const sortedItems = Array.from(itemMap.values())
        .sort((a, b) => b.total_quantity_sold - a.total_quantity_sold)
        .slice(0, 20);

      console.log('Aggregated Results:');
      console.log('- Unique items:', itemMap.size);
      console.log('- Top 3 items:', sortedItems.slice(0, 3).map(i => ({ name: i.item_name, qty: i.total_quantity_sold })));

      setTopItems(sortedItems);
    } catch (err) {
      console.error('Error in manual query:', err);
      setError('Failed to load top selling items');
      setTopItems([]);
    }
  };

  const fetchSlowMovingItems = async () => {
    try {
      console.log('=== Fetching Slow-Moving Items ===');
      console.log('Time Filter:', timeFilter);
      
      // Calculate time range
      let startDate: Date | null = null;
      const now = new Date();
      
      if (timeFilter === '1d') {
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
      } else if (timeFilter === '1w') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
      } else if (timeFilter === '1m') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
      } else if (timeFilter === '1y') {
        startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 1);
      }

      console.log('Time range:', startDate ? startDate.toISOString() : 'All time');

      // Fetch all menu items with category info
      const { data: menuItemsData, error: menuError } = await supabase
        .from('menu_items')
        .select(`
          id,
          name,
          category:categories(name)
        `);

      if (menuError) {
        console.error('Menu items query error:', menuError);
        throw menuError;
      }

      if (!menuItemsData || menuItemsData.length === 0) {
        console.log('No menu items found');
        setSlowMovingItems([]);
        return;
      }

      console.log('Total menu items:', menuItemsData.length);

      // Fetch orders in the time range (excluding cancelled)
      const ordersQuery = supabase
        .from('orders')
        .select('id, created_at')
        .neq('status', 'cancelled');

      if (startDate) {
        ordersQuery.gte('created_at', startDate.toISOString());
      }

      const { data: ordersData, error: ordersError } = await ordersQuery;

      if (ordersError) {
        console.error('Orders query error:', ordersError);
        throw ordersError;
      }

      const orderIds = ordersData?.map(o => o.id).filter(id => id != null) || [];
      console.log('Valid order IDs count:', orderIds.length);

      // Fetch order items for these orders
      let orderItemsData: any[] = [];
      if (orderIds.length > 0) {
        const { data, error: itemsError } = await supabase
          .from('order_items')
          .select('menu_item_id, quantity, order_id, orders!inner(created_at)')
          .in('order_id', orderIds);

        if (itemsError) {
          console.error('Order items query error:', itemsError);
        } else {
          orderItemsData = data || [];
        }
      }

      console.log('Order items fetched:', orderItemsData.length);

      // Build sales map: menu_item_id -> { quantity, lastSaleDate }
      const salesMap = new Map<string, { quantity: number; lastSaleDate: Date | null }>();
      
      orderItemsData.forEach((item: any) => {
        const menuItemId = item?.menu_item_id;
        if (!menuItemId) return;

        const quantity = Number(item.quantity) || 0;
        const orderDate = item.orders?.created_at ? new Date(item.orders.created_at) : null;

        if (!salesMap.has(menuItemId)) {
          salesMap.set(menuItemId, { quantity: 0, lastSaleDate: null });
        }

        const existing = salesMap.get(menuItemId)!;
        existing.quantity += quantity;
        
        // Update last sale date if this order is more recent
        if (orderDate && (!existing.lastSaleDate || orderDate > existing.lastSaleDate)) {
          existing.lastSaleDate = orderDate;
        }
      });

      // Process each menu item
      const slowItems: SlowMovingItem[] = [];
      const threshold = timeFilter === '1w' ? 3 : timeFilter === '1m' ? 10 : timeFilter === '1y' ? 30 : 5;

      menuItemsData.forEach((menuItem: any) => {
        const itemId = menuItem.id;
        const sales = salesMap.get(itemId);
        const quantitySold = sales?.quantity || 0;
        const lastSaleDate = sales?.lastSaleDate;

        // Calculate days since last sale
        let daysSinceLastSale: number | null = null;
        if (lastSaleDate) {
          daysSinceLastSale = Math.floor((now.getTime() - lastSaleDate.getTime()) / (1000 * 60 * 60 * 24));
        }

        // Identify slow-moving items:
        // 1. Sold less than threshold units in the period, OR
        // 2. No sales at all (quantity = 0)
        const isSlow = quantitySold < threshold;

        if (isSlow) {
          const categoryData = Array.isArray(menuItem.category) ? menuItem.category[0] : menuItem.category;
          slowItems.push({
            menu_item_id: itemId,
            item_name: menuItem.name || 'Unknown',
            category_name: categoryData?.name,
            total_quantity_sold: quantitySold,
            days_since_last_sale: daysSinceLastSale,
          });
        }
      });

      // Sort: Items with 0 sales first, then by quantity (lowest first)
      slowItems.sort((a, b) => {
        if (a.total_quantity_sold === 0 && b.total_quantity_sold !== 0) return -1;
        if (a.total_quantity_sold !== 0 && b.total_quantity_sold === 0) return 1;
        return a.total_quantity_sold - b.total_quantity_sold;
      });

      console.log('Slow-moving items found:', slowItems.length);
      console.log('Sample slow-moving items:', slowItems.slice(0, 3));

      setSlowMovingItems(slowItems);
    } catch (err) {
      console.error('Error fetching slow-moving items:', err);
      // Don't set error - slow-moving items are optional data
      setSlowMovingItems([]);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchTopSellingItems(), fetchSlowMovingItems()]);
    setRefreshing(false);
  };

  const styles = StyleSheet.create({
    container: { 
      flex: 1,
      backgroundColor: theme.accent
    },
    scrollContent: {
      paddingBottom: 16,
    },
    contentPadding: { paddingHorizontal: 16 },
    header: {
      marginBottom: 16,
    },
    title: { 
      color: theme.white, 
      fontSize: 24, 
      fontWeight: '700', 
      marginBottom: 8,
    },
    subtitle: {
      color: theme.muted,
      fontSize: 14,
    },
    sectionCard: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 16,
      marginTop: 16,
      borderWidth: 1,
      borderColor: theme.border,
    },
    sectionTitle: {
      color: theme.text,
      fontSize: 18,
      fontWeight: '700',
      marginBottom: 16,
    },
    summaryGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    summaryItem: {
      flex: 1,
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.background,
      borderRadius: 12,
    },
    summaryLabel: {
      color: theme.muted,
      fontSize: 12,
      marginBottom: 8,
      textAlign: 'center',
    },
    summaryValue: {
      color: theme.text,
      fontSize: 22,
      fontWeight: '800',
      marginBottom: 4,
    },
    summaryChange: {
      fontSize: 12,
      fontWeight: '600',
    },
    categoryItem: {
      marginBottom: 16,
    },
    categoryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    categoryName: {
      color: theme.text,
      fontSize: 14,
      fontWeight: '600',
    },
    categoryPercentage: {
      color: theme.accent,
      fontSize: 14,
      fontWeight: '700',
    },
    categoryBar: {
      height: 8,
      backgroundColor: theme.background,
      borderRadius: 4,
      overflow: 'hidden',
      marginBottom: 4,
    },
    categoryBarFill: {
      height: '100%',
      borderRadius: 4,
    },
    categoryRevenue: {
      color: theme.muted,
      fontSize: 12,
    },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.border,
      flexDirection: 'row',
      alignItems: 'center',
    },
    rank: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    rankText: {
      color: theme.accent,
      fontWeight: '800',
      fontSize: 14,
    },
    itemInfo: {
      flex: 1,
    },
    itemName: {
      color: theme.white,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: 4,
    },
    itemStats: {
      color: theme.muted,
      fontSize: 13,
    },
    quantityContainer: {
      alignItems: 'flex-end',
    },
    quantity: {
      color: theme.accent,
      fontSize: 20,
      fontWeight: '800',
      marginBottom: 2,
    },
    quantityLabel: {
      color: theme.muted,
      fontSize: 11,
      textTransform: 'uppercase',
    },
    revenue: {
      color: theme.positive,
      fontSize: 12,
      fontWeight: '600',
      marginTop: 4,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: 60,
    },
    loadingText: {
      color: theme.text,
      marginTop: 12,
      fontSize: 16,
    },
    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
      paddingTop: 60,
    },
    errorText: {
      color: theme.negative,
      fontSize: 16,
      marginTop: 12,
      textAlign: 'center',
    },
    retryButton: {
      marginTop: 20,
      backgroundColor: theme.accent,
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 8,
    },
    retryButtonText: {
      color: '#ffffff',
      fontSize: 16,
      fontWeight: '700',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: 60,
    },
    emptyText: {
      color: theme.muted,
      fontSize: 16,
      marginTop: 12,
      textAlign: 'center',
    },
    sectionDivider: {
      height: 1,
      backgroundColor: theme.border,
      marginVertical: 24,
    },
    slowCard: {
      backgroundColor: theme.surface,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.border,
      flexDirection: 'row',
      alignItems: 'center',
    },
    slowItemInfo: {
      flex: 1,
    },
    slowItemName: {
      color: theme.white,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: 4,
    },
    slowItemCategory: {
      color: theme.muted,
      fontSize: 12,
      marginBottom: 4,
    },
    slowItemStats: {
      color: theme.muted,
      fontSize: 13,
    },
    slowBadge: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 6,
      backgroundColor: theme.background,
      alignItems: 'center',
    },
    slowBadgeText: {
      color: theme.negative,
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    slowQuantity: {
      color: theme.muted,
      fontSize: 18,
      fontWeight: '800',
      marginTop: 4,
    },
  });

  const renderItem = ({ item, index }: { item: TopSellingItem; index: number }) => (
    <View style={styles.card}>
      <View style={styles.rank}>
        <Text style={styles.rankText}>#{index + 1}</Text>
      </View>
      
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.item_name}</Text>
        <Text style={styles.itemStats}>
          {item.order_count} orders
        </Text>
      </View>
      
      <View style={styles.quantityContainer}>
        <Text style={styles.quantity}>{item.total_quantity_sold}</Text>
        <Text style={styles.quantityLabel}>SOLD</Text>
        <Text style={styles.revenue}>₹{parseFloat(item.total_revenue).toFixed(0)}</Text>
      </View>
    </View>
  );

  const renderSlowMovingItem = (item: SlowMovingItem) => {
    const getBadgeText = () => {
      if (item.total_quantity_sold === 0) {
        return 'No Sales';
      }
      return 'Low Demand';
    };

    const getDaysSinceText = () => {
      if (item.days_since_last_sale === null) {
        return 'Never sold';
      }
      if (item.days_since_last_sale === 0) {
        return 'Last sold today';
      }
      return `${item.days_since_last_sale} days ago`;
    };

    return (
      <View style={styles.slowCard} key={item.menu_item_id}>
        <View style={styles.slowItemInfo}>
          <Text style={styles.slowItemName}>{item.item_name}</Text>
          {item.category_name && (
            <Text style={styles.slowItemCategory}>{item.category_name}</Text>
          )}
          <Text style={styles.slowItemStats}>
            {getDaysSinceText()}
          </Text>
        </View>
        
        <View style={styles.slowBadge}>
          <Text style={styles.slowBadgeText}>{getBadgeText()}</Text>
          <Text style={styles.slowQuantity}>{item.total_quantity_sold}</Text>
        </View>
      </View>
    );
  };

  if (loading && !refreshing && isInitialLoad) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={{ backgroundColor: theme.background, flex: 1 }}>
          <View style={styles.headerContainer}>
            <Text style={styles.pageTitle}>Reports</Text>
          </View>
          <View style={styles.contentPadding}>
            <View style={styles.header}>
              <Text style={styles.title}>Top Selling Items</Text>
              <Text style={styles.subtitle}>Loading analytics...</Text>
            </View>
          </View>
          <AnalyticsSection>
            <TimeFilterComponent value={timeFilter} onChange={setTimeFilter} />
          </AnalyticsSection>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.accent} />
            <Text style={styles.loadingText}>Loading data...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (error && !refreshing) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Top Selling Items</Text>
          </View>
        </View>
        <AnalyticsSection>
          <TimeFilterComponent value={timeFilter} onChange={setTimeFilter} />
        </AnalyticsSection>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons 
            name="alert-circle-outline" 
            size={64} 
            color={theme.negative} 
          />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchTopSellingItems}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        ref={scrollRef}
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.accent}
          />
        }
      >
        <ScreenHeader 
          title={t('headers.reports')} 
          subtitle={t('headers.reportsSubtitle')} 
        />

        {/* Time Filter */}
        <AnalyticsSection>
          <TimeFilterComponent value={timeFilter} onChange={setTimeFilter} />
        </AnalyticsSection>

        <View style={styles.contentPadding}>
          {/* Revenue Summary Section */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Revenue Summary</Text>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Revenue</Text>
                <Text style={styles.summaryValue}>₹{revenueSummary.totalRevenue.toFixed(0)}</Text>
                {revenueSummary.revenueChange !== 0 && (
                  <Text style={[
                    styles.summaryChange,
                    { color: revenueSummary.revenueChange >= 0 ? theme.positive : theme.negative }
                  ]}>
                    {revenueSummary.revenueChange >= 0 ? '+' : ''}{revenueSummary.revenueChange.toFixed(1)}%
                  </Text>
                )}
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Orders</Text>
                <Text style={styles.summaryValue}>{revenueSummary.totalOrders}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Avg Order Value</Text>
                <Text style={styles.summaryValue}>₹{revenueSummary.averageOrderValue.toFixed(0)}</Text>
              </View>
            </View>
          </View>

          {/* Sales Trend Chart */}
          {salesTrendData.length > 0 && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Sales Trend</Text>
              <SalesLine data={salesTrendData} labels={salesTrendLabels} />
            </View>
          )}

          {/* Top Selling Items */}
          {topItems.length > 0 && (
            <View style={styles.sectionCard}>
              <View style={styles.header}>
                <Text style={styles.sectionTitle}>Top Selling Items</Text>
                <Text style={styles.subtitle}>
                  {topItems.length} items
                </Text>
              </View>
              {topItems.map((item, index) => (
                <View key={item.menu_item_id}>
                  {renderItem({ item, index })}
                </View>
              ))}
            </View>
          )}

          {/* Category Performance */}
          {categoryPerformance.length > 0 && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Category Performance</Text>
              {categoryPerformance.map((cat, index) => (
                <View key={index} style={styles.categoryItem}>
                  <View style={styles.categoryHeader}>
                    <Text style={styles.categoryName}>{cat.category}</Text>
                    <Text style={styles.categoryPercentage}>{cat.percentage.toFixed(0)}%</Text>
                  </View>
                  <View style={styles.categoryBar}>
                    <View 
                      style={[
                        styles.categoryBarFill, 
                        { width: `${cat.percentage}%`, backgroundColor: theme.accent }
                      ]} 
                    />
                  </View>
                  <Text style={styles.categoryRevenue}>₹{cat.revenue.toFixed(0)}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Slow Moving Items */}
          {slowMovingItems.length > 0 && (
            <View style={styles.sectionCard}>
              <View style={styles.header}>
                <Text style={styles.sectionTitle}>Slow-Moving Items</Text>
                <Text style={styles.subtitle}>
                  {slowMovingItems.length} items need attention
                </Text>
              </View>
              {slowMovingItems.map(item => renderSlowMovingItem(item))}
            </View>
          )}

          {/* Empty State */}
          {topItems.length === 0 && !loading && (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons 
                name="chart-bar" 
                size={64} 
                color={theme.muted} 
              />
              <Text style={styles.emptyText}>No sales data available</Text>
              <Text style={[styles.emptyText, { fontSize: 14, marginTop: 4 }]}>
                Orders will appear here once placed
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}




