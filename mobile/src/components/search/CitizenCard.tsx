import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { WantedStatusBadge } from '../common/StatusBadge';
import { normalizeImageUri } from '../../lib/normalizeImageUri';
import type { Citizen, WantedStatus } from '../../types';

interface Props {
  citizen: Citizen;
  wantedStatus?: WantedStatus;
  onPress: () => void;
}

export default function CitizenCard({ citizen, wantedStatus, onPress }: Props) {
  const photoUri = normalizeImageUri(citizen.photo);
  const initials = citizen.fullName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.avatarFallback]}>
          <Text style={styles.initials}>{initials}</Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {citizen.fullName}
        </Text>
        <Text style={styles.id} numberOfLines={1}>
          {citizen.faydaId}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.metaText}>
            {citizen.gender ? citizen.gender.charAt(0).toUpperCase() + citizen.gender.slice(1) : ''}
            {citizen.gender && citizen.nationality ? '  ·  ' : ''}
            {citizen.nationality}
          </Text>
        </View>
        {wantedStatus && wantedStatus !== 'clear' ? (
          <View style={styles.badgeRow}>
            <WantedStatusBadge status={wantedStatus} />
          </View>
        ) : null}
      </View>

      <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  avatarFallback: {
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  id: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'monospace',
  },
  meta: {
    flexDirection: 'row',
  },
  metaText: {
    fontSize: 12,
    color: Colors.textLight,
  },
  badgeRow: {
    marginTop: 4,
  },
});
