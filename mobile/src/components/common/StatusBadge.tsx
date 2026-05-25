import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import type { WantedStatus, VerificationStatus } from '../../types';

// ─── Wanted status badge ──────────────────────────────────────────────────────

interface WantedBadgeProps {
  status: WantedStatus;
}

export function WantedStatusBadge({ status }: WantedBadgeProps) {
  const cfg = {
    wanted: {
      bg: Colors.dangerLight,
      border: Colors.dangerBorder,
      text: Colors.dangerDark,
      icon: 'warning' as const,
      label: 'WANTED',
    },
    missing: {
      bg: Colors.warningLight,
      border: Colors.warningBorder,
      text: Colors.warningDark,
      icon: 'search' as const,
      label: 'MISSING',
    },
    clear: {
      bg: Colors.successLight,
      border: Colors.successBorder,
      text: Colors.successDark,
      icon: 'checkmark-circle' as const,
      label: 'CLEAR',
    },
  }[status];

  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
      <Ionicons name={cfg.icon} size={12} color={cfg.text} />
      <Text style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

// ─── Verification status badge ────────────────────────────────────────────────

interface VerifyBadgeProps {
  status: VerificationStatus | string;
}

export function VerificationStatusBadge({ status }: VerifyBadgeProps) {
  const cfg: Record<string, { bg: string; text: string; border: string; label: string }> = {
    active: { bg: Colors.successLight, text: Colors.successDark, border: Colors.successBorder, label: 'ACTIVE' },
    suspended: { bg: Colors.dangerLight, text: Colors.dangerDark, border: Colors.dangerBorder, label: 'SUSPENDED' },
    expired: { bg: Colors.warningLight, text: Colors.warningDark, border: Colors.warningBorder, label: 'EXPIRED' },
    revoked: { bg: Colors.dangerLight, text: Colors.dangerDark, border: Colors.dangerBorder, label: 'REVOKED' },
  };
  const c = cfg[status] ?? cfg.active;

  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[styles.badgeText, { color: c.text }]}>{c.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
