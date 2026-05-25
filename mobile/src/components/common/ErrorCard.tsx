import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

interface Props {
  message: string;
  onRetry?: () => void;
}

export default function ErrorCard({ message, onRetry }: Props) {
  return (
    <View style={styles.root}>
      <Ionicons name="alert-circle-outline" size={32} color={Colors.danger} />
      <Text style={styles.msg}>{message}</Text>
      {onRetry && (
        <TouchableOpacity style={styles.btn} onPress={onRetry} activeOpacity={0.8}>
          <Text style={styles.btnText}>Try Again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    margin: 16,
    padding: 20,
    backgroundColor: Colors.dangerLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    alignItems: 'center',
    gap: 10,
  },
  msg: {
    color: Colors.dangerDark,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  btn: {
    backgroundColor: Colors.danger,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
});
