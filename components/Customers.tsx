import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useTheme } from './ThemeContext';

export type Customer = {
  id: string;
  name: string;
  handle: string;
  payment: string;
  ends: string;
  avatar: string;
};

type Props = { customers: Customer[] };

export function Customers({ customers }: Props) {
  const { theme } = useTheme();

  const styles = StyleSheet.create({
    container: { backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.border },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.border },
    name: { color: theme.text, fontWeight: '700' },
    handle: { color: theme.muted },
    payment: { color: theme.text, width: 80, textAlign: 'right', marginRight: 8 },
    ends: { color: theme.muted },
  });
  return (
    <View style={styles.container}>
      {customers.map((c) => (
        <View key={c.id} style={styles.row}>
          <Image source={{ uri: c.avatar }} style={styles.avatar} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{c.name}</Text>
            <Text style={styles.handle}>{c.handle}</Text>
          </View>
          <Text style={styles.payment}>{c.payment}</Text>
          <Text style={styles.ends}>Ends {c.ends}</Text>
        </View>
      ))}
    </View>
  );
}




