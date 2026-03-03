import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';

interface StockItem {
  id: string;
  menu_item_id: string;
  current_stock: number;
  reorder_point: number;
  last_restocked: string | null;
  menu_items: {
    name: string;
    image_url?: string | null;
    categories: {
      name: string;
    }[];
  }[];
}

export default function StockScreen() {
  const { theme } = useTheme();
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Helper function to get full image URL from Supabase Storage
  const getImageUrl = (filename: string | null | undefined): string | null => {
    if (!filename) return null;
    // Construct full Supabase Storage URL
    const { data } = supabase.storage.from('menu-items').getPublicUrl(filename);
    return data.publicUrl;
  };

  useEffect(() => {
    fetchStockItems();
  }, []);

  const fetchStockItems = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Join inventory with menu_items using menu_item_id foreign key
      const { data, error } = await supabase
        .from('inventory')
        .select(`
          id,
          menu_item_id,
          current_stock,
          reorder_point,
          last_restocked,
          menu_items!inventory_menu_item_id_fkey (
            name,
            image_url,
            categories (
              name
            )
          )
        `)
        .order('current_stock', { ascending: true });

      if (error) {
        console.error('Stock fetch error:', error);
        setError('Failed to load stock data. Please try again.');
        setStockItems([]);
      } else {
        console.log('Stock data fetched:', data?.length || 0, 'items');
        console.log('Sample item:', data?.[0]);
        setStockItems(data || []);
      }
    } catch (error) {
      console.error('Error fetching stock:', error);
      setError('An error occurred while loading stock data.');
      setStockItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchStockItems();
    setRefreshing(false);
  };

  const getStockStatus = (item: StockItem) => {
    const threshold = item.reorder_point || 10;
    if (item.current_stock === 0) {
      return { status: 'Out of Stock', color: theme.negative };
    } else if (item.current_stock <= threshold) {
      return { status: 'Low Stock', color: '#f59e0b' };
    } else {
      return { status: 'In Stock', color: theme.positive };
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    headerContainer: {
      backgroundColor: '#ff6b35',
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 16,
    },
    title: {
      color: '#ffffff',
      fontSize: 24,
      fontWeight: '700',
      marginBottom: 4,
    },
    subtitle: {
      color: '#ffffff',
      fontSize: 14,
      opacity: 0.9,
    },
    listContent: {
      padding: 16,
      paddingTop: 8,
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
    iconContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    productImage: {
      width: 48,
      height: 48,
      borderRadius: 24,
      marginRight: 12,
      backgroundColor: theme.background,
    },
    itemInfo: {
      flex: 1,
    },
    itemName: {
      color: theme.white,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: 2,
    },
    itemCategory: {
      color: theme.muted,
      fontSize: 13,
      marginBottom: 6,
    },
    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      alignSelf: 'flex-start',
    },
    statusText: {
      fontSize: 11,
      fontWeight: '700',
    },
    stockInfo: {
      alignItems: 'flex-end',
    },
    stockQuantity: {
      color: theme.white,
      fontSize: 24,
      fontWeight: '800',
      marginBottom: 2,
    },
    stockUnit: {
      color: theme.muted,
      fontSize: 12,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.background,
    },
    loadingText: {
      color: theme.text,
      marginTop: 12,
      fontSize: 16,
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
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.accent} />
        <Text style={styles.loadingText}>Loading stock...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons 
          name="alert-circle-outline" 
          size={64} 
          color={theme.negative} 
        />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchStockItems}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderItem = ({ item }: { item: StockItem }) => {
    const stockStatus = getStockStatus(item);
    
    // Handle both array and direct object formats from Supabase
    const menuItem = Array.isArray(item.menu_items) ? item.menu_items[0] : item.menu_items;
    const itemName = menuItem?.name || 'Unknown Item';
    const category = Array.isArray(menuItem?.categories) ? menuItem.categories[0] : menuItem?.categories;
    const categoryName = category?.name || 'Uncategorized';
    const imageUrl = getImageUrl(menuItem?.image_url);
    
    return (
      <View style={styles.card}>
        {imageUrl ? (
          <Image 
            source={{ uri: imageUrl }} 
            style={styles.productImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="package-variant" 
              size={24} 
              color={theme.accent} 
            />
          </View>
        )}
        
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{itemName}</Text>
          <Text style={styles.itemCategory}>{categoryName}</Text>
          <View style={[styles.statusBadge, { backgroundColor: stockStatus.color + '20' }]}>
            <Text style={[styles.statusText, { color: stockStatus.color }]}>
              {stockStatus.status}
            </Text>
          </View>
        </View>
        
        <View style={styles.stockInfo}>
          <Text style={styles.stockQuantity}>{item.current_stock}</Text>
          <Text style={styles.stockUnit}>units</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#ff6b35' }]} edges={['top']}>
      <ScrollView style={{ backgroundColor: theme.background }}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Stock Inventory</Text>
          <Text style={styles.subtitle}>
            {stockItems.length} items tracked
          </Text>
        </View>
        
        <View style={styles.listContent}>
          {stockItems.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons 
                name="package-variant-closed" 
                size={64} 
                color={theme.muted} 
              />
              <Text style={styles.emptyText}>No stock items available</Text>
              <Text style={[styles.emptyText, { fontSize: 14, marginTop: 4 }]}>
                Add items to track inventory
              </Text>
            </View>
          ) : (
            stockItems.map((item) => renderItem({ item }))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
