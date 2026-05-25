import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAuth } from '../../contexts/AuthContext';
import { secureStorage } from '../../lib/secureStorage';
import { getApiErrorMessage } from '../../lib/getApiErrorMessage';
import { Config } from '../../constants/config';
import { Colors } from '../../constants/colors';
import type { LoginScreenProps } from '../../navigation/types';

export default function LoginScreen(_props: LoginScreenProps) {
  const { login } = useAuth();
  const [badgeNumber, setBadgeNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [biometricReady, setBiometricReady] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('Biometrics');

  useEffect(() => {
    (async () => {
      const [enabled, creds, types] = await Promise.all([
        secureStorage.getBiometricEnabled(),
        secureStorage.getBiometricCredentials(),
        LocalAuthentication.supportedAuthenticationTypesAsync(),
      ]);
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricReady(Boolean(enabled && creds && hasHw && enrolled));
      if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        setBiometricLabel('Face ID');
      } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        setBiometricLabel('Fingerprint');
      }
    })();
  }, []);

  const runLogin = useCallback(
    async (badge: string, pass: string) => {
      setError(null);
      setIsLoading(true);
      try {
        await login(badge.trim().toUpperCase(), pass);
      } catch (err: unknown) {
        setError(getApiErrorMessage(err, 'Login failed. Check your credentials.'));
      } finally {
        setIsLoading(false);
      }
    },
    [login],
  );

  const handleLogin = useCallback(() => {
    if (!badgeNumber.trim()) {
      setError('Badge number is required.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }
    runLogin(badgeNumber, password);
  }, [badgeNumber, password, runLogin]);

  const handleBiometricLogin = useCallback(async () => {
    try {
      const enabled = await secureStorage.getBiometricEnabled();
      const creds = await secureStorage.getBiometricCredentials();
      if (!enabled || !creds) {
        Alert.alert(
          'Set up biometrics',
          'Sign in with your badge and password, then enable biometric login in Profile → Security.',
        );
        return;
      }
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        Alert.alert('Not Available', 'Biometric authentication is not available on this device.');
        return;
      }
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) {
        Alert.alert(
          'Not Set Up',
          'No biometrics enrolled. Set up fingerprint or Face ID in your device settings.',
        );
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Sign in to SafeNet',
        fallbackLabel: 'Use password',
        cancelLabel: 'Cancel',
      });
      if (!result.success) return;
      setBadgeNumber(creds.badgeNumber);
      await runLogin(creds.badgeNumber, creds.password);
    } catch {
      Alert.alert('Error', 'Biometric authentication failed.');
    }
  }, [runLogin]);

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.shieldWrap}>
              <Ionicons name="shield-checkmark" size={52} color="#fff" />
            </View>
            <Text style={styles.brandTitle}>SAFENET</Text>
            <Text style={styles.brandSub}>OFFICER PORTAL</Text>
            <Text style={styles.brandCountry}>Ethiopia Federal Police</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign In to Continue</Text>
            <Text style={styles.cardSub}>Authorised personnel only</Text>

            {biometricReady && (
              <TouchableOpacity
                style={styles.biometricPrimary}
                onPress={handleBiometricLogin}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                <Ionicons name="finger-print" size={28} color={Colors.accent} />
                <View>
                  <Text style={styles.biometricPrimaryTitle}>Sign in with {biometricLabel}</Text>
                  <Text style={styles.biometricPrimarySub}>Fast, secure access</Text>
                </View>
              </TouchableOpacity>
            )}

            {biometricReady && (
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or use badge</Text>
                <View style={styles.dividerLine} />
              </View>
            )}

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Badge Number</Text>
              <View style={styles.inputRow}>
                <Ionicons name="id-card-outline" size={20} color={Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. OFF-01-01"
                  placeholderTextColor={Colors.textLight}
                  value={badgeNumber}
                  onChangeText={(t) => {
                    setBadgeNumber(t);
                    setError(null);
                  }}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="next"
                  editable={!isLoading}
                />
              </View>
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={20} color={Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Enter your password"
                  placeholderTextColor={Colors.textLight}
                  value={password}
                  onChangeText={(t) => {
                    setPassword(t);
                    setError(null);
                  }}
                  secureTextEntry={!showPassword}
                  autoCorrect={false}
                  returnKeyType="go"
                  onSubmitEditing={handleLogin}
                  editable={!isLoading}
                />
                <TouchableOpacity onPress={() => setShowPassword((p) => !p)} style={styles.eyeBtn}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={Colors.textLight}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, isLoading && styles.loginBtnDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="log-in-outline" size={20} color="#fff" />
                  <Text style={styles.loginBtnText}>SIGN IN</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.apiHint} numberOfLines={2}>
            API: {Config.API_URL}
          </Text>

          <View style={styles.footer}>
            <Ionicons name="lock-closed" size={12} color={Colors.textLight} />
            <Text style={styles.footerText}>Encrypted · Secure · Authorised Access Only</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.primary },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 24 },
  header: {
    alignItems: 'center',
    paddingTop: 48,
    paddingBottom: 36,
    gap: 8,
  },
  shieldWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  brandTitle: { fontSize: 34, fontWeight: '900', color: '#fff', letterSpacing: 6 },
  brandSub: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.7)', letterSpacing: 3 },
  brandCountry: { fontSize: 12, color: 'rgba(255,255,255,0.5)', letterSpacing: 1 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    marginHorizontal: 20,
    padding: 24,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  cardTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  cardSub: { fontSize: 13, color: Colors.textLight, textAlign: 'center', marginTop: -8 },
  biometricPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.accent,
    backgroundColor: Colors.infoLight,
  },
  biometricPrimaryTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  biometricPrimarySub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { fontSize: 12, color: Colors.textLight, fontWeight: '600' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: { flex: 1, color: Colors.dangerDark, fontSize: 13, fontWeight: '500' },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 52,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, color: Colors.text, height: '100%' },
  eyeBtn: { padding: 4, marginLeft: 4 },
  loginBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 14,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  loginBtnDisabled: { opacity: 0.6 },
  loginBtnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1.5 },
  apiHint: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.35)',
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 24,
    fontFamily: 'monospace',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
    paddingHorizontal: 32,
  },
  footerText: { fontSize: 11, color: 'rgba(255,255,255,0.35)' },
});
