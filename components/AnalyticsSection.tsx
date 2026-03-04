import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

type Props = {
  children: ReactNode;
};

/**
 * Wrapper component for analytics sections to ensure consistent positioning
 * of time filters and content across Dashboard, Items, and Reports screens.
 */
export function AnalyticsSection({ children }: Props) {
  return (
    <View style={styles.container}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
  },
});
