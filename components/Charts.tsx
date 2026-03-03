import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useTheme } from './ThemeContext';

const screenWidth = Dimensions.get('window').width;
// Page has 16px horizontal padding and cards have 12px padding → inner width = screenWidth - 56
const cardInnerWidth = Math.max(0, screenWidth - 56);

type LineProps = { data: number[]; labels?: string[] };
export function SalesLine({ data, labels }: LineProps) {
  const { theme } = useTheme();

  // Safety check for data
  if (!data || !Array.isArray(data) || data.length === 0) {
    data = [0];
  }

  const baseChartConfig = {
    backgroundGradientFrom: theme.surface,
    backgroundGradientTo: theme.surface,
    color: (opacity = 1) => `rgba(255,255,255,${opacity})`,
    labelColor: () => theme.muted,
    decimalPlaces: 0,
    propsForDots: { r: '3', strokeWidth: '0' },
    propsForBackgroundLines: { strokeDasharray: '' },
  };

  const styles = StyleSheet.create({
    container: { alignItems: 'center' },
    chart: { borderRadius: 12, alignSelf: 'center' },
  });

  return (
    <View style={styles.container}>
      <LineChart
        data={{ labels: labels ?? ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], datasets: [{ data, color: () => theme.accent, strokeWidth: 2 }] }}
        width={cardInnerWidth}
        height={180}
        chartConfig={baseChartConfig}
        style={styles.chart}
        bezier
        withInnerLines={false}
        withOuterLines={false}
        withVerticalLabels={false}
      />
    </View>
  );
}

type BarProps = { data: number[]; labels?: string[] };
export function WeeklyBars({ data, labels }: BarProps) {
  const { theme } = useTheme();

  // Safety check for data
  if (!data || !Array.isArray(data) || data.length === 0) {
    data = [0];
  }

  const baseChartConfig = {
    backgroundGradientFrom: theme.surface,
    backgroundGradientTo: theme.surface,
    color: (opacity = 1) => `rgba(255,255,255,${opacity})`,
    labelColor: () => theme.muted,
    decimalPlaces: 0,
    propsForDots: { r: '3', strokeWidth: '0' },
    propsForBackgroundLines: { strokeDasharray: '' },
  };

  const styles = StyleSheet.create({
    container: { alignItems: 'center' },
    chart: { borderRadius: 12, alignSelf: 'center' },
  });

  return (
    <View style={styles.container}>
      <BarChart
        data={{ labels: labels ?? ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], datasets: [{ data }] }}
        width={cardInnerWidth}
        height={200}
        showBarTops={false}
        chartConfig={baseChartConfig}
        style={styles.chart}
        withInnerLines={false}
        withHorizontalLabels={false}
        yAxisLabel=""
        yAxisSuffix=""
      />
    </View>
  );
}


