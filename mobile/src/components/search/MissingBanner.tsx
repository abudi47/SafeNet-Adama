import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '../../constants/colors';

export default function MissingBanner() {
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }, []);

  return (
    <View style={styles.banner}>
      <View style={styles.iconRow}>
        <Ionicons name="alert-circle" size={26} color={Colors.warningDark} />
        <Text style={styles.title}>MISSING PERSON</Text>
        <Ionicons name="alert-circle" size={26} color={Colors.warningDark} />
      </View>
      <Text style={styles.subtitle}>
        This person is reported missing. Contact the reporting station immediately.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Colors.warning,
    padding: 18,
    gap: 8,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  title: {
    color: Colors.warningDark,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.warningDark,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    opacity: 0.9,
  },
});
