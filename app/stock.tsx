import React, { useEffect, useState, useRef, useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, TouchableOpacity, Image, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';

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
  const { t } = useTranslation();
  const scrollViewRef = useRef<ScrollView>(null);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const filterHeightAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    React.useCallback(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    }, [])
  );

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

  // Extract unique categories dynamically from stock data
  const availableCategories = useMemo(() => {
    const categorySet = new Set<string>();
    stockItems.forEach(item => {
      const menuItem = Array.isArray(item.menu_items) ? item.menu_items[0] : item.menu_items;
      const category = Array.isArray(menuItem?.categories) ? menuItem.categories[0] : menuItem?.categories;
      if (category?.name) {
        categorySet.add(category.name);
      }
    });
    return Array.from(categorySet).sort();
  }, [stockItems]);

  // Toggle filter panel with animation
  const toggleFilterPanel = () => {
    const toValue = isFilterExpanded ? 0 : 1;
    setIsFilterExpanded(!isFilterExpanded);
    
    Animated.spring(filterHeightAnim, {
      toValue,
      useNativeDriver: false,
      tension: 50,
      friction: 8,
    }).start();
  };

  // Handle category selection
  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    toggleFilterPanel(); // Close panel after selection
  };

  // Client-side filtering based on selected category
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') {
      return stockItems;
    }
    
    return stockItems.filter(item => {
      const menuItem = Array.isArray(item.menu_items) ? item.menu_items[0] : item.menu_items;
      const category = Array.isArray(menuItem?.categories) ? menuItem.categories[0] : menuItem?.categories;
      const categoryName = category?.name || '';
      return categoryName === selectedCategory;
    });
  }, [stockItems, selectedCategory]);

  const getStockStatus = (item: StockItem) => {
    const threshold = item.reorder_point || 10;
    if (item.current_stock === 0) {
      return { status: t('stock.outOfStock'), color: theme.negative };
    } else if (item.current_stock <= threshold) {
      return { status: t('stock.lowStock'), color: '#f59e0b' };
    } else {
      return { status: t('stock.inStock'), color: theme.positive };
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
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
    filterButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.surface,
      marginHorizontal: 16,
      marginTop: 16,
      marginBottom: 8,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
    },
    filterButtonText: {
      color: theme.white,
      fontSize: 16,
      fontWeight: '600',
      flex: 1,
    },
    filterButtonBadge: {
      backgroundColor: theme.accent,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
      marginRight: 8,
    },
    filterButtonBadgeText: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '700',
    },
    filterPanel: {
      backgroundColor: theme.surface,
      marginHorizontal: 16,
      marginBottom: 8,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: 'hidden',
    },
    categoryItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    categoryItemLast: {
      borderBottomWidth: 0,
    },
    categoryItemSelected: {
      backgroundColor: theme.accent + '15',
    },
    categoryItemText: {
      color: theme.text,
      fontSize: 15,
      fontWeight: '500',
    },
    categoryItemTextSelected: {
      color: theme.accent,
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
          <Text style={styles.stockUnit}>{t('stock.units')}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#ff6b35' }]} edges={['top']}>
      <ScrollView ref={scrollViewRef} style={{ backgroundColor: theme.background }}>
        <ScreenHeader 
          title={t('headers.stock')} 
          subtitle={t('headers.stockSubtitle', { count: filteredItems.length })} 
        />
        
        {/* Filter Button */}
        <TouchableOpacity 
          style={styles.filterButton}
          onPress={toggleFilterPanel}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons 
            name="filter-variant" 
            size={20} 
            color={theme.accent} 
          />
          <Text style={styles.filterButtonText}>
            {selectedCategory === 'all' ? t('buttons.filter') : selectedCategory}
          </Text>
          {selectedCategory !== 'all' && (
            <View style={styles.filterButtonBadge}>
              <Text style={styles.filterButtonBadgeText}>1</Text>
            </View>
          )}
          <MaterialCommunityIcons 
            name={isFilterExpanded ? "chevron-up" : "chevron-down"} 
            size={24} 
            color={theme.muted} 
          />
        </TouchableOpacity>
        
        {/* Collapsible Filter Panel */}
        <Animated.View 
          style={[
            styles.filterPanel,
            {
              maxHeight: filterHeightAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 400], // Max height for scrollable categories
              }),
              opacity: filterHeightAnim,
            }
          ]}
        >
          {/* All Option */}
          <TouchableOpacity
            style={[
              styles.categoryItem,
              selectedCategory === 'all' && styles.categoryItemSelected,
            ]}
            onPress={() => handleCategorySelect('all')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.categoryItemText,
              selectedCategory === 'all' && styles.categoryItemTextSelected,
            ]}>
              {t('stock.all')}
            </Text>
            {selectedCategory === 'all' && (
              <MaterialCommunityIcons 
                name="check" 
                size={20} 
                color={theme.accent} 
              />
            )}
          </TouchableOpacity>
          
          {/* Dynamic Categories */}
          {availableCategories.map((category, index) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryItem,
                index === availableCategories.length - 1 && styles.categoryItemLast,
                selectedCategory === category && styles.categoryItemSelected,
              ]}
              onPress={() => handleCategorySelect(category)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.categoryItemText,
                selectedCategory === category && styles.categoryItemTextSelected,
              ]}>
                {category}
              </Text>
              {selectedCategory === category && (
                <MaterialCommunityIcons 
                  name="check" 
                  size={20} 
                  color={theme.accent} 
                />
              )}
            </TouchableOpacity>
          ))}
        </Animated.View>
        
        <View style={styles.listContent}>
          {filteredItems.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons 
                name="package-variant-closed" 
                size={64} 
                color={theme.muted} 
              />
              <Text style={styles.emptyText}>{t('stock.emptyTitle')}</Text>
              <Text style={[styles.emptyText, { fontSize: 14, marginTop: 4 }]}>
                {selectedCategory === 'all' ? t('stock.emptySubtitle') : `No items in ${selectedCategory}`}
              </Text>
            </View>
          ) : (
            filteredItems.map((item) => renderItem({ item }))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
