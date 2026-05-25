import React, { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { alertsAPI, casesAPI } from '../../lib/api';
import { subscribeAlertNew } from '../../lib/socket';
import { isAcknowledgedByUser } from '../../lib/alertUtils';
import { Colors } from '../../constants/colors';
import AlertCard from '../../components/alerts/AlertCard';
import type { DashboardScreenProps } from '../../navigation/types';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const QUICK_ACTIONS: Array<{
  label: string;
  sub: string;
  icon: IoniconName;
  color: string;
  tab?: 'Search' | 'Alerts' | 'Cases';
  stack?: 'SearchHistory';
}> = [
  { label: 'ID Search', sub: 'Fayda / FN', icon: 'search', color: Colors.accent, tab: 'Search' },
  { label: 'Alerts', sub: 'Broadcasts', icon: 'notifications', color: Colors.danger, tab: 'Alerts' },
  { label: 'My Cases', sub: 'Assigned', icon: 'folder-open', color: Colors.primaryLight, tab: 'Cases' },
  { label: 'History', sub: 'Past lookups', icon: 'time', color: Colors.textSecondary, stack: 'SearchHistory' },
];

export default function DashboardScreen({ navigation }: DashboardScreenProps) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const {
    data: activeAlerts = [],
    isFetching: alertsFetching,
    refetch: refetchAlerts,
  } = useQuery({
    queryKey: ['alerts', 'active'],
    queryFn: alertsAPI.active,
    refetchInterval: 30_000,
  });

  const {
    data: caseStats,
    isFetching: statsFetching,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['cases', 'stats'],
    queryFn: casesAPI.getStats,
  });

  const { data: myCases } = useQuery({
    queryKey: ['cases', 'my-recent'],
    queryFn: () => casesAPI.list({ limit: 4 }),
  });

  useEffect(() => {
    let unsub: (() => void) | undefined;
    subscribeAlertNew(() => {
      qc.invalidateQueries({ queryKey: ['alerts', 'active'] });
      qc.invalidateQueries({ queryKey: ['alerts'] });
    }).then((off) => {
      unsub = off;
    });
    return () => unsub?.();
  }, [qc]);

  const unackAlerts = useMemo(
    () =>
      activeAlerts.filter(
        (a) => a.status === 'active' && !isAcknowledgedByUser(a, user?._id),
      ),
    [activeAlerts, user?._id],
  );

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const isRefreshing = alertsFetching || statsFetching;

  async function handleRefresh() {
    await Promise.all([refetchAlerts(), refetchStats()]);
  }

  const assignedCount =
    myCases?.data?.filter((c) =>
      (c.assignedOfficerIds ?? []).some(
        (o) => (typeof o === 'string' ? o : o._id) === user?._id,
      ),
    ).length ?? 0;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={Colors.accent} />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.avatar}>
              <Ionicons name="shield-checkmark" size={28} color="#fff" />
            </View>
            <View style={styles.heroText}>
              <Text style={styles.greeting}>{greeting()}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {user?.rank ? `${user.rank} ` : ''}
                {user?.fullName}
              </Text>
              <View style={styles.stationChip}>
                <Ionicons name="business" size={12} color="rgba(255,255,255,0.8)" />
                <Text style={styles.station} numberOfLines={1}>
                  {user?.stationId?.name ?? 'Station'}
                  {user?.stationId?.district ? ` · ${user.stationId.district}` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>{user?.badgeNumber}</Text>
            </View>
          </View>
        </View>

        {/* Urgent alerts strip */}
        {unackAlerts.length > 0 ? (
          <TouchableOpacity
            style={styles.urgentCard}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('Alerts')}
          >
            <View style={styles.urgentIcon}>
              <Ionicons name="alert-circle" size={26} color="#fff" />
            </View>
            <View style={styles.urgentBody}>
              <Text style={styles.urgentTitle}>
                {unackAlerts.length} alert{unackAlerts.length !== 1 ? 's' : ''} need acknowledgment
              </Text>
              <Text style={styles.urgentSub} numberOfLines={1}>
                {unackAlerts[0]?.title}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color="#fff" />
          </TouchableOpacity>
        ) : (
          <View style={styles.clearCard}>
            <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
            <Text style={styles.clearText}>No pending alert acknowledgments</Text>
          </View>
        )}

        {/* Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today&apos;s overview</Text>
          <View style={styles.statsGrid}>
            <TouchableOpacity
              style={[styles.statTile, unackAlerts.length > 0 && styles.statTileDanger]}
              onPress={() => navigation.navigate('Alerts')}
            >
              <Ionicons
                name="notifications"
                size={22}
                color={unackAlerts.length > 0 ? Colors.danger : Colors.accent}
              />
              <Text style={styles.statValue}>{unackAlerts.length}</Text>
              <Text style={styles.statLabel}>Need ack</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.statTile}
              onPress={() => navigation.navigate('Alerts')}
            >
              <Ionicons name="radio-button-on" size={22} color={Colors.warning} />
              <Text style={styles.statValue}>{activeAlerts.length}</Text>
              <Text style={styles.statLabel}>Active alerts</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.statTile}
              onPress={() => navigation.navigate('Cases')}
            >
              <Ionicons name="folder-open" size={22} color={Colors.primaryLight} />
              <Text style={styles.statValue}>{assignedCount || '—'}</Text>
              <Text style={styles.statLabel}>My cases</Text>
            </TouchableOpacity>
            <View style={styles.statTile}>
              <Ionicons name="stats-chart" size={22} color={Colors.info} />
              <Text style={styles.statValue}>{caseStats?.open ?? '—'}</Text>
              <Text style={styles.statLabel}>Open (station)</Text>
            </View>
          </View>
        </View>

        {/* Quick actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick actions</Text>
          <View style={styles.actionsRow}>
            {QUICK_ACTIONS.map((action) => (
              <TouchableOpacity
                key={action.label}
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => {
                  if (action.stack === 'SearchHistory') {
                    navigation.navigate('SearchHistory');
                  } else if (action.tab) {
                    navigation.navigate(action.tab);
                  }
                }}
              >
                <View style={[styles.actionIcon, { backgroundColor: action.color + '18' }]}>
                  <Ionicons name={action.icon} size={24} color={action.color} />
                </View>
                <Text style={styles.actionLabel}>{action.label}</Text>
                <Text style={styles.actionSub}>{action.sub}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Alert preview */}
        {unackAlerts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Priority alerts</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Alerts')}>
                <Text style={styles.seeAll}>View all</Text>
              </TouchableOpacity>
            </View>
            {unackAlerts.slice(0, 2).map((alert) => (
              <AlertCard
                key={alert._id}
                alert={alert}
                userId={user?._id}
                compact
                onPress={() =>
                  navigation.navigate('AlertDetail', {
                    alertId: alert._id,
                    title: alert.title,
                  })
                }
              />
            ))}
          </View>
        )}

        {/* Recent cases */}
        {(myCases?.data?.length ?? 0) > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent cases</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Cases')}>
                <Text style={styles.seeAll}>All cases</Text>
              </TouchableOpacity>
            </View>
            {myCases!.data.slice(0, 3).map((c) => (
              <TouchableOpacity
                key={c._id}
                style={styles.caseRow}
                onPress={() =>
                  navigation.navigate('CaseDetail', {
                    caseId: c._id,
                    caseNumber: c.caseNumber,
                  })
                }
              >
                <View style={styles.caseIcon}>
                  <Ionicons name="document-text" size={18} color={Colors.accent} />
                </View>
                <View style={styles.caseBody}>
                  <Text style={styles.caseNumber}>{c.caseNumber}</Text>
                  <Text style={styles.caseMeta} numberOfLines={1}>
                    {c.crimeType.replace(/_/g, ' ')} · {c.status.replace(/_/g, ' ')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {isRefreshing && (
          <ActivityIndicator style={styles.loader} color={Colors.accent} />
        )}

        <View style={{ height: 28 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  hero: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: { flex: 1, gap: 2 },
  greeting: { fontSize: 13, color: 'rgba(255,255,255,0.65)', fontWeight: '500' },
  name: { fontSize: 20, fontWeight: '800', color: '#fff' },
  stationChip: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  station: { fontSize: 12, color: 'rgba(255,255,255,0.75)', flex: 1 },
  badgePill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800', fontFamily: 'monospace' },

  urgentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: -18,
    backgroundColor: Colors.danger,
    borderRadius: 16,
    padding: 16,
    shadowColor: Colors.danger,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  urgentIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentBody: { flex: 1 },
  urgentTitle: { fontSize: 15, fontWeight: '800', color: '#fff' },
  urgentSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  clearCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: -18,
    backgroundColor: Colors.successLight,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.successBorder,
  },
  clearText: { fontSize: 14, fontWeight: '600', color: Colors.successDark },

  section: { paddingHorizontal: 16, paddingTop: 22, gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Colors.text },
  seeAll: { fontSize: 14, color: Colors.accent, fontWeight: '700' },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    width: '47.5%',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statTileDanger: {
    borderColor: Colors.dangerBorder,
    backgroundColor: Colors.dangerLight,
  },
  statValue: { fontSize: 26, fontWeight: '800', color: Colors.text },
  statLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },

  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: {
    width: '47.5%',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 14, fontWeight: '800', color: Colors.text },
  actionSub: { fontSize: 11, color: Colors.textLight },

  caseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  caseIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.infoLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caseBody: { flex: 1 },
  caseNumber: { fontSize: 14, fontWeight: '800', color: Colors.text, fontFamily: 'monospace' },
  caseMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, textTransform: 'capitalize' },
  loader: { marginTop: 12 },
});
