import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { casesAPI, criminalRecordDraftsAPI, evidenceAPI } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/getApiErrorMessage';
import {
  CASE_STATUS_COLORS,
  formatCaseLocation,
  formatCaseStatus,
  formatCrimeType,
  getAllowedStatusTransitions,
  PRIORITY_COLORS,
  SUSPECT_PRIORITY_COLORS,
  SUSPECT_PRIORITY_LABELS,
  SUSPECT_STATUS_LABELS,
} from '../../lib/caseUtils';
import { Colors } from '../../constants/colors';
import ErrorCard from '../../components/common/ErrorCard';
import LinkPersonModal from '../../components/cases/LinkPersonModal';
import AddEvidenceModal from '../../components/cases/AddEvidenceModal';
import SuspectClassifyModal from '../../components/cases/SuspectClassifyModal';
import type { CaseDetailScreenProps } from '../../navigation/types';
import type { CasePersonLink, CaseTimeline, CriminalRecordDraft, EvidenceItem } from '../../types';

type TabKey = 'overview' | 'people' | 'evidence' | 'timeline';

const TABS: Array<{ key: TabKey; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = [
  { key: 'overview', label: 'Overview', icon: 'document-text-outline' },
  { key: 'people', label: 'People', icon: 'people-outline' },
  { key: 'evidence', label: 'Evidence', icon: 'cube-outline' },
  { key: 'timeline', label: 'Timeline', icon: 'time-outline' },
];

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function CaseDetailScreen({ route, navigation }: CaseDetailScreenProps) {
  const { caseId } = route.params;
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('overview');
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkRole, setLinkRole] = useState('suspect');
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [classifyLink, setClassifyLink] = useState<CasePersonLink | null>(null);
  const [note, setNote] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);

  const refreshAll = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['case', caseId] });
    qc.invalidateQueries({ queryKey: ['case-timeline', caseId] });
    qc.invalidateQueries({ queryKey: ['case-person-links', caseId] });
    qc.invalidateQueries({ queryKey: ['case-evidence', caseId] });
    qc.invalidateQueries({ queryKey: ['case-drafts', caseId] });
  }, [qc, caseId]);

  const {
    data: caseData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['case', caseId],
    queryFn: () => casesAPI.get(caseId),
  });

  const { data: timeline = [] } = useQuery({
    queryKey: ['case-timeline', caseId],
    queryFn: () => casesAPI.getTimeline(caseId),
    enabled: !!caseData,
  });

  const { data: personLinks = [] } = useQuery({
    queryKey: ['case-person-links', caseId],
    queryFn: () => casesAPI.getPersonLinks(caseId),
    enabled: !!caseData,
  });

  const { data: evidenceList = [] } = useQuery({
    queryKey: ['case-evidence', caseId],
    queryFn: async () => {
      const res = await evidenceAPI.list({ caseId, limit: 50 });
      return res.data as EvidenceItem[];
    },
    enabled: !!caseData,
  });

  const { data: drafts = [] } = useQuery({
    queryKey: ['case-drafts', caseId],
    queryFn: () => criminalRecordDraftsAPI.list({ caseId }),
    enabled: !!caseData,
  });

  const draftByLinkId = useMemo(() => {
    const map = new Map<string, CriminalRecordDraft>();
    for (const d of drafts) {
      const lid =
        typeof d.casePersonLinkId === 'string'
          ? d.casePersonLinkId
          : (d.casePersonLinkId as { _id?: string } | undefined)?._id;
      if (lid) map.set(lid, d);
    }
    return map;
  }, [drafts]);

  const isAssigned = useMemo(() => {
    if (!caseData || !user) return false;
    return (caseData.assignedOfficerIds ?? []).some(
      (o) => o._id === user._id || (o as { _id?: string })._id === user._id,
    );
  }, [caseData, user]);

  const canManage =
    user?.role === 'admin' ||
    user?.role === 'commander' ||
    user?.role === 'cso' ||
    ((user?.role === 'officer' || user?.role === 'investigator') && isAssigned);

  const nextStatuses = useMemo(() => {
    if (!caseData || !user?.role) return [];
    return getAllowedStatusTransitions(user.role, caseData.status);
  }, [caseData, user?.role]);

  const statusMutation = useMutation({
    mutationFn: (status: string) => casesAPI.updateStatus(caseId, status),
    onSuccess: () => {
      refreshAll();
      Alert.alert('Status updated', 'Case status has been changed.');
    },
    onError: (err) => Alert.alert('Error', getApiErrorMessage(err, 'Failed to update status.')),
  });

  const noteMutation = useMutation({
    mutationFn: (text: string) => casesAPI.addNote(caseId, text),
    onSuccess: () => {
      setNote('');
      setShowNoteInput(false);
      refreshAll();
    },
    onError: (err) => Alert.alert('Error', getApiErrorMessage(err, 'Failed to add note.')),
  });

  const openLinkModal = (role: string) => {
    setLinkRole(role);
    setLinkModalOpen(true);
  };

  const tabCounts: Partial<Record<TabKey, number>> = {
    people: personLinks.length,
    evidence: evidenceList.length,
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.centerText}>Loading case...</Text>
      </SafeAreaView>
    );
  }

  if (isError || !caseData) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorCard
          message={getApiErrorMessage(error, 'Failed to load case. You may not be assigned to this case.')}
          onRetry={refetch}
        />
      </SafeAreaView>
    );
  }

  const statusColor = CASE_STATUS_COLORS[caseData.status] ?? Colors.textLight;
  const priorityColor = PRIORITY_COLORS[caseData.priority ?? 'medium'] ?? Colors.accent;
  const officers = caseData.assignedOfficerIds ?? [];
  const suspectCount = personLinks.filter((l) => l.relationshipType === 'suspect').length;
  const evidenceItems =
    evidenceList.length > 0 ? evidenceList : ((caseData.evidenceIds ?? []) as EvidenceItem[]);

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <LinkPersonModal
        visible={linkModalOpen}
        caseId={caseId}
        caseNumber={caseData.caseNumber}
        initialRole={linkRole}
        onClose={() => setLinkModalOpen(false)}
        onLinked={refreshAll}
      />
      <AddEvidenceModal
        visible={evidenceModalOpen}
        caseId={caseId}
        caseNumber={caseData.caseNumber}
        onClose={() => setEvidenceModalOpen(false)}
        onUploaded={refreshAll}
      />
      <SuspectClassifyModal
        visible={!!classifyLink}
        caseId={caseId}
        caseData={caseData}
        link={classifyLink}
        existingDraft={classifyLink ? draftByLinkId.get(classifyLink._id) : undefined}
        onClose={() => setClassifyLink(null)}
        onSaved={refreshAll}
      />

      <View style={styles.caseHeader}>
        <Text style={styles.caseNumber}>{caseData.caseNumber}</Text>
        <View style={[styles.statusChip, { backgroundColor: statusColor + '22' }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {formatCaseStatus(caseData.status).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.crimeType}>{formatCrimeType(caseData.crimeType)}</Text>
        {caseData.priority ? (
          <Text style={[styles.priorityLine, { color: priorityColor }]}>
            {caseData.priority.toUpperCase()} priority
          </Text>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabScroll}
        contentContainerStyle={styles.tabScrollContent}
      >
        {TABS.map((t) => {
          const count = tabCounts[t.key];
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => setTab(t.key)}
            >
              <Ionicons
                name={t.icon}
                size={18}
                color={active ? '#fff' : Colors.textSecondary}
              />
              <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>
                {t.label}
              </Text>
              {count != null && count > 0 ? (
                <View style={[styles.tabBadge, active && styles.tabBadgeActive]}>
                  <Text style={[styles.tabBadgeText, active && styles.tabBadgeTextActive]}>
                    {count}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {canManage && (
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => openLinkModal('suspect')}>
            <Ionicons name="person-add" size={18} color={Colors.accent} />
            <Text style={styles.actionText}>Link</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setEvidenceModalOpen(true)}>
            <Ionicons name="cloud-upload-outline" size={18} color={Colors.accent} />
            <Text style={styles.actionText}>Evidence</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('Tabs', { screen: 'Search' })}
          >
            <Ionicons name="search" size={18} color={Colors.accent} />
            <Text style={styles.actionText}>ID Search</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        style={styles.contentScroll}
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={refreshAll} tintColor={Colors.accent} />
        }
        showsVerticalScrollIndicator={false}
      >
          {tab === 'overview' && (
            <>
              {canManage && nextStatuses.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Update status</Text>
                  <View style={styles.statusActions}>
                    {nextStatuses.map((s) => (
                      <TouchableOpacity
                        key={s}
                        style={styles.statusActionBtn}
                        onPress={() => statusMutation.mutate(s)}
                        disabled={statusMutation.isPending}
                      >
                        <Text style={styles.statusActionText}>→ {formatCaseStatus(s)}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Case information</Text>
                <InfoRow label="Location" value={formatCaseLocation(caseData.location)} />
                <InfoRow label="Station" value={caseData.stationId?.name} />
                <InfoRow label="Created" value={new Date(caseData.createdAt).toLocaleDateString('en-ET')} />
                {caseData.description ? (
                  <Text style={styles.desc}>{caseData.description}</Text>
                ) : null}
              </View>

              {officers.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Assigned officers</Text>
                  {officers.map((o) => (
                    <Text key={o._id} style={styles.listLine}>
                      {o.fullName} ({o.badgeNumber})
                    </Text>
                  ))}
                </View>
              )}

              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>Add note</Text>
                  <TouchableOpacity onPress={() => setShowNoteInput((v) => !v)}>
                    <Ionicons name={showNoteInput ? 'chevron-up' : 'add'} size={22} color={Colors.accent} />
                  </TouchableOpacity>
                </View>
                {showNoteInput && (
                  <>
                    <TextInput
                      style={styles.noteInput}
                      placeholder="Investigation note..."
                      value={note}
                      onChangeText={setNote}
                      multiline
                    />
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={() => noteMutation.mutate(note.trim())}
                      disabled={!note.trim() || noteMutation.isPending}
                    >
                      <Text style={styles.primaryBtnText}>Save note</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </>
          )}

          {tab === 'people' && (
            <>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.sectionHeading}>
                  {personLinks.length} linked · {suspectCount} suspect(s)
                </Text>
                {canManage && (
                  <TouchableOpacity onPress={() => openLinkModal('witness')}>
                    <Text style={styles.linkAction}>+ Link person</Text>
                  </TouchableOpacity>
                )}
              </View>

              {personLinks.length === 0 ? (
                <Text style={styles.empty}>No persons linked. Search by National ID or name to link.</Text>
              ) : (
                personLinks.map((link) => (
                  <View key={link._id} style={styles.personCard}>
                    <View style={styles.personCardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.personName}>
                          {link.citizenSnapshot?.fullName ?? link.citizenFaydaId}
                        </Text>
                        <Text style={styles.personMeta}>
                          {link.citizenFaydaId} · {link.relationshipType}
                        </Text>
                        {link.relationshipType === 'suspect' && link.suspectPriority ? (
                          <Text
                            style={[
                              styles.suspectBadge,
                              {
                                color:
                                  SUSPECT_PRIORITY_COLORS[link.suspectPriority] ??
                                  Colors.textSecondary,
                              },
                            ]}
                          >
                            {SUSPECT_PRIORITY_LABELS[link.suspectPriority] ?? link.suspectPriority}
                            {link.suspectStatus
                              ? ` · ${SUSPECT_STATUS_LABELS[link.suspectStatus] ?? link.suspectStatus}`
                              : ''}
                          </Text>
                        ) : null}
                        {draftByLinkId.get(link._id) ? (
                          <Text style={styles.draftBadge}>
                            Draft: {draftByLinkId.get(link._id)!.status}
                          </Text>
                        ) : null}
                        {link.notes ? <Text style={styles.personNotes}>{link.notes}</Text> : null}
                      </View>
                      <TouchableOpacity
                        onPress={() =>
                          link.citizenFaydaId &&
                          navigation.navigate('PersonDetails', {
                            nationalId: link.citizenFaydaId,
                            displayName: link.citizenSnapshot?.fullName,
                          })
                        }
                      >
                        <Ionicons name="open-outline" size={22} color={Colors.accent} />
                      </TouchableOpacity>
                    </View>
                    {link.relationshipType === 'suspect' && canManage && (
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={() => setClassifyLink(link)}
                      >
                        <Ionicons name="settings-outline" size={16} color={Colors.accent} />
                        <Text style={styles.secondaryBtnText}>Classify suspect</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}

            </>
          )}

          {tab === 'evidence' && (
            <>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.sectionHeading}>{evidenceItems.length} item(s)</Text>
                {canManage && (
                  <TouchableOpacity onPress={() => setEvidenceModalOpen(true)}>
                    <Text style={styles.linkAction}>+ Upload</Text>
                  </TouchableOpacity>
                )}
              </View>
              {evidenceItems.length === 0 ? (
                <Text style={styles.empty}>No evidence yet.</Text>
              ) : (
                evidenceItems.map((ev) => (
                  <TouchableOpacity
                    key={ev._id}
                    style={styles.evidenceCard}
                    onPress={() =>
                      navigation.navigate('EvidenceDetail', {
                        evidenceId: ev._id,
                        qrCode: ev.qrCode,
                      })
                    }
                    activeOpacity={0.7}
                  >
                    <View style={styles.evidenceCardRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.evidenceQr}>{ev.qrCode ?? 'Evidence'}</Text>
                        <Text style={styles.evidenceMeta}>
                          {ev.type} · {ev.status ?? 'collected'}
                        </Text>
                        {ev.description ? (
                          <Text style={styles.evidenceDesc} numberOfLines={2}>
                            {ev.description}
                          </Text>
                        ) : null}
                      </View>
                      <Ionicons name="chevron-forward" size={22} color={Colors.textLight} />
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </>
          )}

          {tab === 'timeline' && (
            <View style={styles.card}>
              {timeline.length === 0 ? (
                <Text style={styles.empty}>No timeline events.</Text>
              ) : (
                timeline.map((event: CaseTimeline, i) => (
                  <View key={event._id ?? i} style={styles.timelineItem}>
                    <Text style={styles.timelineType}>{event.type.replace(/_/g, ' ')}</Text>
                    <Text style={styles.timelineText}>{event.text}</Text>
                    <Text style={styles.timelineDate}>
                      {new Date(event.createdAt).toLocaleString('en-ET')}
                      {event.user?.fullName ? ` · ${event.user.fullName}` : ''}
                    </Text>
                  </View>
                ))
              )}
            </View>
          )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  centerText: { marginTop: 12, color: Colors.textSecondary },

  caseHeader: {
    backgroundColor: Colors.primary,
    padding: 20,
    gap: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  caseNumber: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace', fontWeight: '700' },
  statusChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginLeft: 'auto' },
  statusText: { fontSize: 11, fontWeight: '700' },
  crimeType: { fontSize: 18, fontWeight: '800', color: '#fff', width: '100%' },
  priorityLine: { fontSize: 12, fontWeight: '600' },

  tabScroll: {
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    maxHeight: 56,
  },
  tabScrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.cardAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabPillActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  tabPillText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  tabPillTextActive: { color: '#fff' },
  tabBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  tabBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  tabBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary },
  tabBadgeTextActive: { color: '#fff' },
  contentScroll: { flex: 1 },

  actionsRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: Colors.cardAlt,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionText: { fontSize: 11, fontWeight: '600', color: Colors.accent },

  body: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionHeading: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  linkAction: { color: Colors.accent, fontWeight: '700', fontSize: 14 },

  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  infoLabel: { fontSize: 13, color: Colors.textSecondary },
  infoValue: { fontSize: 13, fontWeight: '600', color: Colors.text, flex: 1, textAlign: 'right' },
  desc: { fontSize: 13, color: Colors.text, lineHeight: 18, marginTop: 4 },
  listLine: { fontSize: 14, color: Colors.text, paddingVertical: 2 },

  statusActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusActionBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  statusActionText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  noteInput: {
    backgroundColor: Colors.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    minHeight: 80,
    fontSize: 14,
    color: Colors.text,
  },
  primaryBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  suspectBadge: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  draftBadge: { fontSize: 11, color: Colors.warning, fontWeight: '600', marginTop: 2 },
  secondaryBtn: {
    marginTop: 8,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: 8,
  },
  secondaryBtnText: { color: Colors.accent, fontWeight: '600', fontSize: 12 },

  personCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  personCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  personName: { fontSize: 15, fontWeight: '700', color: Colors.text },
  personMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  personNotes: { fontSize: 12, color: Colors.text, marginTop: 6, fontStyle: 'italic' },

  evidenceCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  evidenceCardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  evidenceQr: { fontFamily: 'monospace', fontWeight: '700', fontSize: 14 },
  evidenceMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  evidenceDesc: { fontSize: 13, color: Colors.text, marginTop: 4 },

  timelineItem: {
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  timelineType: { fontSize: 10, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase' },
  timelineText: { fontSize: 13, color: Colors.text, marginTop: 4, lineHeight: 18 },
  timelineDate: { fontSize: 11, color: Colors.textLight, marginTop: 4 },

  empty: { textAlign: 'center', color: Colors.textLight, padding: 24, fontSize: 14 },
});
