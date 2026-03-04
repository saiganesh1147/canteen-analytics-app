import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WeeklyBars } from '../components/Charts';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';

const mockOrders = Array.from({ length: 12 }).map((_, i) => ({
  id: String(i + 1),
  item: ['Veg Sandwich','Masala Dosa','Tea','Coffee'][i % 4],
  qty: [1,2,3][i % 3],
  total: [60,90,120][i % 3],
  status: ['paid','refunded','pending'][i % 3],
}));

export default function OrdersScreen() {
  const { theme } = useTheme();
  const [filter, setFilter] = useState<'all'|'paid'|'pending'|'delivered'>('all');
  const [rows, setRows] = useState(mockOrders);
  const [bars, setBars] = useState([20,35,40,60,75,90,110]);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, created_at, total_amount, status, items')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error || !data) {
        setRows(mockOrders);
        return;
      }
      const mapped = data.map((o: any, i: number) => ({
        id: o.id || String(i+1),
        item: 'Order',
        qty: Array.isArray(o.items) ? o.items.length : 1,
        total: Number(o.total_amount || 0),
        status: String(o.status || 'pending'),
      }));
      setRows(mapped);

      // simple weekly bars
      const buckets = Array(7).fill(0);
      data.forEach((o: any) => {
        const d = new Date(o.created_at);
        const idx = (d.getDay()+6)%7; // Mon=0
        buckets[idx] += 1;
      });
      setBars(buckets);
    };
    load();
  }, []);

  const styles = StyleSheet.create({
    container: { padding: 16, backgroundColor: theme.background },
    headerContainer: {
      backgroundColor: '#ff6b35',
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24,
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 20,
    },
    pageTitle: {
      color: '#ffffff',
      fontSize: 24,
      fontWeight: '700',
    },
    title: { color: theme.white, fontSize: 20, fontWeight: '700', marginBottom: 12 },
    subTitle: { color: theme.text, fontWeight: '700', marginBottom: 8 },
    card: { backgroundColor: theme.surface, borderRadius: 16, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: theme.border },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: theme.border, paddingHorizontal: 12, backgroundColor: theme.surface },
    firstRow: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
    name: { color: theme.text, flex: 1 },
    meta: { color: theme.muted, width: 90 },
    value: { color: theme.white, fontWeight: '700', width: 80, textAlign: 'right' },
    segmented: { flexDirection: 'row', gap: 6, marginBottom: 12 },
    segment: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center', backgroundColor: theme.surface },
    segmentActive: { backgroundColor: theme.accent },
    segmentText: { color: theme.text, fontWeight: '600' },
    segmentTextActive: { color: theme.white },
  });

  const visible = rows.filter(o => filter === 'all' ? true : o.status === filter);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ff6b35' }} edges={['top']}>
      <View style={styles.headerContainer}>
        <Text style={styles.pageTitle}>Orders</Text>
      </View>
      <FlatList
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.container}
        data={visible}
        keyExtractor={(i) => i.id}
        ListHeaderComponent={
          <>
            <View style={styles.segmented}>
              {(['all','paid','pending','delivered'] as const).map(k => (
                <TouchableOpacity key={k} style={[styles.segment, filter===k && styles.segmentActive]} onPress={() => setFilter(k)}>
                  <Text style={[styles.segmentText, filter===k && styles.segmentTextActive]}>{k.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.card}>
              <Text style={styles.subTitle}>Weekly volume</Text>
              <WeeklyBars data={bars} />
            </View>
            <View style={[styles.card, { marginBottom: 0 }]}>
              <Text style={styles.subTitle}>Recent orders</Text>
            </View>
          </>
        }
        renderItem={({ item, index }) => (
          <View style={[styles.row, index === 0 ? styles.firstRow : null]}>
            <Text style={styles.name}>{item.item}</Text>
            <Text style={styles.meta}>x{item.qty}</Text>
            <Text style={styles.meta}>{item.status}</Text>
            <Text style={styles.value}>₹{item.total}</Text>
          </View>
        )}
        ListFooterComponent={<View style={{ height: 16 }} />}
      />
    </SafeAreaView>
  );
}


