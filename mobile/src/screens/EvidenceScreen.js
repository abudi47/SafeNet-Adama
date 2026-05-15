import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
    TextInput,
} from 'react-native';
import { evidenceAPI } from '../lib/api';

export default function EvidenceScreen({ navigation }) {
    const [qrCode, setQrCode] = useState('');
    const [loading, setLoading] = useState(false);

    const handleScanQR = async () => {
        if (!qrCode) {
            Alert.alert('Error', 'Please enter QR code');
            return;
        }

        setLoading(true);
        try {
            const response = await evidenceAPI.scanQR(qrCode);
            const evidence = response.data.data;

            Alert.alert(
                'Evidence Found',
                `Type: ${evidence.type}\nCase: ${evidence.caseId?.caseNumber || 'N/A'}\nStatus: ${evidence.status}`,
                [{ text: 'OK' }]
            );
        } catch (error) {
            Alert.alert('Error', 'Evidence not found or invalid QR code');
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Evidence Scanner</Text>
            </View>

            <View style={styles.content}>
                <View style={styles.scanCard}>
                    <Text style={styles.scanIcon}>📦</Text>
                    <Text style={styles.scanTitle}>Scan Evidence QR Code</Text>
                    <Text style={styles.scanDescription}>
                        Enter the QR code from evidence tag to verify chain of custody
                    </Text>

                    <TextInput
                        style={styles.input}
                        placeholder="Enter QR Code"
                        value={qrCode}
                        onChangeText={setQrCode}
                        autoCapitalize="characters"
                    />

                    <TouchableOpacity
                        style={[styles.scanButton, loading && styles.buttonDisabled]}
                        onPress={handleScanQR}
                        disabled={loading}
                    >
                        <Text style={styles.scanButtonText}>
                            {loading ? 'Scanning...' : 'Verify Evidence'}
                        </Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.infoCard}>
                    <Text style={styles.infoTitle}>📋 Evidence Guidelines</Text>
                    <Text style={styles.infoText}>
                        • Always wear gloves when handling evidence{'\n'}
                        • Document chain of custody{'\n'}
                        • Store in proper containers{'\n'}
                        • Label with case number and date{'\n'}
                        • Report any tampering immediately
                    </Text>
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f9fafb',
    },
    header: {
        backgroundColor: '#1e40af',
        padding: 20,
        paddingTop: 60,
    },
    backButton: {
        marginBottom: 12,
    },
    backButtonText: {
        color: '#93c5fd',
        fontSize: 16,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
    },
    content: {
        padding: 16,
    },
    scanCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    scanIcon: {
        fontSize: 64,
        marginBottom: 16,
    },
    scanTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 8,
    },
    scanDescription: {
        fontSize: 14,
        color: '#6b7280',
        textAlign: 'center',
        marginBottom: 24,
    },
    input: {
        width: '100%',
        backgroundColor: '#f9fafb',
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        marginBottom: 16,
    },
    scanButton: {
        backgroundColor: '#7c3aed',
        borderRadius: 8,
        padding: 16,
        width: '100%',
        alignItems: 'center',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    scanButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    infoCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 20,
        marginTop: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    infoTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 12,
    },
    infoText: {
        fontSize: 14,
        color: '#374151',
        lineHeight: 22,
    },
});
