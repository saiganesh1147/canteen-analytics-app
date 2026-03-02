import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { Customers } from '../components/Customers';
import { theme } from '../components/Theme';

const base = [
  { id: '1', name: 'Alice Smith', handle: '@alicesmith', payment: 'visa', ends: '12/24', avatar: 'https://i.pravatar.cc/100?img=1' },
  { id: '2', name: 'Bob Johnson', handle: '@bobjohnson', payment: 'mastercard', ends: '08/25', avatar: 'https://i.pravatar.cc/100?img=2' },
  { id: '3', name: 'Clara Garcia', handle: '@clargarcia', payment: 'amex', ends: '05/26', avatar: 'https://i.pravatar.cc/100?img=3' },
];

export default function CustomersScreen() {
  const [search, setSearch] = useState('');
  return (
    <ScrollView contentContainerStyle={styles.container} style={{ backgroundColor: theme.background }}>
      <Text style={styles.title}>Customers</Text>
      <View style={styles.searchWrap}>
        <TextInput
          placeholder="Search..."
          placeholderTextColor="#6b7280"
          style={styles.search}
          value={search}
          onChangeText={setSearch}
        />
      </View>
      <Customers customers={base.filter(c => (c.name + c.handle).toLowerCase().includes(search.toLowerCase()))} />
      <TouchableOpacity style={[styles.fab, { backgroundColor: theme.accent }]}>
        <Text style={{ color: theme.white, fontWeight: '700' }}>+</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: theme.background, paddingBottom: 80 },
  title: { color: theme.white, fontSize: 20, fontWeight: '700', marginBottom: 12 },
  searchWrap: { paddingBottom: 8 },
  search: { backgroundColor: '#1b1e24', borderRadius: 10, color: theme.white, paddingHorizontal: 12, paddingVertical: 10 },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});


