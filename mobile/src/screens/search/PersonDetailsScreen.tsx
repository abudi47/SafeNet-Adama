import React from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { faydaAPI, criminalRecordsAPI } from '../../lib/api';
import { normalizeImageUri } from '../../lib/normalizeImageUri';
import { Colors } from '../../constants/colors';
import WantedBanner from '../../components/search/WantedBanner';
import MissingBanner from '../../components/search/MissingBanner';
import { WantedStatusBadge, VerificationStatusBadge } from '../../components/common/StatusBadge';
import ErrorCard from '../../components/common/ErrorCard';
import type { PersonDetailsScreenProps } from '../../navigation/types';
import type { Citizen, CriminalRecord } from '../../types';

// ─── Info row ─────────────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

// ─── Section card ─────────────────────────────────────────────────────────────

function SectionCard({ title, icon, children, accent }: {
  title: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={18} color={accent ?? Colors.accent} />
        <Text style={[styles.sectionTitle, accent ? { color: accent } : null]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

// ─── Address formatter ────────────────────────────────────────────────────────

function formatAddress(addr: Citizen['address'] | undefined): string | null {
  if (!addr) return null;
  const parts = [
    addr.specificAddress,
    addr.kebele ? `Kebele ${addr.kebele}` : null,
    addr.woreda ? `Woreda ${addr.woreda}` : null,
    addr.zone,
    addr.region,
  ].filter(Boolean);
  return parts.join(', ') || null;
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function PersonDetailsScreen({ route, navigation }: PersonDetailsScreenProps) {
  const { nationalId } = route.params;

  const {
    data: verifyData,
    isLoading: verifyLoading,
    error: verifyError,
    refetch: refetchVerify,
  } = useQuery({
    queryKey: ['fayda', 'verify', nationalId],
    queryFn: () => faydaAPI.verify(nationalId),
    retry: 1,
  });

  const {
    data: criminalRecord,
    isLoading: criminalLoading,
  } = useQuery({
    queryKey: ['criminal-record', nationalId],
    queryFn: () => criminalRecordsAPI.lookup(nationalId),
    enabled: !!verifyData,
    retry: 1,
  });

  const isLoading = verifyLoading;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Querying records...</Text>
      </SafeAreaView>
    );
  }

  if (verifyError || !verifyData) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorCard
          message="Failed to retrieve citizen data. The ID may be invalid or the service is unavailable."
          onRetry={refetchVerify}
        />
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const { fayda, criminalRecord: recordSummary } = verifyData;
  const citizen = fayda.citizen;
  const photoUri = normalizeImageUri(citizen.photo);
  const wantedStatus = criminalRecord?.wantedStatus ?? recordSummary?.wantedStatus ?? 'clear';
  const isVerified = fayda.verified;

  const initials = citizen.fullName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── Status Banner (WANTED / MISSING) ── */}
        {wantedStatus === 'wanted' && <WantedBanner />}
        {wantedStatus === 'missing' && <MissingBanner />}

        {/* ── Person header ── */}
        <View style={[
          styles.personHeader,
          wantedStatus === 'wanted' && styles.personHeaderDanger,
          wantedStatus === 'missing' && styles.personHeaderWarning,
        ]}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.photo} />
          ) : (
            <View style={[styles.photo, styles.photoFallback]}>
              <Text style={styles.photoInitials}>{initials}</Text>
            </View>
          )}

          <View style={styles.personInfo}>
            <Text style={styles.personName}>{citizen.fullName}</Text>
            <Text style={styles.faydaId}>{citizen.faydaId}</Text>
            <View style={styles.badgeRow}>
              <WantedStatusBadge status={wantedStatus} />
              {!isVerified && (
                <View style={styles.unverifiedBadge}>
                  <Ionicons name="close-circle" size={12} color={Colors.dangerDark} />
                  <Text style={styles.unverifiedText}>UNVERIFIED</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={styles.body}>

          {/* ── Identity Details ── */}
          <SectionCard title="Identity" icon="card-outline">
            <InfoRow label="Fayda ID" value={citizen.faydaId} />
            <InfoRow label="FN Number" value={citizen.fnNumber} />
            <InfoRow label="ID Status" value={fayda.idStatus?.toUpperCase()} />
            {citizen.verificationStatus && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Verification</Text>
                <VerificationStatusBadge status={citizen.verificationStatus} />
              </View>
            )}
            {citizen.issuedAt && (
              <InfoRow
                label="Issued"
                value={new Date(citizen.issuedAt).toLocaleDateString('en-ET')}
              />
            )}
            {citizen.expiresAt && (
              <InfoRow
                label="Expires"
                value={new Date(citizen.expiresAt).toLocaleDateString('en-ET')}
              />
            )}
          </SectionCard>

          {/* ── Personal Information ── */}
          <SectionCard title="Personal Information" icon="person-outline">
            <InfoRow label="Full Name" value={citizen.fullName} />
            <InfoRow
              label="Date of Birth"
              value={citizen.dateOfBirth ? new Date(citizen.dateOfBirth).toLocaleDateString('en-ET') : null}
            />
            <InfoRow
              label="Gender"
              value={citizen.gender
                ? citizen.gender.charAt(0).toUpperCase() + citizen.gender.slice(1)
                : null}
            />
            <InfoRow label="Nationality" value={citizen.nationality} />
            <InfoRow label="Phone" value={citizen.phone} />
            <InfoRow label="Email" value={citizen.email} />
            <InfoRow label="Address" value={formatAddress(citizen.address)} />
          </SectionCard>

          {/* ── Criminal Status ── */}
          {criminalLoading ? (
            <View style={styles.recordLoading}>
              <ActivityIndicator size="small" color={Colors.accent} />
              <Text style={styles.loadingText}>Checking criminal records...</Text>
            </View>
          ) : criminalRecord ? (
            <CriminalRecordSection record={criminalRecord} />
          ) : recordSummary?.found === false ? (
            <SectionCard title="Criminal Status" icon="shield-checkmark" accent={Colors.success}>
              <View style={styles.clearRow}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
                <Text style={styles.clearText}>No criminal record on file</Text>
              </View>
            </SectionCard>
          ) : null}

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Criminal Record sub-component ───────────────────────────────────────────

function CriminalRecordSection({ record }: { record: CriminalRecord }) {
  const isWanted = record.wantedStatus === 'wanted';
  const accent = isWanted
    ? Colors.danger
    : record.wantedStatus === 'missing'
    ? Colors.warning
    : Colors.textSecondary;

  return (
    <View>
      <SectionCard title="Criminal Record" icon="warning-outline" accent={accent}>
        <View style={[styles.wantedStatusRow, {
          backgroundColor: isWanted
            ? Colors.dangerLight
            : record.wantedStatus === 'missing'
            ? Colors.warningLight
            : Colors.successLight,
        }]}>
          <WantedStatusBadge status={record.wantedStatus} />
          <Text style={[styles.convictionLabel, { color: accent }]}>
            {record.convictionStatus?.toUpperCase().replace('_', ' ')}
          </Text>
        </View>

        {record.charges.length > 0 && (
          <View style={styles.chargesBlock}>
            <Text style={styles.subLabel}>Charges</Text>
            {record.charges.map((charge, i) => (
              <View key={i} style={styles.chargeItem}>
                <Ionicons name="chevron-forward" size={13} color={Colors.danger} />
                <Text style={styles.chargeText}>{charge}</Text>
              </View>
            ))}
          </View>
        )}

        <InfoRow label="Offense Count" value={record.offenseCount > 0 ? `${record.offenseCount}` : null} />
        <InfoRow label="Sentence Status" value={record.sentenceStatus?.replace('_', ' ').toUpperCase()} />

        {record.physicalDescription && (
          <>
            <Text style={[styles.subLabel, { marginTop: 10 }]}>Physical Description</Text>
            <InfoRow label="Height" value={record.physicalDescription.height} />
            <InfoRow label="Weight" value={record.physicalDescription.weight} />
            <InfoRow label="Marks" value={record.physicalDescription.distinguishingMarks} />
          </>
        )}
      </SectionCard>

      {/* Criminal history */}
      {record.criminalHistory.length > 0 && (
        <SectionCard title="Criminal History" icon="time-outline" accent={Colors.danger}>
          {record.criminalHistory.map((h, i) => (
            <View key={i} style={styles.historyItem}>
              <View style={styles.historyDot} />
              <View style={styles.historyContent}>
                <Text style={styles.historyCrimeType}>{h.crimeType}</Text>
                {h.date && (
                  <Text style={styles.historyMeta}>
                    {new Date(h.date).toLocaleDateString('en-ET')}
                    {h.disposition ? `  ·  ${h.disposition}` : ''}
                  </Text>
                )}
                {h.sentence && <Text style={styles.historyMeta}>Sentence: {h.sentence}</Text>}
              </View>
            </View>
          ))}
        </SectionCard>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '500' },

  personHeader: {
    backgroundColor: Colors.primary,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  personHeaderDanger: { backgroundColor: Colors.dangerDark },
  personHeaderWarning: { backgroundColor: Colors.warningDark },

  photo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  photoFallback: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoInitials: { fontSize: 28, fontWeight: '800', color: '#fff' },

  personInfo: { flex: 1, gap: 6 },
  personName: { fontSize: 19, fontWeight: '800', color: '#fff' },
  faydaId: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },

  unverifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.dangerLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  unverifiedText: { fontSize: 10, fontWeight: '700', color: Colors.dangerDark },

  body: { gap: 12, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },

  sectionCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 3,
    gap: 8,
  },
  infoLabel: { fontSize: 13, color: Colors.textSecondary, flex: 1 },
  infoValue: { fontSize: 13, color: Colors.text, fontWeight: '600', flex: 2, textAlign: 'right' },

  wantedStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    padding: 12,
  },
  convictionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  chargesBlock: { gap: 4 },
  subLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chargeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chargeText: { fontSize: 13, color: Colors.danger, fontWeight: '600' },

  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.danger,
    marginTop: 5,
  },
  historyContent: { flex: 1, gap: 2 },
  historyCrimeType: { fontSize: 13, fontWeight: '700', color: Colors.text },
  historyMeta: { fontSize: 12, color: Colors.textSecondary },

  clearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successLight,
    borderRadius: 8,
    padding: 12,
  },
  clearText: { fontSize: 14, color: Colors.successDark, fontWeight: '600' },

  recordLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
  },

  backBtn: { paddingVertical: 10 },
  backBtnText: { color: Colors.accent, fontSize: 15, fontWeight: '600' },
});
