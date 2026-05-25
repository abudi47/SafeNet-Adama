import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';

interface Props {
  message?: string;
}

export default function LoadingScreen({ message }: Props) {
  return (
    <SafeAreaView style={styles.root}>
      <ActivityIndicator size="large" color={Colors.accent} />
      {message ? <Text style={styles.text}>{message}</Text> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  text: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
});
