import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { searchHistory } from '../../lib/history';
import { Colors } from '../../constants/colors';
import EmptyState from '../../components/common/EmptyState';
import { WantedStatusBadge } from '../../components/common/StatusBadge';
import type { SearchHistoryEntry } from '../../types';
import type { SearchHistoryScreenProps } from '../../navigation/types';

function groupByDate(entries: SearchHistoryEntry[]): Array<{ date: string; items: SearchHistoryEntry[] }> {
  const map = new Map<string, SearchHistoryEntry[]>();
  entries.forEach((e) => {
    const day = new Date(e.timestamp).toLocaleDateString('en-ET', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    if (!map.has(day)) map.set(day, []);
    map.get(day)!.push(e);
  });
  return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
}

export default function SearchHistoryScreen({ navigation }: SearchHistoryScreenProps) {
  const [entries, setEntries] = useState<SearchHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const all = await searchHistory.getAll();
    setEntries(all);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = useCallback(async (id: string) => {
    await searchHistory.remove(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      'Clear History',
      'Delete all search history? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await searchHistory.clear();
            setEntries([]);
          },
        },
      ],
    );
  }, []);

  const groups = groupByDate(entries);

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      {entries.length > 0 && (
        <View style={styles.topBar}>
          <Text style={styles.countText}>{entries.length} search{entries.length !== 1 ? 'es' : ''}</Text>
          <TouchableOpacity onPress={handleClearAll}>
            <Text style={styles.clearText}>Clear All</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={groups}
        keyExtractor={(item) => item.date}
        renderItem={({ item: group }) => (
          <View>
            <Text style={styles.groupDate}>{group.date}</Text>
            {group.items.map((entry) => (
              <TouchableOpacity
                key={entry.id}
                style={styles.historyItem}
                onPress={() => {
                  if (entry.queryType === 'id') {
                    navigation.navigate('PersonDetails', {
                      nationalId: entry.query,
                      displayName: entry.result?.fullName,
                    });
                  }
                }}
                activeOpacity={entry.queryType === 'id' ? 0.7 : 1}
              >
                <View style={[styles.iconWrap, { backgroundColor: entry.queryType === 'id' ? Colors.accent + '18' : Colors.primaryLight + '18' }]}>
                  <Ionicons
                    name={entry.queryType === 'id' ? 'card-outline' : 'person-outline'}
                    size={18}
                    color={entry.queryType === 'id' ? Colors.accent : Colors.primaryLight}
                  />
                </View>

                <View style={styles.entryInfo}>
                  <Text style={styles.entryQuery}>{entry.query}</Text>
                  {entry.result?.fullName ? (
                    <Text style={styles.entryName} numberOfLines={1}>{entry.result.fullName}</Text>
                  ) : null}
                  <View style={styles.entryMeta}>
                    <Text style={styles.entryTime}>
                      {new Date(entry.timestamp).toLocaleTimeString('en-ET', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                    <Text style={styles.entryType}>
                      {entry.queryType === 'id' ? 'ID Verify' : 'Name Search'}
                    </Text>
                  </View>
                  {entry.result?.wantedStatus && entry.result.wantedStatus !== 'clear' ? (
                    <View style={styles.badgeWrap}>
                      <WantedStatusBadge status={entry.result.wantedStatus} />
                    </View>
                  ) : null}
                </View>

                <TouchableOpacity onPress={() => handleDelete(entry.id)} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={18} color={Colors.textLight} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon="time-outline"
              title="No search history"
              subtitle="Your recent citizen lookups will appear here."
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

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.card,
  },
  countText: { fontSize: 14, color: Colors.textSecondary, fontWeight: '500' },
  clearText: { fontSize: 14, color: Colors.danger, fontWeight: '600' },

  list: { paddingBottom: 24 },

  groupDate: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
  },

  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryInfo: { flex: 1, gap: 2 },
  entryQuery: { fontSize: 14, fontWeight: '700', color: Colors.text, fontFamily: 'monospace' },
  entryName: { fontSize: 13, color: Colors.textSecondary },
  entryMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  entryTime: { fontSize: 11, color: Colors.textLight },
  entryType: { fontSize: 11, color: Colors.textLight },
  badgeWrap: { marginTop: 4 },
  deleteBtn: { padding: 4 },
});
