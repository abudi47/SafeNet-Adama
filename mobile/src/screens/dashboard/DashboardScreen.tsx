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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format, subDays, startOfDay, isAfter } from 'date-fns';
import { useAuth } from '../../contexts/AuthContext';
import { alertsAPI, casesAPI } from '../../lib/api';
import { subscribeAlertNew } from '../../lib/socket';
import { isAcknowledgedByUser } from '../../lib/alertUtils';
import { Colors } from '../../constants/colors';
import AlertCard from '../../components/alerts/AlertCard';
import HorizontalBarChart from '../../components/dashboard/HorizontalBarChart';
import MiniBarChart from '../../components/dashboard/MiniBarChart';
import ProgressRing from '../../components/dashboard/ProgressRing';
import SegmentedBar, { type SegmentItem } from '../../components/dashboard/SegmentedBar';
import type { DashboardScreenProps } from '../../navigation/types';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const STATUS_COLORS: Record<string, string> = {
  registered: Colors.info,
  assigned: Colors.accent,
  investigating: Colors.warning,
  under_review: Colors.primaryLight,
  closed: Colors.success,
  pending: Colors.textLight,
};

const STATUS_LABELS: Record<string, string> = {
  registered: 'Registered',
  assigned: 'Assigned',
  investigating: 'Investigating',
  under_review: 'Under review',
  closed: 'Closed',
  pending: 'Pending',
};

const QUICK_ACTIONS: Array<{
  label: string;
  sub: string;
  icon: IoniconName;
  colors: [string, string];
  tab?: 'Search' | 'Alerts' | 'Cases';
  stack?: 'SearchHistory';
}> = [
  { label: 'ID Search', sub: 'Fayda / QR', icon: 'qr-code', colors: ['#2563EB', '#1E40AF'], tab: 'Search' },
  { label: 'Alerts', sub: 'Broadcasts', icon: 'notifications', colors: ['#DC2626', '#991B1B'], tab: 'Alerts' },
  { label: 'My Cases', sub: 'Assigned', icon: 'folder-open', colors: ['#1E3A8A', '#0C1A3C'], tab: 'Cases' },
  { label: 'History', sub: 'Lookups', icon: 'time', colors: ['#475569', '#334155'], stack: 'SearchHistory' },
];

function fmtLabel(key: string) {
  return key.replace(/_/g, ' ');
}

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
    queryFn: () => casesAPI.list({ limit: 30 }),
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

  const ackedCount = activeAlerts.length - unackAlerts.length;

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

  const totalCases = caseStats?.total ?? 0;
  const closedCases = caseStats?.closed ?? 0;
  const resolutionPct = totalCases > 0 ? Math.round((closedCases / totalCases) * 100) : 0;

  const statusSegments: SegmentItem[] = useMemo(() => {
    const byStatus = caseStats?.byStatus ?? {};
    const order = ['investigating', 'assigned', 'registered', 'under_review', 'pending', 'closed'];
    return order
      .filter((k) => (byStatus[k] ?? 0) > 0)
      .map((k) => ({
        key: k,
        label: STATUS_LABELS[k] ?? fmtLabel(k),
        value: byStatus[k] ?? 0,
        color: STATUS_COLORS[k] ?? Colors.accent,
      }));
  }, [caseStats?.byStatus]);

  const crimeBars = useMemo(() => {
    const byCrime = caseStats?.byCrimeType ?? {};
    return Object.entries(byCrime).map(([label, value]) => ({
      label: fmtLabel(label),
      value,
    }));
  }, [caseStats?.byCrimeType]);

  const weeklyActivity = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      return { date: startOfDay(d), label: format(d, 'EEE') };
    });
    const cases = myCases?.data ?? [];
    return days.map(({ date, label }) => ({
      label,
      value: cases.filter((c) => {
        const created = startOfDay(new Date(c.createdAt));
        return created.getTime() === date.getTime();
      }).length,
      color: Colors.accent,
    }));
  }, [myCases?.data]);

  const recentCaseCount = useMemo(() => {
    const weekAgo = subDays(new Date(), 7);
    return (myCases?.data ?? []).filter((c) => isAfter(new Date(c.createdAt), weekAgo)).length;
  }, [myCases?.data]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={Colors.accent} />
        }
      >
        {/* Hero */}
        <LinearGradient
          colors={['#060E22', '#0C1A3C', '#1E3A8A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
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

          <View style={styles.heroMetrics}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>{unackAlerts.length}</Text>
              <Text style={styles.heroMetricLbl}>Need ack</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>{assignedCount}</Text>
              <Text style={styles.heroMetricLbl}>My cases</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>{caseStats?.open ?? '—'}</Text>
              <Text style={styles.heroMetricLbl}>Open</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Alert strip */}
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
            <Text style={styles.clearText}>All alerts acknowledged — you're clear</Text>
          </View>
        )}

        {/* Analytics row */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Station analytics</Text>
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsRow}>
              <View style={styles.ringCol}>
                <ProgressRing
                  progress={resolutionPct}
                  color={Colors.success}
                  label={`${resolutionPct}%`}
                  sublabel="Closed"
                />
                <Text style={styles.ringCaption}>
                  {closedCases} of {totalCases} cases resolved
                </Text>
              </View>
              <View style={styles.alertChartCol}>
                <Text style={styles.chartHeading}>Alert status</Text>
                <MiniBarChart
                  items={[
                    { label: 'Pending', value: unackAlerts.length, color: Colors.danger },
                    { label: 'Acked', value: ackedCount, color: Colors.success },
                    { label: 'Total', value: activeAlerts.length, color: Colors.accent },
                  ]}
                />
              </View>
            </View>
          </View>
        </View>

        {/* Case pipeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Case pipeline</Text>
          <View style={styles.chartCard}>
            <SegmentedBar segments={statusSegments} height={16} />
            {statusSegments.length === 0 && (
              <Text style={styles.noData}>No case data for your station yet</Text>
            )}
          </View>
        </View>

        {/* Crime breakdown */}
        {crimeBars.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Crime types</Text>
            <View style={styles.chartCard}>
              <HorizontalBarChart items={crimeBars} maxItems={5} />
            </View>
          </View>
        )}

        {/* Weekly activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Case activity</Text>
            <View style={styles.weekBadge}>
              <Text style={styles.weekBadgeText}>{recentCaseCount} this week</Text>
            </View>
          </View>
          <View style={styles.chartCard}>
            <MiniBarChart items={weeklyActivity} />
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
                activeOpacity={0.85}
                onPress={() => {
                  if (action.stack === 'SearchHistory') {
                    navigation.navigate('SearchHistory');
                  } else if (action.tab) {
                    navigation.navigate(action.tab);
                  }
                }}
              >
                <LinearGradient
                  colors={action.colors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionGradient}
                >
                  <Ionicons name={action.icon} size={26} color="#fff" />
                </LinearGradient>
                <Text style={styles.actionLabel}>{action.label}</Text>
                <Text style={styles.actionSub}>{action.sub}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Priority alerts */}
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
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

  heroMetrics: {
    flexDirection: 'row',
    marginTop: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    paddingVertical: 14,
  },
  heroMetric: { flex: 1, alignItems: 'center', gap: 2 },
  heroMetricVal: { fontSize: 22, fontWeight: '800', color: '#fff' },
  heroMetricLbl: { fontSize: 11, color: 'rgba(255,255,255,0.65)', fontWeight: '600' },
  heroDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.15)' },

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

  section: { paddingHorizontal: 16, paddingTop: 20, gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Colors.text },
  seeAll: { fontSize: 14, color: Colors.accent, fontWeight: '700' },

  analyticsCard: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  analyticsRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ringCol: { alignItems: 'center', gap: 8, flex: 1 },
  ringCaption: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center', fontWeight: '500' },
  alertChartCol: { flex: 1.2, gap: 8 },
  chartHeading: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },

  chartCard: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noData: { fontSize: 13, color: Colors.textLight, marginTop: 8, textAlign: 'center' },

  weekBadge: {
    backgroundColor: Colors.infoLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.infoBorder,
  },
  weekBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.info },

  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionCard: {
    width: '47.5%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionGradient: {
    width: 48,
    height: 48,
    borderRadius: 14,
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
