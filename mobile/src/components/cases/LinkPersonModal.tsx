import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { casesAPI } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/getApiErrorMessage';
import { Config } from '../../constants/config';
import { Colors } from '../../constants/colors';
import { RELATIONSHIP_TYPES } from '../../lib/caseUtils';
import type { Citizen } from '../../types';

interface Props {
  visible: boolean;
  caseId: string;
  caseNumber: string;
  initialRole?: string;
  onClose: () => void;
  onLinked: () => void;
}

export default function LinkPersonModal({
  visible,
  caseId,
  caseNumber,
  initialRole = 'witness',
  onClose,
  onLinked,
}: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Citizen[]>([]);
  const [selected, setSelected] = useState<Citizen | null>(null);
  const [role, setRole] = useState(initialRole);
  const [notes, setNotes] = useState('');
  const [searching, setSearching] = useState(false);
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (q.length < Config.SEARCH_MIN_CHARS) {
      setError(`Enter at least ${Config.SEARCH_MIN_CHARS} characters.`);
      return;
    }
    setSearching(true);
    setError(null);
    setResults([]);
    try {
      const citizens = await casesAPI.citizenSearch(q);
      setResults(citizens);
      if (citizens.length === 0) {
        setError('No citizens found. Try name, Fayda ID (FYD-...), or FN number.');
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Search failed.'));
    } finally {
      setSearching(false);
    }
  }, [query]);

  const handleLink = useCallback(async () => {
    if (!selected) return;
    setLinking(true);
    setError(null);
    try {
      await casesAPI.linkPerson(caseId, {
        citizenFaydaId: selected.faydaId,
        citizenFnNumber: selected.fnNumber,
        relationshipType: role,
        notes: notes.trim() || undefined,
        suspectPriority: role === 'suspect' ? 'low' : undefined,
      });
      setQuery('');
      setResults([]);
      setSelected(null);
      setNotes('');
      onLinked();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to link person.'));
    } finally {
      setLinking(false);
    }
  }, [caseId, selected, role, notes, onClose, onLinked]);

  const reset = () => {
    setQuery('');
    setResults([]);
    setSelected(null);
    setError(null);
    setRole(initialRole);
    setNotes('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Link Person</Text>
          <TouchableOpacity onPress={() => { reset(); onClose(); }}>
            <Ionicons name="close" size={28} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <Text style={styles.sub}>Search National ID — case {caseNumber}</Text>

        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder="Name, FYD-..., or FN-..."
            placeholderTextColor={Colors.textLight}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="characters"
            onSubmitEditing={handleSearch}
          />
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} disabled={searching}>
            {searching ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="search" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Text style={styles.label}>Role in case</Text>
        <View style={styles.roleRow}>
          {RELATIONSHIP_TYPES.map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.roleChip, role === r && styles.roleChipActive]}
              onPress={() => setRole(r)}
            >
              <Text style={[styles.roleChipText, role === r && styles.roleChipTextActive]}>
                {r}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FlatList
          data={results}
          keyExtractor={(item) => item.faydaId}
          style={styles.list}
          renderItem={({ item }) => {
            const isSel = selected?.faydaId === item.faydaId;
            return (
              <TouchableOpacity
                style={[styles.resultRow, isSel && styles.resultRowSelected]}
                onPress={() => setSelected(isSel ? null : item)}
              >
                <Text style={styles.resultName}>{item.fullName}</Text>
                <Text style={styles.resultId}>{item.faydaId}</Text>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            !searching && query.length >= Config.SEARCH_MIN_CHARS && !error ? (
              <Text style={styles.hint}>Search to find citizens</Text>
            ) : null
          }
        />

        <TextInput
          style={styles.notesInput}
          placeholder="Notes (optional)"
          placeholderTextColor={Colors.textLight}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <TouchableOpacity
          style={[styles.linkBtn, (!selected || linking) && styles.linkBtnDisabled]}
          onPress={handleLink}
          disabled={!selected || linking}
        >
          {linking ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.linkBtnText}>
              {selected ? `Link ${selected.fullName} as ${role}` : 'Select a citizen'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: Colors.text },
  sub: { fontSize: 13, color: Colors.textSecondary, marginBottom: 12 },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  searchInput: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 48,
    fontSize: 15,
    color: Colors.text,
  },
  searchBtn: {
    backgroundColor: Colors.accent,
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: { color: Colors.danger, fontSize: 13, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginTop: 8 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 },
  roleChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  roleChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  roleChipText: { fontSize: 11, color: Colors.textSecondary, textTransform: 'capitalize' },
  roleChipTextActive: { color: '#fff', fontWeight: '600' },
  list: { flex: 1, marginVertical: 8 },
  resultRow: {
    padding: 12,
    backgroundColor: Colors.card,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resultRowSelected: { borderColor: Colors.accent, backgroundColor: Colors.accent + '12' },
  resultName: { fontSize: 15, fontWeight: '700', color: Colors.text },
  resultId: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'monospace', marginTop: 2 },
  hint: { textAlign: 'center', color: Colors.textLight, marginTop: 24 },
  notesInput: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    minHeight: 60,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 12,
  },
  linkBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  linkBtnDisabled: { opacity: 0.5 },
  linkBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
