import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../../constants/colors';

export interface BarItem {
  label: string;
  value: number;
  color?: string;
}

interface Props {
  items: BarItem[];
  maxItems?: number;
}

const PALETTE = [
  Colors.accent,
  Colors.primaryLight,
  Colors.warning,
  Colors.info,
  Colors.success,
  '#7C3AED',
];

export default function HorizontalBarChart({ items, maxItems = 5 }: Props) {
  const sorted = [...items].sort((a, b) => b.value - a.value).slice(0, maxItems);
  const max = sorted[0]?.value ?? 1;

  if (sorted.length === 0) {
    return <Text style={styles.empty}>No data yet</Text>;
  }

  return (
    <View style={styles.root}>
      {sorted.map((item, i) => {
        const pct = Math.max(8, (item.value / max) * 100);
        const color = item.color ?? PALETTE[i % PALETTE.length];
        return (
          <View key={item.label} style={styles.row}>
            <View style={styles.labelRow}>
              <Text style={styles.label} numberOfLines={1}>
                {item.label}
              </Text>
              <Text style={styles.value}>{item.value}</Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  { width: `${pct}%`, backgroundColor: color },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14 },
  row: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    textTransform: 'capitalize',
    marginRight: 8,
  },
  value: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.border,
    overflow: 'hidden',
  },
  bar: { height: '100%', borderRadius: 5 },
  empty: { fontSize: 13, color: Colors.textLight, fontStyle: 'italic' },
});
