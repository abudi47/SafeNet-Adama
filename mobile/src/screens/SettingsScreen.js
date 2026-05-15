import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Switch,
    Alert,
} from 'react-native';

export default function SettingsScreen({ navigation }) {
    const [settings, setSettings] = useState({
        notifications: true,
        locationTracking: true,
        autoSync: true,
        soundAlerts: true,
    });

    const toggleSetting = (key) => {
        setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleClearCache = () => {
        Alert.alert(
            'Clear Cache',
            'Are you sure you want to clear app cache?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: () => Alert.alert('Success', 'Cache cleared'),
                },
            ]
        );
    };

    const SettingRow = ({ label, value, onToggle, description }) => (
        <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>{label}</Text>
                {description && (
                    <Text style={styles.settingDescription}>{description}</Text>
                )}
            </View>
            <Switch
                value={value}
                onValueChange={onToggle}
                trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                thumbColor={value ? '#1e40af' : '#f3f4f6'}
            />
        </View>
    );

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Notifications</Text>
                <View style={styles.card}>
                    <SettingRow
                        label="Push Notifications"
                        value={settings.notifications}
                        onToggle={() => toggleSetting('notifications')}
                        description="Receive alerts and updates"
                    />
                    <SettingRow
                        label="Sound Alerts"
                        value={settings.soundAlerts}
                        onToggle={() => toggleSetting('soundAlerts')}
                        description="Play sound for new alerts"
                    />
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Location & Tracking</Text>
                <View style={styles.card}>
                    <SettingRow
                        label="Location Tracking"
                        value={settings.locationTracking}
                        onToggle={() => toggleSetting('locationTracking')}
                        description="Track location during patrol"
                    />
                    <SettingRow
                        label="Auto Sync"
                        value={settings.autoSync}
                        onToggle={() => toggleSetting('autoSync')}
                        description="Automatically sync data"
                    />
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Data & Storage</Text>
                <View style={styles.card}>
                    <TouchableOpacity
                        style={styles.actionRow}
                        onPress={handleClearCache}
                    >
                        <Text style={styles.actionLabel}>Clear Cache</Text>
                        <Text style={styles.actionIcon}>→</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>About</Text>
                <View style={styles.card}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Version</Text>
                        <Text style={styles.infoValue}>1.0.0</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Build</Text>
                        <Text style={styles.infoValue}>2026.01</Text>
                    </View>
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
    section: {
        padding: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 12,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    settingInfo: {
        flex: 1,
        marginRight: 16,
    },
    settingLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    settingDescription: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
    },
    actionLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    actionIcon: {
        fontSize: 20,
        color: '#6b7280',
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    infoLabel: {
        fontSize: 14,
        color: '#6b7280',
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111827',
    },
});
