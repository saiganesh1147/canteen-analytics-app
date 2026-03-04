import React, { useEffect, useState, useRef, useMemo } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, TouchableOpacity, TextInput, Image, Switch, Animated, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { AnimatedToggle } from '../components/AnimatedToggle';

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  category: {
    id: string;
    name: string;
  } | null;
  inventory: {
    current_stock: number;
    reorder_point: number;
  }[] | null;
  salesData?: {
    totalQuantity: number;
    totalRevenue: number;
  };
}

export default function ItemsScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const flatListRef = useRef<FlatList>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useFocusEffect(
    React.useCallback(() => {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, [])
  );

  // Helper function to get full image URL from Supabase Storage
  const getImageUrl = (filename: string | null | undefined): string | null => {
    if (!filename) return null;
    const { data } = supabase.storage.from('menu-items').getPublicUrl(filename);
    return data.publicUrl;
  };

  // Fetch menu items with inventory and sales data
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        setLoading(true);

        // Fetch all menu items with category and inventory (no filtering)
        const { data: items, error: itemsError } = await supabase
          .from('menu_items')
          .select(`
            id,
            name,
            description,
            price,
            image_url,
            is_available,
            categories (
              id,
              name
            ),
            inventory (
              current_stock,
              reorder_point
            )
          `)
          .order('name', { ascending: true });

        if (itemsError) {
          console.error('Error fetching menu items:', itemsError);
          setMenuItems([]);
          return;
        }

        // Fetch sales data for all items (all-time)
        const { data: salesData, error: salesError } = await supabase
          .from('order_items')
          .select(`
            menu_item_id,
            quantity,
            price,
            orders!inner(
              payment_status
            )
          `)
          .eq('orders.payment_status', 'completed');

        // Calculate sales performance for each item
        const salesMap = new Map<string, { totalQuantity: number; totalRevenue: number }>();
        
        if (salesData && !salesError) {
          salesData.forEach((item: any) => {
            const itemId = item.menu_item_id;
            const quantity = item.quantity || 0;
            const revenue = quantity * (Number(item.price) || 0);

            if (salesMap.has(itemId)) {
              const existing = salesMap.get(itemId)!;
              existing.totalQuantity += quantity;
              existing.totalRevenue += revenue;
            } else {
              salesMap.set(itemId, {
                totalQuantity: quantity,
                totalRevenue: revenue,
              });
            }
          });
        }

        // Attach sales data to menu items
        const itemsWithSales = (items || []).map(item => ({
          ...item,
          salesData: salesMap.get(item.id) || { totalQuantity: 0, totalRevenue: 0 },
        }));

        setMenuItems(itemsWithSales);
      } catch (error) {
        console.error('Error fetching menu items:', error);
        setMenuItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMenuItems();

    // Set up real-time subscription for menu_items table
    const subscription = supabase
      .channel('menu_items_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'menu_items'
        },
        (payload) => {
          console.log('New item inserted:', payload);
          // Refetch all items when a new item is inserted
          fetchMenuItems();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'menu_items'
        },
        (payload) => {
          console.log('Item updated:', payload);
          // Refetch all items when an item is updated
          fetchMenuItems();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'menu_items'
        },
        (payload) => {
          console.log('Item deleted:', payload);
          // Refetch all items when an item is deleted
          fetchMenuItems();
        }
      )
      .subscribe();

    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Filter items by search query only
  const filteredItems = useMemo(() => {
    let filtered = menuItems;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.category?.name.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [menuItems, searchQuery]);

  // Calculate performance badge
  const getPerformanceBadge = (item: MenuItem): { icon: string; color: string; label: string } => {
    const salesQuantity = item.salesData?.totalQuantity || 0;
    
    if (salesQuantity === 0) {
      return { icon: '💤', color: theme.muted, label: 'No Sales' };
    } else if (salesQuantity >= 50) {
      return { icon: '🔥', color: '#ef4444', label: 'Best Seller' };
    } else if (salesQuantity >= 20) {
      return { icon: '🟢', color: theme.positive, label: 'Performing Well' };
    } else {
      return { icon: '⚠️', color: '#f59e0b', label: 'Low Sales' };
    }
  };

  // Get stock status
  const getStockStatus = (item: MenuItem): { status: string; color: string } => {
    const stock = Array.isArray(item.inventory) && item.inventory.length > 0 
      ? item.inventory[0].current_stock 
      : 0;
    const reorderPoint = Array.isArray(item.inventory) && item.inventory.length > 0 
      ? item.inventory[0].reorder_point 
      : 10;

    if (stock === 0) {
      return { status: t('stock.outOfStock'), color: theme.negative };
    } else if (stock <= reorderPoint) {
      return { status: t('stock.lowStock'), color: '#f59e0b' };
    } else {
      return { status: t('stock.inStock'), color: theme.positive };
    }
  };

  // Toggle item availability
  const toggleItemAvailability = async (itemId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ is_available: !currentStatus })
        .eq('id', itemId);

      if (error) {
        console.error('Error updating item availability:', error);
        return;
      }

      // Update local state
      setMenuItems(prev =>
        prev.map(item =>
          item.id === itemId ? { ...item, is_available: !currentStatus } : item
        )
      );
    } catch (error) {
      console.error('Error toggling availability:', error);
    }
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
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
    contentPadding: { paddingHorizontal: 16, paddingTop: 16 },
    searchContainer: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 8,
    },
    searchInput: {
      backgroundColor: theme.surface,
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      color: theme.white,
      fontSize: 16,
      borderWidth: 1,
      borderColor: theme.border,
    },
    itemCard: {
      backgroundColor: theme.surface,
      marginHorizontal: 16,
      marginBottom: 12,
      borderRadius: 12,
      padding: 12,
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.2,
      shadowRadius: 1.41,
      elevation: 2,
    },
    itemImage: {
      width: 70,
      height: 70,
      borderRadius: 8,
      backgroundColor: theme.background,
      marginRight: 12,
    },
    itemImagePlaceholder: {
      width: 70,
      height: 70,
      borderRadius: 8,
      backgroundColor: theme.background,
      marginRight: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemContent: {
      flex: 1,
    },
    itemHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 4,
    },
    itemName: {
      color: theme.white,
      fontSize: 16,
      fontWeight: '700',
      flex: 1,
      marginRight: 8,
    },
    performanceBadge: {
      fontSize: 18,
    },
    itemCategory: {
      color: theme.muted,
      fontSize: 13,
      marginBottom: 6,
    },
    itemDetails: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 8,
    },
    detailBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    },
    detailText: {
      color: theme.text,
      fontSize: 12,
      fontWeight: '600',
      marginLeft: 4,
    },
    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    statusText: {
      fontSize: 11,
      fontWeight: '700',
    },
    itemActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    editButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.accent + '20',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    editButtonText: {
      color: theme.accent,
      fontSize: 13,
      fontWeight: '600',
      marginLeft: 4,
    },
    toggleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    toggleLabel: {
      color: theme.text,
      fontSize: 13,
      marginRight: 8,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 60,
    },
    emptyText: {
      color: theme.muted,
      fontSize: 16,
      marginTop: 12,
      textAlign: 'center',
    },
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text style={{ color: theme.white, marginTop: 16 }}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderMenuItem = ({ item }: { item: MenuItem }) => {
    const imageUrl = getImageUrl(item.image_url);
    const stockStatus = getStockStatus(item);
    const performance = getPerformanceBadge(item);
    const stockCount = Array.isArray(item.inventory) && item.inventory.length > 0 
      ? item.inventory[0].current_stock 
      : 0;

    return (
      <View style={styles.itemCard}>
        {imageUrl ? (
          <Image 
            source={{ uri: imageUrl }} 
            style={styles.itemImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.itemImagePlaceholder}>
            <MaterialCommunityIcons 
              name="food" 
              size={32} 
              color={theme.muted} 
            />
          </View>
        )}

        <View style={styles.itemContent}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.performanceBadge}>{performance.icon}</Text>
          </View>

          {item.category?.name && (
            <Text style={styles.itemCategory}>{item.category.name}</Text>
          )}

          <View style={styles.itemDetails}>
            <View style={styles.detailBadge}>
              <MaterialCommunityIcons name="currency-inr" size={14} color={theme.accent} />
              <Text style={styles.detailText}>{item.price}</Text>
            </View>
            
            <View style={styles.detailBadge}>
              <MaterialCommunityIcons name="package-variant" size={14} color={theme.muted} />
              <Text style={styles.detailText}>{stockCount} units</Text>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: stockStatus.color + '20' }]}>
              <Text style={[styles.statusText, { color: stockStatus.color }]}>
                {stockStatus.status}
              </Text>
            </View>
          </View>

          <View style={styles.itemActions}>
            <TouchableOpacity 
              style={styles.editButton}
              activeOpacity={0.7}
              onPress={() => {
                // TODO: Navigate to edit screen
                console.log('Edit item:', item.id);
              }}
            >
              <MaterialCommunityIcons name="pencil" size={16} color={theme.accent} />
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>

            <View style={styles.toggleContainer}>
              <Text style={styles.toggleLabel}>
                {item.is_available ? 'Enabled' : 'Disabled'}
              </Text>
              <AnimatedToggle
                value={item.is_available}
                onToggle={() => toggleItemAvailability(item.id, item.is_available)}
              />
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#ff6b35' }]} edges={['top']}>
      <StatusBar backgroundColor="#ff6b35" barStyle="light-content" />
      <FlatList
        ref={flatListRef}
        style={{ backgroundColor: theme.background }}
        data={filteredItems}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            <View style={styles.headerContainer}>
              <Text style={styles.pageTitle}>Items</Text>
              <Text style={styles.pageSubtitle}>Manage items, stock, and availability</Text>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search items..."
                placeholderTextColor={theme.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </>
        }
        renderItem={renderMenuItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons 
              name="food-off" 
              size={64} 
              color={theme.muted} 
            />
            <Text style={styles.emptyText}>No items found</Text>
            <Text style={[styles.emptyText, { fontSize: 14, marginTop: 4 }]}>
              {searchQuery ? 'Try adjusting your search' : 'Add items to get started'}
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 16 }}
      />
    </SafeAreaView>
  );
}


