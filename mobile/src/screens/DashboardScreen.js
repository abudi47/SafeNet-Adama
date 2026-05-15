import React, { useState, useEffect, useContext } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';
import { AuthContext } from '../contexts/AuthContext';
import { patrolsAPI, alertsAPI, casesAPI } from '../lib/api';

export default function DashboardScreen({ navigation }) {
    const { user } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [stats, setStats] = useState({
        activePatrols: 0,
        activeAlerts: 0,
        myCases: 0,
        todayPatrolTime: 0,
    });

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [patrols, alerts] = await Promise.all([
                patrolsAPI.getActive(),
                alertsAPI.getActive(),
            ]);

            setStats({
                activePatrols: patrols.data.data?.length || 0,
                activeAlerts: alerts.data.data?.length || 0,
                myCases: 0,
                todayPatrolTime: 0,
            });
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchDashboardData();
    };

    const QuickActionCard = ({ icon, title, onPress, color }) => (
        <TouchableOpacity
            style={[styles.quickAction, { backgroundColor: color }]}
            onPress={onPress}
        >
            <Text style={styles.quickActionIcon}>{icon}</Text>
            <Text style={styles.quickActionTitle}>{title}</Text>
        </TouchableOpacity>
    );

    const StatCard = ({ label, value, icon, color }) => (
        <View style={[styles.statCard, { borderLeftColor: color }]}>
            <Text style={styles.statIcon}>{icon}</Text>
            <View style={styles.statContent}>
                <Text style={styles.statValue}>{value}</Text>
                <Text style={styles.statLabel}>{label}</Text>
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#1e40af" />
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
        >
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Welcome back,</Text>
                    <Text style={styles.name}>{user?.fullName}</Text>
                    <Text style={styles.badge}>{user?.badgeNumber}</Text>
                </View>
                <View style={styles.avatarContainer}>
                    <Text style={styles.avatarText}>
                        {user?.fullName?.charAt(0).toUpperCase()}
                    </Text>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Quick Actions</Text>
                <View style={styles.quickActionsGrid}>
                    <QuickActionCard
                        icon="🚓"
                        title="Start Patrol"
                        color="#16a34a"
                        onPress={() => navigation.navigate('Patrol')}
                    />
                    <QuickActionCard
                        icon="🔍"
                        title="ID Lookup"
                        color="#2563eb"
                        onPress={() => navigation.navigate('Lookup')}
                    />
                    <QuickActionCard
                        icon="📝"
                        title="Report"
                        color="#d97706"
                        onPress={() => navigation.navigate('CreateReport')}
                    />
                    <QuickActionCard
                        icon="📸"
                        title="Evidence"
                        color="#7c3aed"
                        onPress={() => navigation.navigate('Evidence')}
                    />
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Today's Overview</Text>
                <StatCard
                    icon="🚨"
                    label="Active Alerts"
                    value={stats.activeAlerts}
                    color="#dc2626"
                />
                <StatCard
                    icon="🚓"
                    label="Active Patrols"
                    value={stats.activePatrols}
                    color="#16a34a"
                />
                <StatCard
                    icon="📋"
                    label="My Cases"
                    value={stats.myCases}
                    color="#2563eb"
                />
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Activity</Text>
                <View style={styles.activityCard}>
                    <Text style={styles.activityIcon}>🕐</Text>
                    <View style={styles.activityContent}>
                        <Text style={styles.activityTitle}>No recent activity</Text>
                        <Text style={styles.activityTime}>Start your patrol to begin</Text>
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f9fafb',
    },
    header: {
        backgroundColor: '#1e40af',
        padding: 20,
        paddingTop: 60,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    greeting: {
        fontSize: 14,
        color: '#93c5fd',
    },
    name: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 4,
    },
    badge: {
        fontSize: 12,
        color: '#93c5fd',
        marginTop: 2,
    },
    avatarContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#3b82f6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    section: {
        padding: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 12,
    },
    quickActionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    quickAction: {
        width: '48%',
        aspectRatio: 1.5,
        borderRadius: 12,
        padding: 16,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    quickActionIcon: {
        fontSize: 32,
        marginBottom: 8,
    },
    quickActionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
        textAlign: 'center',
    },
    statCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        borderLeftWidth: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    statIcon: {
        fontSize: 32,
        marginRight: 16,
    },
    statContent: {
        flex: 1,
    },
    statValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#111827',
    },
    statLabel: {
        fontSize: 14,
        color: '#6b7280',
        marginTop: 2,
    },
    activityCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    activityIcon: {
        fontSize: 24,
        marginRight: 12,
    },
    activityContent: {
        flex: 1,
    },
    activityTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111827',
    },
    activityTime: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
});
