import React from 'react';
import { StyleSheet, View, Text } from 'react-native';

type Props = {
  title: string;
  subtitle: string;
};

/**
 * Standardized screen header component for consistent visual design
 * across all app screens. Based on Menu Management header design.
 */
export function ScreenHeader({ title, subtitle }: Props) {
  return (
    <View style={styles.headerContainer}>
      <Text style={styles.pageTitle}>{title}</Text>
      <Text style={styles.pageSubtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
    marginBottom: 4,
  },
  pageSubtitle: {
    color: '#ffffff',
    fontSize: 14,
    opacity: 0.9,
  },
});
