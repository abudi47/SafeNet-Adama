import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../../constants/colors';

export interface SegmentItem {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface Props {
  segments: SegmentItem[];
  height?: number;
}

export default function SegmentedBar({ segments, height = 14 }: Props) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  if (total === 0) {
    return (
      <View style={[styles.track, { height }]}>
        <View style={[styles.empty, { height }]} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.track, { height }]}>
        {segments
          .filter((s) => s.value > 0)
          .map((seg, i, arr) => (
            <View
              key={seg.key}
              style={[
                styles.segment,
                {
                  flex: seg.value,
                  backgroundColor: seg.color,
                  height,
                  borderTopLeftRadius: i === 0 ? height / 2 : 0,
                  borderBottomLeftRadius: i === 0 ? height / 2 : 0,
                  borderTopRightRadius: i === arr.length - 1 ? height / 2 : 0,
                  borderBottomRightRadius: i === arr.length - 1 ? height / 2 : 0,
                },
              ]}
            />
          ))}
      </View>
      <View style={styles.legend}>
        {segments
          .filter((s) => s.value > 0)
          .map((seg) => (
            <View key={seg.key} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: seg.color }]} />
              <Text style={styles.legendLabel}>{seg.label}</Text>
              <Text style={styles.legendValue}>{seg.value}</Text>
            </View>
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  track: {
    flexDirection: 'row',
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: Colors.border,
  },
  segment: {},
  empty: {
    flex: 1,
    backgroundColor: Colors.border,
    borderRadius: 999,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  legendValue: { fontSize: 11, color: Colors.text, fontWeight: '800' },
});
