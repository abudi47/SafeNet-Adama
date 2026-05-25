import React from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { evidenceAPI } from '../../lib/api';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { getApiErrorMessage } from '../../lib/getApiErrorMessage';
import { Colors } from '../../constants/colors';
import ErrorCard from '../../components/common/ErrorCard';
import type { EvidenceDetailScreenProps } from '../../navigation/types';

function isImageUrl(url: string) {
  return /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(url) || url.includes('/uploads/');
}

export default function EvidenceDetailScreen({ route }: EvidenceDetailScreenProps) {
  const { evidenceId } = route.params;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['evidence', evidenceId],
    queryFn: () => evidenceAPI.get(evidenceId),
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </SafeAreaView>
    );
  }

  if (isError || !data) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorCard
          message={getApiErrorMessage(error, 'Failed to load evidence.')}
          onRetry={refetch}
        />
      </SafeAreaView>
    );
  }

  const mediaUrls = (data.mediaUrls ?? [])
    .map((u) => resolveMediaUrl(u))
    .filter((u): u is string => !!u);

  const caseNumber =
    typeof data.caseId === 'object' && data.caseId !== null
      ? data.caseId.caseNumber
      : undefined;

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Ionicons name="cube" size={28} color={Colors.accent} />
          <Text style={styles.qr}>{data.qrCode ?? 'Evidence'}</Text>
          <View style={styles.badges}>
            <Text style={styles.typeBadge}>{data.type}</Text>
            {data.status ? (
              <Text style={styles.statusBadge}>{data.status.replace(/_/g, ' ')}</Text>
            ) : null}
          </View>
        </View>

        {caseNumber ? (
          <View style={styles.row}>
            <Text style={styles.label}>Case</Text>
            <Text style={styles.value}>{caseNumber}</Text>
          </View>
        ) : null}

        {data.description ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Description</Text>
            <Text style={styles.bodyText}>{data.description}</Text>
          </View>
        ) : null}

        {data.location?.address ? (
          <View style={styles.row}>
            <Text style={styles.label}>Location</Text>
            <Text style={styles.value}>{data.location.address}</Text>
          </View>
        ) : null}

        {data.collectedBy ? (
          <View style={styles.row}>
            <Text style={styles.label}>Collected by</Text>
            <Text style={styles.value}>
              {data.collectedBy.fullName}
              {data.collectedBy.badgeNumber ? ` (${data.collectedBy.badgeNumber})` : ''}
            </Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={styles.label}>Created</Text>
          <Text style={styles.value}>
            {new Date(data.createdAt).toLocaleString('en-ET')}
          </Text>
        </View>

        {mediaUrls.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Media ({mediaUrls.length})</Text>
            {mediaUrls.map((url, i) =>
              isImageUrl(url) ? (
                <Image key={i} source={{ uri: url }} style={styles.image} resizeMode="contain" />
              ) : (
                <TouchableOpacity key={i} style={styles.fileLink} onPress={() => Linking.openURL(url)}>
                  <Ionicons name="document-outline" size={20} color={Colors.accent} />
                  <Text style={styles.fileLinkText} numberOfLines={1}>
                    Open attachment {i + 1}
                  </Text>
                </TouchableOpacity>
              ),
            )}
          </View>
        )}

        {data.chainOfCustody && data.chainOfCustody.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Chain of custody</Text>
            {data.chainOfCustody.map((entry, i) => (
              <View key={i} style={styles.custodyItem}>
                <Text style={styles.custodyAction}>{entry.action?.replace(/_/g, ' ')}</Text>
                {entry.officerId?.fullName ? (
                  <Text style={styles.custodyMeta}>{entry.officerId.fullName}</Text>
                ) : null}
                {entry.timestamp ? (
                  <Text style={styles.custodyMeta}>
                    {new Date(entry.timestamp).toLocaleString('en-ET')}
                  </Text>
                ) : null}
                {entry.notes ? <Text style={styles.bodyText}>{entry.notes}</Text> : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  hero: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  qr: { fontFamily: 'monospace', fontSize: 16, fontWeight: '800', color: Colors.text },
  badges: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  typeBadge: {
    backgroundColor: Colors.infoLight,
    color: Colors.info,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
  },
  statusBadge: {
    backgroundColor: Colors.cardAlt,
    color: Colors.textSecondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '600',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  label: { fontSize: 13, color: Colors.textSecondary },
  value: { fontSize: 13, fontWeight: '600', color: Colors.text, flex: 1, textAlign: 'right' },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  bodyText: { fontSize: 14, color: Colors.text, lineHeight: 20 },
  image: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    backgroundColor: Colors.cardAlt,
  },
  fileLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: Colors.cardAlt,
    borderRadius: 10,
  },
  fileLinkText: { flex: 1, color: Colors.accent, fontWeight: '600' },
  custodyItem: {
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  custodyAction: { fontSize: 13, fontWeight: '700', color: Colors.text, textTransform: 'capitalize' },
  custodyMeta: { fontSize: 12, color: Colors.textLight, marginTop: 2 },
});
