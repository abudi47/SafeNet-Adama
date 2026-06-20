import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../../constants/colors';

export interface MiniBarItem {
  label: string;
  value: number;
  color?: string;
}

interface Props {
  items: MiniBarItem[];
  title?: string;
}

export default function MiniBarChart({ items, title }: Props) {
  const max = Math.max(1, ...items.map((x) => x.value));

  return (
    <View style={styles.root}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <View style={styles.bars}>
        {items.map((item) => {
          const h = Math.max(4, (item.value / max) * 72);
          return (
            <View key={item.label} style={styles.col}>
              <Text style={styles.count}>{item.value > 0 ? item.value : ''}</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: h,
                      backgroundColor: item.color ?? Colors.accent,
                    },
                  ]}
                />
              </View>
              <Text style={styles.day}>{item.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  title: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 4 },
  col: { flex: 1, alignItems: 'center', gap: 4 },
  count: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary, height: 14 },
  barTrack: { height: 72, justifyContent: 'flex-end', width: '100%' },
  bar: { width: '80%', borderRadius: 4, alignSelf: 'center', minHeight: 4 },
  day: { fontSize: 10, fontWeight: '600', color: Colors.textLight },
});
