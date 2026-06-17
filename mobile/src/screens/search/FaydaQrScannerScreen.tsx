import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { parseFaydaQrPayload } from '../../lib/parseFaydaQr';
import type { FaydaQrScannerScreenProps } from '../../navigation/types';

export default function FaydaQrScannerScreen({ navigation }: FaydaQrScannerScreenProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedId, setScannedId] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const handleBarcodeScanned = useCallback(
    ({ data }: { data: string }) => {
      if (isLocked) return;

      const nationalId = parseFaydaQrPayload(data);
      if (!nationalId) {
        setScanError('This QR code does not contain a valid Fayda ID.');
        return;
      }

      setScanError(null);
      setScannedId(nationalId);
      setIsLocked(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    [isLocked],
  );

  const handleScanAgain = useCallback(() => {
    setScannedId(null);
    setScanError(null);
    setIsLocked(false);
  }, []);

  const handleVerify = useCallback(() => {
    if (!scannedId) return;
    navigation.navigate('Tabs', {
      screen: 'Search',
      params: { scannedFaydaId: scannedId },
    });
  }, [navigation, scannedId]);

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.accent} size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionRoot}>
        <Ionicons name="camera-outline" size={56} color={Colors.textLight} />
        <Text style={styles.permissionTitle}>Camera access required</Text>
        <Text style={styles.permissionText}>
          Allow camera access to scan Fayda national ID QR codes.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Grant Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.secondaryBtnText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        onBarcodeScanned={isLocked ? undefined : handleBarcodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      />

      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Scan Fayda QR</Text>
          <View style={styles.backBtn} />
        </View>

        <View style={styles.scanAreaWrap}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <Text style={styles.hint}>Align the Fayda ID QR code within the frame</Text>
        </View>

        <View style={styles.bottomPanel}>
          {scanError && (
            <View style={styles.errorCard}>
              <Ionicons name="alert-circle" size={20} color={Colors.danger} />
              <Text style={styles.errorText}>{scanError}</Text>
            </View>
          )}

          {scannedId ? (
            <View style={styles.resultCard}>
              <Text style={styles.resultLabel}>National ID detected</Text>
              <Text style={styles.resultId}>{scannedId}</Text>
              <View style={styles.resultActions}>
                <TouchableOpacity style={styles.secondaryBtn} onPress={handleScanAgain}>
                  <Text style={styles.secondaryBtnText}>Scan Again</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleVerify}>
                  <Text style={styles.primaryBtnText}>Verify ID</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <Text style={styles.waitingText}>Waiting for QR code…</Text>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const FRAME = 260;
const CORNER = 28;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },

  overlay: { flex: 1, justifyContent: 'space-between' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#fff', fontSize: 17, fontWeight: '700' },

  scanAreaWrap: { alignItems: 'center', gap: 16 },
  scanFrame: {
    width: FRAME,
    height: FRAME,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: '#fff',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  hint: { color: 'rgba(255,255,255,0.85)', fontSize: 14, textAlign: 'center', paddingHorizontal: 32 },

  bottomPanel: { paddingHorizontal: 20, paddingBottom: 12, minHeight: 140 },
  waitingText: { color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontSize: 14 },

  resultCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    gap: 8,
  },
  resultLabel: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  resultId: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primary,
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  resultActions: { flexDirection: 'row', gap: 10, marginTop: 8 },

  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: { flex: 1, color: Colors.dangerDark, fontSize: 13 },

  permissionRoot: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  permissionTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, marginTop: 8 },
  permissionText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },

  primaryBtn: {
    flex: 1,
    backgroundColor: Colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: Colors.cardAlt,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryBtnText: { color: Colors.text, fontWeight: '600', fontSize: 15 },
});
