import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, RefreshControl, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';

type TimeFilter = 'week' | 'month' | 'year' | 'all';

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

export default function ReportsScreen() {
  const { theme } = useTheme();
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('week');
  const [topItems, setTopItems] = useState<TopSellingItem[]>([]);
  const [slowMovingItems, setSlowMovingItems] = useState<SlowMovingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!isInitialLoad) {
        setFilterLoading(true);
      }
      await Promise.all([fetchTopSellingItems(), fetchSlowMovingItems()]);
      if (!isInitialLoad) {
        setFilterLoading(false);
      }
      if (isInitialLoad) {
        setIsInitialLoad(false);
      }
    };
    fetchData();
  }, [timeFilter]);

  const getTimeFilterSQL = (filter: TimeFilter): string => {
    switch (filter) {
      case 'week':
        return "o.created_at >= NOW() - INTERVAL '7 days'";
      case 'month':
        return "o.created_at >= NOW() - INTERVAL '30 days'";
      case 'year':
        return "o.created_at >= NOW() - INTERVAL '1 year'";
      case 'all':
        return "TRUE";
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
      if (timeFilter === 'week') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
      } else if (timeFilter === 'month') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
      } else if (timeFilter === 'year') {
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
      
      if (timeFilter === 'week') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
      } else if (timeFilter === 'month') {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
      } else if (timeFilter === 'year') {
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
      const threshold = timeFilter === 'week' ? 3 : timeFilter === 'month' ? 10 : timeFilter === 'year' ? 30 : 5;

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
    headerContainer: {
      backgroundColor: theme.accent,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 16,
      marginBottom: 16,
    },
    pageTitle: { color: '#ffffff', fontSize: 26, fontWeight: '800' },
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
    filterContainer: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 16,
    },
    filterButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      backgroundColor: theme.surface,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    filterButtonActive: {
      backgroundColor: theme.accent,
      borderColor: theme.accent,
    },
    filterText: {
      color: theme.text,
      fontWeight: '600',
      fontSize: 14,
    },
    filterTextActive: {
      color: theme.white,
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
    filterLoadingOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 999,
    },
    filterLoadingCard: {
      backgroundColor: theme.surface,
      borderRadius: 12,
      padding: 24,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    filterLoadingText: {
      color: theme.white,
      fontSize: 14,
      fontWeight: '600',
      marginTop: 12,
    },
  });

  const renderTimeFilter = () => (
    <View style={styles.filterContainer}>
      {(['week', 'month', 'year', 'all'] as TimeFilter[]).map((filter) => (
        <TouchableOpacity
          key={filter}
          style={[
            styles.filterButton,
            timeFilter === filter && styles.filterButtonActive,
          ]}
          onPress={() => setTimeFilter(filter)}
        >
          <Text
            style={[
              styles.filterText,
              timeFilter === filter && styles.filterTextActive,
            ]}
          >
            {filter === 'week' && 'Week'}
            {filter === 'month' && 'Month'}
            {filter === 'year' && 'Year'}
            {filter === 'all' && 'All Time'}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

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
            {renderTimeFilter()}
          </View>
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
          {renderTimeFilter()}
        </View>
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
      <FlatList
        style={{ backgroundColor: theme.background }}
        data={topItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.menu_item_id}
        ListHeaderComponent={
          <View>
            <View style={styles.headerContainer}>
              <Text style={styles.pageTitle}>Reports</Text>
            </View>
            <View style={styles.contentPadding}>
              <View style={styles.header}>
                <Text style={styles.title}>Top Selling Items</Text>
                <Text style={styles.subtitle}>
                  {topItems.length} items • {timeFilter === 'week' ? 'Last 7 days' : timeFilter === 'month' ? 'Last 30 days' : timeFilter === 'year' ? 'Last year' : 'All time'}
                </Text>
              </View>
              {renderTimeFilter()}
            </View>
          </View>
        }
        ListFooterComponent={
          slowMovingItems.length > 0 ? (
            <View style={styles.contentPadding}>
              <View style={styles.sectionDivider} />
              <View style={styles.header}>
                <Text style={styles.title}>Slow-Moving Items</Text>
                <Text style={styles.subtitle}>
                  {slowMovingItems.length} items need attention
                </Text>
              </View>
              {slowMovingItems.map(item => renderSlowMovingItem(item))}
            </View>
          ) : null
        }
        ListEmptyComponent={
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
        }
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.accent}
          />
        }
      />
      {filterLoading && !refreshing && (
        <View style={styles.filterLoadingOverlay}>
          <View style={styles.filterLoadingCard}>
            <ActivityIndicator size="large" color={theme.accent} />
            <Text style={styles.filterLoadingText}>Updating...</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}




