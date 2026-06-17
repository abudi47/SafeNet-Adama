import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { faydaAPI, casesAPI } from '../../lib/api';
import { searchHistory } from '../../lib/history';
import { Colors } from '../../constants/colors';
import { Config } from '../../constants/config';
import CitizenCard from '../../components/search/CitizenCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorCard from '../../components/common/ErrorCard';
import type { SearchScreenProps } from '../../navigation/types';
import type { Citizen, WantedStatus } from '../../types';

type SearchMode = 'verify' | 'name';

interface CitizenWithStatus extends Citizen {
  wantedStatus?: WantedStatus;
}

export default function SearchScreen({ navigation, route }: SearchScreenProps) {
  const [mode, setMode] = useState<SearchMode>('verify');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CitizenWithStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Verify by ID ────────────────────────────────────────────────────────────

  const verifyById = useCallback(async (id: string) => {
    if (!id.trim()) return;
    setIsLoading(true);
    setError(null);
    setHasSearched(true);
    setResults([]);
    try {
      const data = await faydaAPI.verify(id.trim());
      if (data.fayda.verified && data.fayda.citizen) {
        const citizen = data.fayda.citizen;
        const withStatus: CitizenWithStatus = {
          ...citizen,
          wantedStatus: data.criminalRecord?.wantedStatus ?? 'clear',
        };
        setResults([withStatus]);
        // Save to history
        await searchHistory.add({
          query: id.trim(),
          queryType: 'id',
          result: {
            fullName: citizen.fullName,
            faydaId: citizen.faydaId,
            wantedStatus: data.criminalRecord?.wantedStatus ?? 'clear',
            photo: citizen.photo,
            verified: true,
          },
        });
      } else {
        setResults([]);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Verification failed. Check the ID and try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const scannedId = route.params?.scannedFaydaId;
      if (!scannedId) return;

      setMode('verify');
      setQuery(scannedId);
      verifyById(scannedId);
      navigation.setParams({ scannedFaydaId: undefined });
    }, [route.params?.scannedFaydaId, navigation, verifyById]),
  );

  // ── Search by name ───────────────────────────────────────────────────────────

  const searchByName = useCallback(async (q: string) => {
    if (q.trim().length < Config.SEARCH_MIN_CHARS) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const citizens = await casesAPI.citizenSearch(q.trim());
      // Also cross-check criminal records for each citizen
      const withStatuses: CitizenWithStatus[] = citizens;
      setResults(withStatuses);

      if (citizens.length > 0) {
        await searchHistory.add({
          query: q.trim(),
          queryType: 'name',
          result: {
            fullName: `${citizens.length} result${citizens.length > 1 ? 's' : ''}`,
          },
        });
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Search failed. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ── Input handlers ───────────────────────────────────────────────────────────

  const handleQueryChange = useCallback(
    (text: string) => {
      setQuery(text);
      setError(null);
      if (mode === 'name') {
        if (debounceTimer.current) clearTimeout(debounceTimer.current);
        debounceTimer.current = setTimeout(() => searchByName(text), Config.SEARCH_DEBOUNCE_MS);
      }
    },
    [mode, searchByName],
  );

  const handleSubmit = useCallback(() => {
    Keyboard.dismiss();
    if (mode === 'verify') {
      verifyById(query);
    } else {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      searchByName(query);
    }
  }, [mode, query, verifyById, searchByName]);

  const handleClear = useCallback(() => {
    setQuery('');
    setResults([]);
    setError(null);
    setHasSearched(false);
  }, []);

  const handleSelectCitizen = useCallback(
    (citizen: CitizenWithStatus) => {
      navigation.navigate('PersonDetails', {
        nationalId: citizen.faydaId,
        displayName: citizen.fullName,
      });
    },
    [navigation],
  );

  const handleModeSwitch = useCallback((newMode: SearchMode) => {
    setMode(newMode);
    setQuery('');
    setResults([]);
    setError(null);
    setHasSearched(false);
  }, []);

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Search</Text>
        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => navigation.navigate('SearchHistory')}
        >
          <Ionicons name="time-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Mode toggle */}
      <View style={styles.modeRow}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'verify' && styles.modeBtnActive]}
          onPress={() => handleModeSwitch('verify')}
        >
          <Ionicons
            name="card-outline"
            size={16}
            color={mode === 'verify' ? '#fff' : Colors.textSecondary}
          />
          <Text style={[styles.modeBtnText, mode === 'verify' && styles.modeBtnTextActive]}>
            Verify by ID
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'name' && styles.modeBtnActive]}
          onPress={() => handleModeSwitch('name')}
        >
          <Ionicons
            name="person-outline"
            size={16}
            color={mode === 'name' ? '#fff' : Colors.textSecondary}
          />
          <Text style={[styles.modeBtnText, mode === 'name' && styles.modeBtnTextActive]}>
            Search by Name
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchBar}>
        {mode === 'verify' ? (
          <TouchableOpacity
            style={styles.scanBtn}
            onPress={() => navigation.navigate('FaydaQrScanner')}
            accessibilityLabel="Scan Fayda QR code"
          >
            <Ionicons name="qr-code-outline" size={22} color={Colors.accent} />
          </TouchableOpacity>
        ) : (
          <Ionicons name="search-outline" size={20} color={Colors.textLight} style={styles.searchIcon} />
        )}
        <TextInput
          style={styles.searchInput}
          placeholder={
            mode === 'verify'
              ? 'Enter Fayda ID (e.g. FYD-1001-AA01)'
              : 'Enter full name...'
          }
          placeholderTextColor={Colors.textLight}
          value={query}
          onChangeText={handleQueryChange}
          autoCapitalize={mode === 'verify' ? 'characters' : 'words'}
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={handleSubmit}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={20} color={Colors.textLight} />
          </TouchableOpacity>
        )}
        {mode === 'verify' && (
          <TouchableOpacity
            style={styles.searchActionBtn}
            onPress={handleSubmit}
            disabled={isLoading || !query.trim()}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.searchActionText}>Verify</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Hint */}
      <Text style={styles.hint}>
        {mode === 'verify'
          ? 'Enter a Fayda National ID, scan the QR code on the ID card, or use an FN number to verify.'
          : 'Enter at least 2 characters to search citizens by name.'}
      </Text>

      {/* Error */}
      {error && <ErrorCard message={error} onRetry={handleSubmit} />}

      {/* Loading */}
      {isLoading && (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={Colors.accent} />
          <Text style={styles.loadingText}>
            {mode === 'verify' ? 'Verifying...' : 'Searching...'}
          </Text>
        </View>
      )}

      {/* Results */}
      {!isLoading && !error && (
        <FlatList
          data={results}
          keyExtractor={(item) => item.faydaId}
          renderItem={({ item }) => (
            <CitizenCard
              citizen={item}
              wantedStatus={item.wantedStatus}
              onPress={() => handleSelectCitizen(item)}
            />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            hasSearched && !isLoading ? (
              <EmptyState
                icon="person-remove-outline"
                title="No records found"
                subtitle={
                  mode === 'verify'
                    ? 'No citizen found with that ID. Verify the ID and try again.'
                    : 'No citizens matched that name in the database.'
                }
              />
            ) : null
          }
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  historyBtn: { padding: 4 },

  modeRow: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  modeBtnActive: { backgroundColor: Colors.accent },
  modeBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  modeBtnTextActive: { color: '#fff' },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 52,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  searchIcon: {},
  scanBtn: {
    padding: 4,
    marginRight: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    height: '100%',
  },
  clearBtn: { padding: 2 },
  searchActionBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginLeft: 4,
  },
  searchActionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  hint: {
    fontSize: 12,
    color: Colors.textLight,
    marginHorizontal: 20,
    marginTop: 10,
    lineHeight: 16,
  },

  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 20,
    justifyContent: 'center',
  },
  loadingText: { color: Colors.textSecondary, fontSize: 14 },

  list: { paddingTop: 12, paddingBottom: 24 },
});
