import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { useAuth } from '../../contexts/AuthContext';
import { authAPI } from '../../lib/api';
import { secureStorage } from '../../lib/secureStorage';
import { normalizeImageUri } from '../../lib/normalizeImageUri';
import { Colors } from '../../constants/colors';
import BiometricPasswordModal from '../../components/auth/BiometricPasswordModal';
import type { ProfileScreenProps } from '../../navigation/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

function InfoItem({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function SettingRow({
  icon,
  label,
  subtitle,
  right,
  onPress,
  danger,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
}) {
  const color = danger ? Colors.danger : Colors.accent;
  return (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      disabled={!onPress && !right}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIcon, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingLabel, danger && { color: Colors.danger }]}>{label}</Text>
        {subtitle ? <Text style={styles.settingSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={16} color={Colors.textLight} /> : null)}
    </TouchableOpacity>
  );
}

export default function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { user, logout } = useAuth();
  const avatarUri = normalizeImageUri(user?.avatar);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [biometricPasswordModal, setBiometricPasswordModal] = useState(false);

  useEffect(() => {
    (async () => {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(hasHw && enrolled);

      const enabled = await secureStorage.getBiometricEnabled();
      setBiometricEnabled(enabled);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const settings = await Notifications.getPermissionsAsync() as any;
      setNotifEnabled(settings.granted ?? settings.status === 'granted');
    })();
  }, []);

  const handleBiometricToggle = useCallback(async (value: boolean) => {
    if (value) {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verify your identity to enable biometric login',
      });
      if (!result.success) return;
      setBiometricPasswordModal(true);
      return;
    }
    await secureStorage.setBiometricEnabled(false);
    await secureStorage.clearBiometricCredentials();
    setBiometricEnabled(false);
  }, []);

  const confirmBiometricPassword = useCallback(
    async (password: string) => {
      if (!user?.badgeNumber) return;
      setBiometricPasswordModal(false);
      await secureStorage.setBiometricCredentials(user.badgeNumber, password);
      await secureStorage.setBiometricEnabled(true);
      setBiometricEnabled(true);
      Alert.alert('Enabled', 'You can sign in with fingerprint or Face ID on the login screen.');
    },
    [user?.badgeNumber],
  );

  const handleNotificationsToggle = useCallback(async (value: boolean) => {
    if (value) {
      if (!Device.isDevice) {
        Alert.alert('Not Available', 'Push notifications require a physical device.');
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const permResult = await Notifications.requestPermissionsAsync() as any;
      const status = permResult.status ?? (permResult.granted ? 'granted' : 'denied');
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Enable notifications in your device settings to receive alerts.',
        );
        return;
      }
      const token = await Notifications.getExpoPushTokenAsync().catch(() => null);
      if (token) {
        await authAPI.registerFcmToken(token.data).catch(() => {});
      }
      setNotifEnabled(true);
    } else {
      await authAPI.removeFcmToken().catch(() => {});
      setNotifEnabled(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of SafeNet?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: logout,
        },
      ],
    );
  }, [logout]);

  const handleClearHistory = useCallback(() => {
    Alert.alert(
      'Clear Search History',
      'All saved search history will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            const { searchHistory } = await import('../../lib/history');
            await searchHistory.clear();
            Alert.alert('Done', 'Search history cleared.');
          },
        },
      ],
    );
  }, []);

  const initials = user?.fullName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() ?? '?';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        {/* Avatar + name */}
        <View style={styles.avatarSection}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
          <Text style={styles.officerName}>
            {user?.rank ? `${user.rank} ` : ''}{user?.fullName}
          </Text>
          <Text style={styles.officerBadge}>{user?.badgeNumber}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>
              {user?.role?.replace('_', ' ').toUpperCase() ?? 'OFFICER'}
            </Text>
          </View>
        </View>

        {/* Officer details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Officer Details</Text>
          <View style={styles.card}>
            <InfoItem label="Full Name" value={user?.fullName} />
            <InfoItem label="Badge" value={user?.badgeNumber} />
            <InfoItem label="Rank" value={user?.rank} />
            <InfoItem label="Role" value={user?.role?.replace('_', ' ')} />
            <InfoItem label="Email" value={user?.email} />
            <InfoItem label="Phone" value={user?.phone} />
            <InfoItem label="Station" value={user?.stationId?.name} />
            <InfoItem label="District" value={user?.stationId?.district} />
          </View>
        </View>

        {/* Security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>
          <View style={styles.card}>
            <SettingRow
              icon="finger-print-outline"
              label="Biometric Login"
              subtitle={
                biometricAvailable
                  ? 'Use fingerprint or Face ID to sign in'
                  : 'Not available on this device'
              }
              right={
                <Switch
                  value={biometricEnabled}
                  onValueChange={handleBiometricToggle}
                  disabled={!biometricAvailable}
                  trackColor={{ false: Colors.border, true: Colors.accent }}
                  thumbColor={biometricEnabled ? '#fff' : '#fff'}
                />
              }
            />
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.card}>
            <SettingRow
              icon="notifications-outline"
              label="Push Notifications"
              subtitle="Receive alerts for wanted/missing persons and emergencies"
              right={
                <Switch
                  value={notifEnabled}
                  onValueChange={handleNotificationsToggle}
                  trackColor={{ false: Colors.border, true: Colors.accent }}
                  thumbColor="#fff"
                />
              }
            />
          </View>
        </View>

        {/* Data */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data</Text>
          <View style={styles.card}>
            <SettingRow
              icon="time-outline"
              label="Search History"
              subtitle="View and manage your search history"
              onPress={() => (navigation as any).navigate('SearchHistory')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="trash-outline"
              label="Clear Search History"
              subtitle="Delete all saved searches"
              onPress={handleClearHistory}
            />
          </View>
        </View>

        {/* Sign out */}
        <View style={styles.section}>
          <View style={styles.card}>
            <SettingRow
              icon="log-out-outline"
              label="Sign Out"
              subtitle="Securely log out of SafeNet"
              onPress={handleLogout}
              danger
            />
          </View>
        </View>

        {/* App info */}
        <View style={styles.appInfo}>
          <Ionicons name="shield-checkmark" size={20} color={Colors.textLight} />
          <Text style={styles.appInfoText}>SafeNet Mobile — Officer Portal</Text>
          <Text style={styles.appVersion}>v1.0.0 · Ethiopia Federal Police</Text>
          <Text style={styles.appSecurity}>🔒 Encrypted · Authorised Use Only</Text>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
      <BiometricPasswordModal
        visible={biometricPasswordModal}
        badgeNumber={user?.badgeNumber ?? ''}
        onConfirm={confirmBiometricPassword}
        onCancel={() => setBiometricPasswordModal(false)}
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

  avatarSection: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    paddingBottom: 28,
    paddingTop: 8,
    gap: 6,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarFallback: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: 32, fontWeight: '800', color: '#fff' },
  officerName: { fontSize: 20, fontWeight: '800', color: '#fff' },
  officerBadge: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace' },
  roleBadge: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 4,
  },
  roleText: { fontSize: 11, fontWeight: '700', color: '#fff', letterSpacing: 0.5 },

  section: { paddingHorizontal: 16, paddingTop: 20, gap: 10 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingLeft: 4,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 16 },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  infoLabel: { fontSize: 14, color: Colors.textSecondary },
  infoValue: { fontSize: 14, color: Colors.text, fontWeight: '600', textAlign: 'right', flex: 1, marginLeft: 12 },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: { flex: 1 },
  settingLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  settingSubtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  appInfo: {
    alignItems: 'center',
    paddingTop: 32,
    gap: 4,
  },
  appInfoText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  appVersion: { fontSize: 11, color: Colors.textLight },
  appSecurity: { fontSize: 11, color: Colors.textLight },
});
