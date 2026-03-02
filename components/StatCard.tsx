import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { theme } from './Theme';

type Props = {
  label: string;
  value: string;
  trend?: string;
  positive?: boolean;
  style?: ViewStyle;
};

export function StatCard({ label, value, trend, positive = true, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {trend ? (
        <Text style={positive ? styles.positive : styles.negative}>{trend}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.border,
  },
  label: { color: theme.muted, marginBottom: 6 },
  value: { color: theme.white, fontSize: 22, fontWeight: '800' },
  positive: { color: theme.positive, marginTop: 6, fontWeight: '600' },
  negative: { color: theme.negative, marginTop: 6, fontWeight: '600' },
});


