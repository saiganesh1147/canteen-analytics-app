import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from './ThemeContext';

type Option<T extends string> = { key: T; label: string };

type Props<T extends string> = {
  options: Readonly<Option<T>[]>;
  value: T;
  onChange: (val: T) => void;
  style?: ViewStyle;
};

export function Segmented<T extends string>({ options, value, onChange, style }: Props<T>) {
  const { theme } = useTheme();

  const styles = StyleSheet.create({
    segmented: {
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
    segmentText: { color: theme.muted, fontWeight: '600', opacity: 0.8 },
    segmentTextActive: { color: '#ffffff', opacity: 1 },
  });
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



