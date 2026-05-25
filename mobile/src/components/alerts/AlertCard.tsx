import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import {
  extractLocationLine,
  formatAlertCoords,
  formatRelativeTime,
  isAcknowledgedByUser,
} from '../../lib/alertUtils';
import type { Alert, AlertType } from '../../types';

interface Props {
  alert: Alert;
  userId?: string;
  onPress?: () => void;
  onAcknowledge?: (id: string) => void;
  acknowledging?: boolean;
  compact?: boolean;
}

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

function alertConfig(type: AlertType): {
  icon: IoniconName;
  color: string;
  bg: string;
} {
  const map: Record<AlertType, { icon: IoniconName; color: string; bg: string }> = {
    emergency: { icon: 'alert-circle', color: Colors.danger, bg: Colors.dangerLight },
    wanted: { icon: 'warning', color: Colors.danger, bg: Colors.dangerLight },
    missing: { icon: 'search-circle', color: Colors.warning, bg: Colors.warningLight },
    crime: { icon: 'shield', color: Colors.accent, bg: Colors.infoLight },
  };
  return map[type] ?? map.crime;
}

function priorityLabel(p: string) {
  return { critical: 'CRITICAL', high: 'HIGH', medium: 'MED', low: 'LOW' }[p] ?? p.toUpperCase();
}

function priorityColor(p: string) {
  return (
    { critical: Colors.danger, high: Colors.warning, medium: Colors.accent, low: Colors.textLight }[p] ??
    Colors.textLight
  );
}

export default function AlertCard({
  alert,
  userId,
  onPress,
  onAcknowledge,
  acknowledging,
  compact,
}: Props) {
  const cfg = alertConfig(alert.type);
  const isActive = alert.status === 'active';
  const acked = isAcknowledgedByUser(alert, userId);
  const needsAck = isActive && !acked;
  const locationLine =
    extractLocationLine(alert.message) || formatAlertCoords(alert.location);
  const caseNumber =
    typeof alert.caseId === 'object' && alert.caseId?.caseNumber
      ? alert.caseId.caseNumber
      : undefined;

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper
      style={[
        styles.card,
        { borderLeftColor: cfg.color },
        isActive ? { backgroundColor: cfg.bg } : styles.cardResolved,
        needsAck && styles.cardUrgent,
      ]}
      {...(onPress ? { onPress, activeOpacity: 0.85 } : {})}
    >
      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: cfg.color + '22' }]}>
          <Ionicons name={cfg.icon} size={compact ? 18 : 20} color={cfg.color} />
        </View>
        <View style={styles.headerMeta}>
          <View style={styles.badgeRow}>
            <Text style={[styles.type, { color: cfg.color }]}>{alert.type.toUpperCase()}</Text>
            <View style={[styles.priorityBadge, { backgroundColor: priorityColor(alert.priority) + '22' }]}>
              <Text style={[styles.priorityText, { color: priorityColor(alert.priority) }]}>
                {priorityLabel(alert.priority)}
              </Text>
            </View>
            {!isActive && (
              <View style={styles.resolvedBadge}>
                <Text style={styles.resolvedText}>RESOLVED</Text>
              </View>
            )}
          </View>
          <Text style={styles.time}>{formatRelativeTime(alert.createdAt)}</Text>
        </View>
        {onPress && <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />}
      </View>

      <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={compact ? 1 : 2}>
        {alert.title}
      </Text>
      {!compact && (
        <Text style={styles.message} numberOfLines={3}>
          {alert.message.replace(/\n\nLocation:.*$/s, '').trim()}
        </Text>
      )}
      {locationLine ? (
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={14} color={Colors.accent} />
          <Text style={styles.locationText} numberOfLines={2}>
            {locationLine}
          </Text>
        </View>
      ) : null}
      {caseNumber ? (
        <Text style={styles.caseRef}>Case {caseNumber}</Text>
      ) : null}

      {needsAck && onAcknowledge && (
        <TouchableOpacity
          style={styles.ackBtn}
          onPress={() => onAcknowledge(alert._id)}
          disabled={acknowledging}
          activeOpacity={0.85}
        >
          {acknowledging ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
              <Text style={styles.ackText}>Acknowledge receipt</Text>
            </>
          )}
        </TouchableOpacity>
      )}
      {acked && isActive && (
        <View style={styles.ackdRow}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
          <Text style={styles.ackdText}>You acknowledged this alert</Text>
        </View>
      )}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderLeftWidth: 4,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    gap: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardResolved: {
    backgroundColor: Colors.cardAlt,
    opacity: 0.92,
  },
  cardUrgent: {
    borderColor: Colors.dangerBorder,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMeta: { flex: 1, gap: 2 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  type: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  priorityBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  priorityText: { fontSize: 10, fontWeight: '800' },
  resolvedBadge: {
    backgroundColor: Colors.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  resolvedText: { fontSize: 9, fontWeight: '700', color: Colors.textSecondary },
  time: { fontSize: 11, color: Colors.textLight },
  title: { fontSize: 16, fontWeight: '800', color: Colors.text, lineHeight: 22 },
  titleCompact: { fontSize: 14 },
  message: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  locationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  locationText: { flex: 1, fontSize: 13, color: Colors.accent, fontWeight: '600' },
  caseRef: { fontSize: 12, color: Colors.textLight, fontFamily: 'monospace' },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  ackText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  ackdRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  ackdText: { fontSize: 12, color: Colors.success, fontWeight: '600' },
});
