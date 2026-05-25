import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../../contexts/AuthContext';
import { alertsAPI } from '../../lib/api';
import { subscribeAlertNew } from '../../lib/socket';
import { isAcknowledgedByUser, sortAlertsForOfficer } from '../../lib/alertUtils';
import { Colors } from '../../constants/colors';
import AlertCard from '../../components/alerts/AlertCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorCard from '../../components/common/ErrorCard';
import type { Alert } from '../../types';
import type { AlertsScreenProps } from '../../navigation/types';

type TabKey = 'needs_action' | 'active' | 'all';

export default function AlertsScreen({ navigation }: AlertsScreenProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('needs_action');
  const [ackingId, setAckingId] = useState<string | null>(null);

  const {
    data: alerts = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<Alert[]>({
    queryKey: ['alerts'],
    queryFn: () => alertsAPI.list({ limit: 50 }),
    refetchInterval: 30_000,
  });

  const sorted = useMemo(
    () => sortAlertsForOfficer(alerts, user?._id),
    [alerts, user?._id],
  );

  const unackCount = useMemo(
    () =>
      alerts.filter(
        (a) => a.status === 'active' && !isAcknowledgedByUser(a, user?._id),
      ).length,
    [alerts, user?._id],
  );

  const activeCount = alerts.filter((a) => a.status === 'active').length;

  const displayed = useMemo(() => {
    if (tab === 'needs_action') {
      return sorted.filter(
        (a) => a.status === 'active' && !isAcknowledgedByUser(a, user?._id),
      );
    }
    if (tab === 'active') {
      return sorted.filter((a) => a.status === 'active');
    }
    return sorted;
  }, [sorted, tab, user?._id]);

  const acknowledgeMutation = useMutation({
    mutationFn: alertsAPI.acknowledge,
    onMutate: (id) => setAckingId(id),
    onSettled: () => setAckingId(null),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] });
      qc.invalidateQueries({ queryKey: ['alerts', 'active'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    },
  });

  useEffect(() => {
    let unsub: (() => void) | undefined;
    subscribeAlertNew(() => {
      qc.invalidateQueries({ queryKey: ['alerts'] });
      qc.invalidateQueries({ queryKey: ['alerts', 'active'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }).then((off) => {
      unsub = off;
    });
    return () => unsub?.();
  }, [qc]);

  const TABS: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: 'needs_action', label: 'Needs action', count: unackCount },
    { key: 'active', label: 'Active', count: activeCount },
    { key: 'all', label: 'All', count: alerts.length },
  ];

  const renderItem = useCallback(
    ({ item }: { item: Alert }) => (
      <AlertCard
        alert={item}
        userId={user?._id}
        onPress={() =>
          navigation.navigate('AlertDetail', {
            alertId: item._id,
            title: item.title,
          })
        }
        onAcknowledge={(id) => acknowledgeMutation.mutate(id)}
        acknowledging={ackingId === item._id}
      />
    ),
    [user?._id, navigation, acknowledgeMutation, ackingId],
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Alerts</Text>
          <Text style={styles.headerSub}>
            {unackCount > 0
              ? `${unackCount} require your acknowledgment`
              : activeCount > 0
                ? `${activeCount} active at your station`
                : 'No pending alerts'}
          </Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={() => refetch()} disabled={isFetching}>
          <Ionicons name="refresh" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {unackCount > 0 && (
        <View style={styles.urgentBanner}>
          <Ionicons name="notifications" size={20} color={Colors.danger} />
          <Text style={styles.urgentText}>
            Tap an alert to read details, then acknowledge so command knows you received it.
          </Text>
        </View>
      )}

      <View style={styles.tabRow}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
            {t.count != null && t.count > 0 ? (
              <View style={[styles.tabBadge, tab === t.key && styles.tabBadgeActive]}>
                <Text style={[styles.tabBadgeText, tab === t.key && styles.tabBadgeTextActive]}>
                  {t.count}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ))}
      </View>

      {isError && (
        <View style={styles.errorWrap}>
          <ErrorCard message="Failed to load alerts." onRetry={refetch} />
        </View>
      )}

      <FlatList
        data={displayed}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={Colors.accent} />
        }
        ListEmptyComponent={
          !isLoading && !isError ? (
            <EmptyState
              icon={
                tab === 'needs_action'
                  ? 'checkmark-circle-outline'
                  : 'notifications-off-outline'
              }
              title={
                tab === 'needs_action' ? 'All caught up' : 'No alerts'
              }
              subtitle={
                tab === 'needs_action'
                  ? 'You have acknowledged every active alert.'
                  : tab === 'active'
                    ? 'No active broadcasts right now.'
                    : 'Alerts from your station will appear here.'
              }
            />
          ) : null
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4, maxWidth: 280 },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    backgroundColor: Colors.dangerLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  urgentText: { flex: 1, fontSize: 13, color: Colors.dangerDark, lineHeight: 18 },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  tabText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  tabTextActive: { color: '#fff' },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  tabBadgeText: { fontSize: 10, fontWeight: '800', color: Colors.textSecondary },
  tabBadgeTextActive: { color: '#fff' },
  errorWrap: { paddingHorizontal: 16 },
  list: { paddingTop: 4, paddingBottom: 28 },
});
