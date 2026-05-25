import React from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../../contexts/AuthContext';
import { alertsAPI } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/getApiErrorMessage';
import {
  extractLocationLine,
  formatAlertCoords,
  formatRelativeTime,
  isAcknowledgedByUser,
} from '../../lib/alertUtils';
import { Colors } from '../../constants/colors';
import ErrorCard from '../../components/common/ErrorCard';
import type { AlertDetailScreenProps } from '../../navigation/types';

export default function AlertDetailScreen({ route, navigation }: AlertDetailScreenProps) {
  const { alertId } = route.params;
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['alert', alertId],
    queryFn: () => alertsAPI.get(alertId),
  });

  const acknowledgeMutation = useMutation({
    mutationFn: () => alertsAPI.acknowledge(alertId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] });
      qc.invalidateQueries({ queryKey: ['alerts', 'active'] });
      qc.invalidateQueries({ queryKey: ['alert', alertId] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    },
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </SafeAreaView>
    );
  }

  if (isError || !data) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorCard message={getApiErrorMessage(error, 'Failed to load alert.')} onRetry={refetch} />
      </SafeAreaView>
    );
  }

  const acked = isAcknowledgedByUser(data, user?._id);
  const locationLine = extractLocationLine(data.message) || formatAlertCoords(data.location);
  const coords = data.location?.coordinates;
  const caseId =
    typeof data.caseId === 'object' && data.caseId?._id
      ? data.caseId._id
      : typeof data.caseId === 'string'
        ? data.caseId
        : undefined;
  const caseNumber =
    typeof data.caseId === 'object' && data.caseId?.caseNumber
      ? data.caseId.caseNumber
      : undefined;

  const openMaps = () => {
    if (!coords || coords.length < 2) return;
    const [lng, lat] = coords;
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.type}>{data.type.toUpperCase()}</Text>
          <Text style={styles.title}>{data.title}</Text>
          <View style={styles.metaRow}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{data.priority.toUpperCase()}</Text>
            </View>
            <View style={[styles.pill, data.status === 'resolved' && styles.pillMuted]}>
              <Text style={styles.pillText}>{data.status}</Text>
            </View>
            <Text style={styles.time}>{formatRelativeTime(data.createdAt)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.body}>{data.message}</Text>
        </View>

        {locationLine ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <View style={styles.locationCard}>
              <Ionicons name="location" size={22} color={Colors.accent} />
              <Text style={styles.locationText}>{locationLine}</Text>
            </View>
            {coords && coords.length >= 2 ? (
              <TouchableOpacity style={styles.mapBtn} onPress={openMaps}>
                <Ionicons name="map-outline" size={18} color={Colors.accent} />
                <Text style={styles.mapBtnText}>Open in maps</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {caseId ? (
          <TouchableOpacity
            style={styles.caseLink}
            onPress={() =>
              navigation.navigate('CaseDetail', { caseId, caseNumber })
            }
          >
            <Ionicons name="folder-open-outline" size={20} color={Colors.accent} />
            <Text style={styles.caseLinkText}>View linked case {caseNumber ?? ''}</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>
        ) : null}

        {data.status === 'active' && !acked && (
          <TouchableOpacity
            style={styles.ackBtn}
            onPress={() => acknowledgeMutation.mutate()}
            disabled={acknowledgeMutation.isPending}
          >
            {acknowledgeMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={22} color="#fff" />
                <Text style={styles.ackBtnText}>Acknowledge alert</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {acked && (
          <View style={styles.ackedBanner}>
            <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
            <Text style={styles.ackedText}>You acknowledged this alert</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  hero: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
    gap: 8,
  },
  type: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.65)', letterSpacing: 1 },
  title: { fontSize: 20, fontWeight: '800', color: '#fff', lineHeight: 26 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillMuted: { opacity: 0.7 },
  pillText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  time: { color: 'rgba(255,255,255,0.6)', fontSize: 12 },
  section: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  body: { fontSize: 15, color: Colors.text, lineHeight: 22 },
  locationCard: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  locationText: { flex: 1, fontSize: 15, color: Colors.text, fontWeight: '600' },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  mapBtnText: { color: Colors.accent, fontWeight: '700', fontSize: 14 },
  caseLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  caseLinkText: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.accent },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.accent,
    paddingVertical: 16,
    borderRadius: 14,
  },
  ackBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  ackedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.successLight,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.successBorder,
  },
  ackedText: { fontSize: 15, fontWeight: '600', color: Colors.successDark },
});
