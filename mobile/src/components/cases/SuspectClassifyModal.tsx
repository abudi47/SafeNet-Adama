import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { casesAPI } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/getApiErrorMessage';
import {
  SUSPECT_PRIORITIES,
  SUSPECT_PRIORITY_LABELS,
  SUSPECT_STATUSES,
  SUSPECT_STATUS_LABELS,
} from '../../lib/caseUtils';
import { Colors } from '../../constants/colors';
import type { Case, CasePersonLink, CriminalRecordDraft } from '../../types';

interface Props {
  visible: boolean;
  caseId: string;
  caseData: Case;
  link: CasePersonLink | null;
  existingDraft?: CriminalRecordDraft;
  onClose: () => void;
  onSaved: () => void;
}

export default function SuspectClassifyModal({
  visible,
  caseId,
  caseData,
  link,
  existingDraft,
  onClose,
  onSaved,
}: Props) {
  const [priority, setPriority] = useState('low');
  const [suspectStatus, setSuspectStatus] = useState('under_investigation');
  const [notes, setNotes] = useState('');
  const [evidenceRefs, setEvidenceRefs] = useState('');
  const [showDraft, setShowDraft] = useState(false);
  const [draftCharges, setDraftCharges] = useState('');
  const [draftEvidence, setDraftEvidence] = useState('');
  const [draftNotes, setDraftNotes] = useState('');

  useEffect(() => {
    if (!link) return;
    setPriority(link.suspectPriority || 'low');
    setSuspectStatus(link.suspectStatus || 'under_investigation');
    setNotes(link.notes || '');
    setEvidenceRefs((link.evidenceReferences || []).join(', '));
    setShowDraft(false);
    setDraftCharges(caseData.crimeType || '');
    setDraftEvidence('');
    setDraftNotes('');
  }, [link, caseData.crimeType, visible]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!link) return;
      const evidenceReferences = evidenceRefs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await casesAPI.updateSuspectClassification(caseId, link._id, {
        suspectPriority: priority,
        suspectStatus,
        notes: notes.trim() || undefined,
      });
      await casesAPI.updatePersonLink(caseId, link._id, { evidenceReferences });
    },
    onSuccess: () => {
      Alert.alert('Saved', 'Suspect classification updated.');
      onSaved();
      onClose();
    },
    onError: (err) =>
      Alert.alert('Error', getApiErrorMessage(err, 'Could not update suspect.')),
  });

  const draftMutation = useMutation({
    mutationFn: async () => {
      if (!link) return;
      const charges = draftCharges
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await casesAPI.createPersonLinkDraft(caseId, link._id, {
        charges: charges.length ? charges : [caseData.crimeType],
        crimeTypes: charges.length ? charges : [caseData.crimeType],
        evidenceSummary: draftEvidence.trim() || undefined,
        notes: draftNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      Alert.alert(
        'Draft submitted',
        'Criminal record draft is pending commander approval.',
      );
      onSaved();
      setShowDraft(false);
    },
    onError: (err) =>
      Alert.alert('Error', getApiErrorMessage(err, 'Could not submit draft.')),
  });

  if (!link) return null;

  const name = link.citizenSnapshot?.fullName ?? link.citizenFaydaId ?? 'Suspect';
  const isMainOrFinal = priority === 'main' || priority === 'final';
  const draftPending = existingDraft?.status === 'pending';

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Classify suspect</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
          <Text style={styles.subtitle}>{name}</Text>

          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Priority</Text>
            <View style={styles.chipRow}>
              {SUSPECT_PRIORITIES.map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.chip, priority === p && styles.chipActive]}
                  onPress={() => setPriority(p)}
                >
                  <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>
                    {SUSPECT_PRIORITY_LABELS[p] ?? p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Investigation status</Text>
            <View style={styles.chipCol}>
              {SUSPECT_STATUSES.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.statusRow, suspectStatus === s && styles.statusRowActive]}
                  onPress={() => setSuspectStatus(s)}
                >
                  <Text
                    style={[
                      styles.statusText,
                      suspectStatus === s && styles.statusTextActive,
                    ]}
                  >
                    {SUSPECT_STATUS_LABELS[s] ?? s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Evidence references (comma-separated QR / IDs)</Text>
            <TextInput
              style={styles.input}
              value={evidenceRefs}
              onChangeText={setEvidenceRefs}
              placeholder="EV-..., QR codes"
              placeholderTextColor={Colors.textLight}
            />

            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Investigation notes..."
              placeholderTextColor={Colors.textLight}
            />

            {isMainOrFinal && (
              <View style={styles.draftBlock}>
                <Text style={styles.draftHeading}>Criminal record draft</Text>
                {draftPending ? (
                  <Text style={styles.draftPending}>
                    A draft is already pending commander approval.
                  </Text>
                ) : !showDraft ? (
                  <TouchableOpacity
                    style={styles.draftToggle}
                    onPress={() => setShowDraft(true)}
                  >
                    <Ionicons name="document-text-outline" size={18} color={Colors.accent} />
                    <Text style={styles.draftToggleText}>Submit criminal record draft</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <Text style={styles.hint}>Charges (comma-separated)</Text>
                    <TextInput
                      style={styles.input}
                      value={draftCharges}
                      onChangeText={setDraftCharges}
                      placeholder={caseData.crimeType}
                    />
                    <Text style={styles.hint}>Evidence summary</Text>
                    <TextInput
                      style={styles.input}
                      value={draftEvidence}
                      onChangeText={setDraftEvidence}
                      placeholder="Summary of evidence..."
                    />
                    <Text style={styles.hint}>Draft notes</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      value={draftNotes}
                      onChangeText={setDraftNotes}
                      multiline
                    />
                    <TouchableOpacity
                      style={styles.secondaryBtn}
                      onPress={() => draftMutation.mutate()}
                      disabled={draftMutation.isPending}
                    >
                      {draftMutation.isPending ? (
                        <ActivityIndicator color={Colors.accent} />
                      ) : (
                        <Text style={styles.secondaryBtnText}>Submit draft for approval</Text>
                      )}
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Save classification</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: 17, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 14, color: Colors.textSecondary, paddingHorizontal: 16, marginBottom: 8 },
  scroll: { paddingHorizontal: 16, maxHeight: 420 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginTop: 12, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardAlt,
  },
  chipActive: { borderColor: Colors.accent, backgroundColor: Colors.infoLight },
  chipText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: Colors.accent },
  chipCol: { gap: 6 },
  statusRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusRowActive: { borderColor: Colors.accent, backgroundColor: Colors.infoLight },
  statusText: { fontSize: 13, color: Colors.text },
  statusTextActive: { color: Colors.accent, fontWeight: '700' },
  input: {
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: Colors.text,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  draftBlock: {
    marginTop: 16,
    padding: 12,
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    gap: 8,
  },
  draftHeading: { fontSize: 14, fontWeight: '700', color: Colors.text },
  draftPending: { fontSize: 13, color: Colors.warning },
  draftToggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  draftToggleText: { color: Colors.accent, fontWeight: '700', fontSize: 14 },
  hint: { fontSize: 11, color: Colors.textLight },
  primaryBtn: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.accent, fontWeight: '700' },
});
