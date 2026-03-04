import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Customers } from '../components/Customers';
import { useTheme } from '../components/ThemeContext';

const base = [
  { id: '1', name: 'Alice Smith', handle: '@alicesmith', payment: 'visa', ends: '12/24', avatar: 'https://i.pravatar.cc/100?img=1' },
  { id: '2', name: 'Bob Johnson', handle: '@bobjohnson', payment: 'mastercard', ends: '08/25', avatar: 'https://i.pravatar.cc/100?img=2' },
  { id: '3', name: 'Clara Garcia', handle: '@clargarcia', payment: 'amex', ends: '05/26', avatar: 'https://i.pravatar.cc/100?img=3' },
];

export default function CustomersScreen() {
  const { theme } = useTheme();
  const [search, setSearch] = useState('');

  const styles = StyleSheet.create({
    container: { padding: 16, backgroundColor: theme.background, paddingBottom: 80 },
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
    searchWrap: { paddingBottom: 8 },
    search: { backgroundColor: theme.surface, borderRadius: 10, color: theme.white, paddingHorizontal: 12, paddingVertical: 10 },
    fab: { position: 'absolute', right: 20, bottom: 20, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ff6b35' }} edges={['top']}>
      <View style={styles.headerContainer}>
        <Text style={styles.pageTitle}>Customers</Text>
      </View>
      <ScrollView contentContainerStyle={styles.container} style={{ backgroundColor: theme.background }}>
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
    </SafeAreaView>
  );
}


