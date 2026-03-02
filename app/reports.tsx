import React from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { theme } from '../components/Theme';

export default function ReportsScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Reports</Text>
      <View style={styles.card}>
        <Text style={styles.text}>Generate CSV and PDF exports of sales, items, and customers.</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <TouchableOpacity style={styles.btn} onPress={() => Alert.alert('Export', 'Exporting CSV...')}><Text style={styles.btnText}>Export CSV</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btn, styles.primary]} onPress={() => Alert.alert('Export', 'Exporting PDF...')}><Text style={[styles.btnText, styles.primaryText]}>Export PDF</Text></TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: theme.background },
  title: { color: theme.white, fontSize: 20, fontWeight: '700', marginBottom: 12 },
  card: { backgroundColor: theme.surface, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: theme.border },
  text: { color: theme.text },
  btn: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#1b1e24', borderRadius: 12 },
  btnText: { color: theme.text, fontWeight: '600' },
  primary: { backgroundColor: theme.accent },
  primaryText: { color: theme.white },
});




