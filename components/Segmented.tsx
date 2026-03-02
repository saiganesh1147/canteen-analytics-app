import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { theme } from './Theme';

type Option<T extends string> = { key: T; label: string };

type Props<T extends string> = {
  options: Readonly<Option<T>[]>;
  value: T;
  onChange: (val: T) => void;
  style?: ViewStyle;
};

export function Segmented<T extends string>({ options, value, onChange, style }: Props<T>) {
  return (
    <View style={[styles.segmented, style]}> 
      {options.map(({ key, label }) => (
        <TouchableOpacity
          key={key}
          onPress={() => onChange(key)}
          style={[styles.segment, value === key && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, value === key && styles.segmentTextActive]}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    backgroundColor: '#0b0c10',
    borderRadius: 12,
    padding: 6,
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderColor: '#1f242f',
  },
  segment: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segmentActive: { backgroundColor: theme.accent },
  segmentText: { color: theme.text, fontWeight: '600' },
  segmentTextActive: { color: theme.white },
});



