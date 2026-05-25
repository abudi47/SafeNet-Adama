import React, { useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { casesAPI } from '../../lib/api';
import { Colors } from '../../constants/colors';
import EmptyState from '../../components/common/EmptyState';
import ErrorCard from '../../components/common/ErrorCard';
import type { CasesScreenProps } from '../../navigation/types';
import {
  CASE_STATUS_COLORS,
  CASE_STATUS_LABELS,
  formatCaseLocation,
  formatCaseStatus,
  formatCrimeType,
} from '../../lib/caseUtils';
import type { Case, CaseStatus } from '../../types';

type StatusFilter = 'all' | CaseStatus;

function CaseCard({ item, onPress }: { item: Case; onPress: () => void }) {
  const color = CASE_STATUS_COLORS[item.status] ?? Colors.textLight;
  const locationText = formatCaseLocation(item.location);
  return (
    <TouchableOpacity style={styles.caseCard} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.statusBar, { backgroundColor: color }]} />
      <View style={styles.caseBody}>
        <View style={styles.caseTop}>
          <Text style={styles.caseNumber}>{item.caseNumber}</Text>
          <View style={[styles.statusChip, { backgroundColor: color + '22' }]}>
            <Text style={[styles.statusText, { color }]}>
              {CASE_STATUS_LABELS[item.status] ?? formatCaseStatus(item.status)}
            </Text>
          </View>
        </View>
        <Text style={styles.crimeType}>{formatCrimeType(item.crimeType)}</Text>
        {locationText ? (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={13} color={Colors.textLight} />
            <Text style={styles.locationText} numberOfLines={1}>{locationText}</Text>
          </View>
        ) : null}
        <Text style={styles.caseDate}>
          {new Date(item.createdAt).toLocaleDateString('en-ET', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
    </TouchableOpacity>
  );
}

export default function CasesScreen({ navigation }: CasesScreenProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['cases', statusFilter],
    queryFn: () =>
      casesAPI.list({
        status: statusFilter === 'all' ? undefined : statusFilter,
        limit: 50,
      }),
  });

  const cases = (data?.data ?? []).filter((c) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    const loc = formatCaseLocation(c.location) ?? '';
    return (
      c.caseNumber.toLowerCase().includes(s) ||
      c.crimeType.toLowerCase().includes(s) ||
      loc.toLowerCase().includes(s)
    );
  });

  const STATUS_FILTERS: Array<{ key: StatusFilter; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'investigating', label: 'Active' },
    { key: 'closed', label: 'Closed' },
  ];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cases</Text>
        <Text style={styles.headerSub}>{data?.total ?? 0} total</Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={Colors.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search case number, type, location..."
          placeholderTextColor={Colors.textLight}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
      </View>

      {/* Status filter */}
      <View style={styles.filterRow}>
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.chip, statusFilter === f.key && styles.chipActive]}
            onPress={() => setStatusFilter(f.key)}
          >
            <Text style={[styles.chipText, statusFilter === f.key && styles.chipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isError && <ErrorCard message="Failed to load cases." onRetry={refetch} />}

      <FlatList
        data={cases}
        keyExtractor={(item: Case) => item._id}
        renderItem={({ item }) => (
          <CaseCard
            item={item}
            onPress={() =>
              navigation.navigate('CaseDetail', {
                caseId: item._id,
                caseNumber: item.caseNumber,
              })
            }
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.accent} />
        }
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              icon="folder-open-outline"
              title="No cases found"
              subtitle={search ? 'Try a different search term.' : 'No cases match the selected filter.'}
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
    paddingTop: 14,
    paddingBottom: 14,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 2 },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text },

  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },

  list: { paddingTop: 12, paddingBottom: 24 },

  caseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  statusBar: { width: 4, alignSelf: 'stretch' },
  caseBody: { flex: 1, padding: 14, gap: 4 },
  caseTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  caseNumber: { fontSize: 13, fontWeight: '700', color: Colors.text, fontFamily: 'monospace' },
  statusChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: '700' },
  crimeType: { fontSize: 15, fontWeight: '700', color: Colors.text },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationText: { fontSize: 12, color: Colors.textSecondary, flex: 1 },
  caseDate: { fontSize: 11, color: Colors.textLight },
});
