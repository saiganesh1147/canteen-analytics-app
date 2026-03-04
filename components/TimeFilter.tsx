import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Segmented } from './Segmented';
import { useTranslation } from 'react-i18next';

type TimeFilterValue = '1d' | '1w' | '1m' | '1y' | 'all';

type Props = {
  value: TimeFilterValue;
  onChange: (val: TimeFilterValue) => void;
};

export function TimeFilter({ value, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Segmented
        options={[
          { key: '1d', label: t('dashboard.today') },
          { key: '1w', label: t('dashboard.week') },
          { key: '1m', label: t('dashboard.month') },
          { key: '1y', label: t('dashboard.year') },
          { key: 'all', label: t('dashboard.all') },
        ] as const}
        value={value}
        onChange={onChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // Margins handled by AnalyticsSection wrapper
  },
});
