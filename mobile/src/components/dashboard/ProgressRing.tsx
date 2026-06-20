import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../../constants/colors';

interface Props {
  size?: number;
  stroke?: number;
  progress: number;
  color?: string;
  trackColor?: string;
  label: string;
  sublabel?: string;
}

/** Circular progress indicator (0–100) using border segments — no SVG required. */
export default function ProgressRing({
  size = 96,
  stroke = 9,
  progress,
  color = Colors.accent,
  trackColor = Colors.border,
  label,
  sublabel,
}: Props) {
  const pct = Math.min(100, Math.max(0, progress));

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: stroke,
            borderColor: trackColor,
          },
        ]}
      />
      {pct > 0 && (
        <View
          style={[
            styles.ring,
            styles.progress,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: stroke,
              borderColor: color,
              borderTopColor: pct >= 12.5 ? color : trackColor,
              borderRightColor: pct >= 37.5 ? color : trackColor,
              borderBottomColor: pct >= 62.5 ? color : trackColor,
              borderLeftColor: pct >= 87.5 ? color : trackColor,
              transform: [{ rotate: '-90deg' }],
            },
          ]}
        />
      )}
      <View style={styles.center}>
        <Text style={styles.label}>{label}</Text>
        {sublabel ? <Text style={styles.sublabel}>{sublabel}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
  progress: {},
  center: { alignItems: 'center', paddingHorizontal: 8 },
  label: { fontSize: 20, fontWeight: '800', color: Colors.text },
  sublabel: { fontSize: 10, fontWeight: '600', color: Colors.textSecondary, marginTop: 2 },
});
