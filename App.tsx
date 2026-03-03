import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { Header } from './components/Header';
import { StatCard } from './components/StatCard';
import { SalesLine, WeeklyBars } from './components/Charts';
import { Customers } from './components/Customers';
import { ThemeProvider, useTheme } from './components/ThemeContext';

function AppContent() {
  const { theme } = useTheme();
  const [timeframe, setTimeframe] = useState<'1d' | '1w' | '1m' | '1y' | 'all'>('1w');
  const [search, setSearch] = useState('');
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserHandle, setNewUserHandle] = useState('');
  const [customerList, setCustomerList] = useState([
    { id: '1', name: 'Alice Smith', handle: '@alicesmith', payment: 'visa', ends: '12/24', avatar: 'https://i.pravatar.cc/100?img=1' },
    { id: '2', name: 'Bob Johnson', handle: '@bobjohnson', payment: 'mastercard', ends: '08/25', avatar: 'https://i.pravatar.cc/100?img=2' },
    { id: '3', name: 'Clara Garcia', handle: '@clargarcia', payment: 'amex', ends: '05/26', avatar: 'https://i.pravatar.cc/100?img=3' },
  ]);

  const line = useMemo(() => {
    switch (timeframe) {
      case '1d':
        return [40, 60, 55, 70, 65, 80, 95];
      case '1m':
        return [120, 140, 150, 155, 165, 170, 190];
      case '1y':
        return [90, 110, 130, 125, 150, 170, 220];
      case 'all':
        return [50, 80, 120, 140, 160, 200, 260];
      default:
        return [120, 160, 140, 135, 145, 170, 220];
    }
  }, [timeframe]);

  const bars = useMemo(() => {
    switch (timeframe) {
      case '1d':
        return [5, 8, 10, 7, 11, 9, 12];
      case '1m':
        return [20, 35, 40, 60, 75, 90, 110];
      case '1y':
        return [40, 55, 60, 80, 90, 120, 140];
      case 'all':
        return [10, 20, 30, 50, 70, 90, 120];
      default:
        return [20, 45, 28, 80, 99, 43, 65];
    }
  }, [timeframe]);

  const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: theme.background },
    scrollContent: { padding: 16, paddingBottom: 32 },
    pageTitle: { color: theme.white, fontSize: 22, fontWeight: '700', marginBottom: 12 },
    actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    actionBtn: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: theme.surface, borderRadius: 12 },
    primaryBtn: { backgroundColor: theme.accent },
    actionText: { color: theme.text, fontWeight: '600' },
    primaryText: { color: theme.white },
    card: { backgroundColor: theme.surface, borderRadius: 16, padding: 12, marginTop: 14, borderWidth: 1, borderColor: theme.border },
    cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
    cardTitle: { color: theme.text, fontSize: 16, fontWeight: '700' },
    kpi: { color: theme.white, fontSize: 28, fontWeight: '800', marginBottom: 4 },
    trendPositive: { color: theme.positive, marginBottom: 8, fontWeight: '600' },
    muted: { color: theme.muted },
    grid: { flexDirection: 'row', gap: 12, marginTop: 14 },
    searchWrap: { paddingHorizontal: 12, paddingBottom: 8 },
    search: { backgroundColor: theme.surface, borderRadius: 10, color: theme.white, paddingHorizontal: 12, paddingVertical: 10 },
    segmented: {
      position: 'absolute',
      bottom: 16,
      left: 16,
      right: 16,
      backgroundColor: theme.background,
      borderRadius: 12,
      padding: 6,
      flexDirection: 'row',
      gap: 6,
      borderWidth: 1,
      borderColor: theme.border,
    },
    segment: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
    segmentActive: { backgroundColor: theme.accent },
    segmentText: { color: theme.text, fontWeight: '600' },
    segmentTextActive: { color: theme.white },
    modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
    modalCard: { backgroundColor: theme.surface, borderRadius: 16, padding: 16, width: '86%', borderWidth: 1, borderColor: theme.border },
    modalTitle: { color: theme.white, fontSize: 18, fontWeight: '700', marginBottom: 12 },
    input: { backgroundColor: theme.surface, color: theme.white, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10 },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Header />

        <Text style={styles.pageTitle}>Analytics Dashboard</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => Alert.alert('Customize', 'This would open customization options.')}
          >
            <Text style={styles.actionText}>Customize</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.primaryBtn]}
            onPress={() => setShowAddUser(true)}
          >
            <Text style={[styles.actionText, styles.primaryText]}>Add New</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Total Sales</Text>
            <TouchableOpacity onPress={() => setTimeframe('1w')}><Text style={styles.muted}>Last 7 days</Text></TouchableOpacity>
          </View>
          <Text style={styles.kpi}>98.78%</Text>
          <Text style={styles.trendPositive}>+4.8% All time high</Text>
          <SalesLine data={line} />
        </View>

        <View style={styles.grid}>
          <View style={{ flex: 1 }}>
            <StatCard label="Total Visitors" value="4,818" trend="+4.2%" positive />
          </View>
          <View style={{ flex: 1 }}>
            <StatCard label="Engagement Rate" value="118,818" trend="-2.4%" positive={false} />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Weekly Orders</Text>
            <TouchableOpacity onPress={() => Alert.alert('Report', 'Navigating to report...')}><Text style={styles.muted}>View report</Text></TouchableOpacity>
          </View>
          <WeeklyBars data={bars} />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Your Customers</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert('Filter', 'Type a query to filter by name or handle below.')}><Text style={styles.actionText}>Filter</Text></TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert('Settings', 'Open settings screen...')}><Text style={styles.actionText}>Settings</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]} onPress={() => setShowAddUser(true)}><Text style={[styles.actionText, styles.primaryText]}>Add User</Text></TouchableOpacity>
            </View>
          </View>
          {/* simple search field */}
          <View style={styles.searchWrap}>
            <TextInput
              placeholder="Search customers..."
              placeholderTextColor="#6b7280"
              style={styles.search}
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <Customers customers={customerList.filter(c => (c.name + c.handle).toLowerCase().includes(search.toLowerCase()))} />
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* timeframe segmented control */}
      <View style={styles.segmented}>
        {([
          { key: '1d', label: '1 day' },
          { key: '1w', label: '1 week' },
          { key: '1m', label: '1 month' },
          { key: '1y', label: '1 year' },
          { key: 'all', label: 'All' },
        ] as const).map(({ key, label }) => (
          <TouchableOpacity
            key={key}
            style={[styles.segment, timeframe === key ? styles.segmentActive : undefined]}
            onPress={() => setTimeframe(key)}
          >
            <Text style={[styles.segmentText, timeframe === key ? styles.segmentTextActive : undefined]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Add User modal */}
      <Modal visible={showAddUser} transparent animationType="fade" onRequestClose={() => setShowAddUser(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add User</Text>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              placeholderTextColor="#6b7280"
              value={newUserName}
              onChangeText={setNewUserName}
            />
            <TextInput
              style={styles.input}
              placeholder="@handle"
              placeholderTextColor="#6b7280"
              autoCapitalize="none"
              value={newUserHandle}
              onChangeText={setNewUserHandle}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setShowAddUser(false)}><Text style={styles.actionText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.primaryBtn]}
                onPress={() => {
                  if (!newUserName.trim() || !newUserHandle.trim()) {
                    Alert.alert('Validation', 'Please enter name and handle.');
                    return;
                  }
                  setCustomerList(prev => [
                    ...prev,
                    {
                      id: String(prev.length + 1),
                      name: newUserName.trim(),
                      handle: newUserHandle.startsWith('@') ? newUserHandle.trim() : `@${newUserHandle.trim()}`,
                      payment: 'visa',
                      ends: '12/26',
                      avatar: 'https://i.pravatar.cc/100?img=7',
                    },
                  ]);
                  setNewUserName('');
                  setNewUserHandle('');
                  setShowAddUser(false);
                }}
              >
                <Text style={[styles.actionText, styles.primaryText]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}


