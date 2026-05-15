import React, { useContext, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
} from 'react-native';
import { AuthContext } from '../contexts/AuthContext';
import { authAPI } from '../lib/api';
import { disconnectSocket } from '../lib/socket';

export default function ProfileScreen({ navigation }) {
    const { user, logout } = useContext(AuthContext);
    const [loading, setLoading] = useState(false);

    const handleLogout = () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                        setLoading(true);
                        try {
                            await authAPI.logout();
                            disconnectSocket();
                            await logout();
                        } catch (error) {
                            console.error('Logout error:', error);
                            await logout();
                        } finally {
                            setLoading(false);
                        }
                    },
                },
            ]
        );
    };

    const getRoleBadgeColor = (role) => {
        switch (role) {
            case 'commander':
                return '#7c3aed';
            case 'admin':
                return '#2563eb';
            case 'investigator':
                return '#0891b2';
            case 'officer':
                return '#d97706';
            case 'cso':
                return '#059669';
            default:
                return '#6b7280';
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <View style={styles.avatarContainer}>
                    <Text style={styles.avatarText}>
                        {user?.fullName?.charAt(0).toUpperCase()}
                    </Text>
                </View>
                <Text style={styles.name}>{user?.fullName}</Text>
                <Text style={styles.badge}>{user?.badgeNumber}</Text>
                <View
                    style={[
                        styles.roleBadge,
                        { backgroundColor: getRoleBadgeColor(user?.role) },
                    ]}
                >
                    <Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Personal Information</Text>

                <View style={styles.infoCard}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Email</Text>
                        <Text style={styles.infoValue}>{user?.email}</Text>
                    </View>

                    {user?.phone && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Phone</Text>
                            <Text style={styles.infoValue}>{user?.phone}</Text>
                        </View>
                    )}

                    {user?.rank && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Rank</Text>
                            <Text style={styles.infoValue}>{user?.rank}</Text>
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Station Assignment</Text>

                <View style={styles.infoCard}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Station</Text>
                        <Text style={styles.infoValue}>
                            {user?.station?.name || 'Not assigned'}
                        </Text>
                    </View>

                    {user?.station?.stationCode && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Code</Text>
                            <Text style={styles.infoValue}>{user?.station?.stationCode}</Text>
                        </View>
                    )}

                    {user?.station?.district && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>District</Text>
                            <Text style={styles.infoValue}>{user?.station?.district}</Text>
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>App Information</Text>

                <View style={styles.infoCard}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Version</Text>
                        <Text style={styles.infoValue}>1.0.0</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Build</Text>
                        <Text style={styles.infoValue}>SafeNet Mobile</Text>
                    </View>
                </View>
            </View>

            <TouchableOpacity
                style={[styles.logoutButton, loading && styles.buttonDisabled]}
                onPress={handleLogout}
                disabled={loading}
            >
                <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>

            <Text style={styles.footer}>
                Adama City Police Force{'\n'}
                Urban Police Integrated Information System
            </Text>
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
        padding: 32,
        paddingTop: 60,
        alignItems: 'center',
    },
    avatarContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#3b82f6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff',
    },
    name: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 4,
    },
    badge: {
        fontSize: 14,
        color: '#93c5fd',
        marginBottom: 12,
    },
    roleBadge: {
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 16,
    },
    roleText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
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
    infoCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    infoLabel: {
        fontSize: 14,
        color: '#6b7280',
        fontWeight: '500',
    },
    infoValue: {
        fontSize: 14,
        color: '#111827',
        fontWeight: '600',
    },
    logoutButton: {
        backgroundColor: '#dc2626',
        margin: 16,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    logoutButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    footer: {
        textAlign: 'center',
        color: '#6b7280',
        fontSize: 12,
        padding: 16,
        lineHeight: 18,
    },
});
