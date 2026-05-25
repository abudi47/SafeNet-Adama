import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '../../constants/colors';

interface Props {
  reason?: string;
}

export default function WantedBanner({ reason }: Props) {
  useEffect(() => {
    // Trigger strong haptic alert when wanted person is detected
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  }, []);

  return (
    <View style={styles.banner}>
      <View style={styles.iconRow}>
        <Ionicons name="warning" size={28} color="#fff" />
        <Text style={styles.title}>⚠ WANTED PERSON</Text>
        <Ionicons name="warning" size={28} color="#fff" />
      </View>
      <Text style={styles.subtitle}>
        This individual has an active warrant. Exercise caution and follow protocol.
      </Text>
      {reason ? (
        <View style={styles.reasonBox}>
          <Text style={styles.reasonLabel}>Reason</Text>
          <Text style={styles.reasonText}>{reason}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Colors.danger,
    padding: 20,
    gap: 8,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  reasonBox: {
    backgroundColor: Colors.dangerDark,
    borderRadius: 8,
    padding: 10,
    marginTop: 4,
  },
  reasonLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  reasonText: {
    color: '#fff',
    fontSize: 13,
    marginTop: 2,
  },
});
