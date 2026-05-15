import React, { useState, useEffect, useContext } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    RefreshControl,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { alertsAPI } from '../lib/api';
import { getSocket } from '../lib/socket';
import { AuthContext } from '../contexts/AuthContext';

export default function AlertsScreen() {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const { user } = useContext(AuthContext);

    useEffect(() => {
        fetchAlerts();
        setupSocketListeners();
    }, []);

    const setupSocketListeners = () => {
        const socket = getSocket();
        if (socket) {
            socket.on('alert_broadcast', (alert) => {
                setAlerts((prev) => [alert, ...prev]);
                Alert.alert(
                    `🚨 ${alert.priority.toUpperCase()} ALERT`,
                    alert.title,
                    [{ text: 'View', onPress: () => { } }]
                );
            });
        }
    };

    const fetchAlerts = async () => {
        try {
            const response = await alertsAPI.list({ status: 'active' });
            setAlerts(response.data.data || []);
        } catch (error) {
            console.error('Failed to fetch alerts:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleAcknowledge = async (alertId) => {
        try {
            await alertsAPI.acknowledge(alertId);
            setAlerts((prev) =>
                prev.map((alert) =>
                    alert._id === alertId
                        ? {
                            ...alert,
                            acknowledgedBy: [
                                ...(alert.acknowledgedBy || []),
                                { officerId: user._id, acknowledgedAt: new Date() },
                            ],
                        }
                        : alert
                )
            );
            Alert.alert('Success', 'Alert acknowledged');
        } catch (error) {
            Alert.alert('Error', 'Failed to acknowledge alert');
        }
    };

    const isAcknowledged = (alert) => {
        return alert.acknowledgedBy?.some((ack) => ack.officerId === user._id);
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high':
                return '#dc2626';
            case 'medium':
                return '#d97706';
            case 'low':
                return '#059669';
            default:
                return '#6b7280';
        }
    };

    const getTypeIcon = (type) => {
        switch (type) {
            case 'crime':
                return '🚨';
            case 'missing':
                return '🔍';
            case 'wanted':
                return '⚠️';
            case 'emergency':
                return '🆘';
            default:
                return '📢';
        }
    };

    const renderAlert = ({ item }) => {
        const acknowledged = isAcknowledged(item);

        return (
            <View style={[styles.alertCard, acknowledged && styles.acknowledgedCard]}>
                <View style={styles.alertHeader}>
                    <Text style={styles.alertIcon}>{getTypeIcon(item.type)}</Text>
                    <View style={styles.alertHeaderText}>
                        <Text style={styles.alertTitle}>{item.title}</Text>
                        <Text style={styles.alertTime}>
                            {new Date(item.createdAt).toLocaleString()}
                        </Text>
                    </View>
                    <View
                        style={[
                            styles.priorityBadge,
                            { backgroundColor: getPriorityColor(item.priority) },
                        ]}
                    >
                        <Text style={styles.priorityText}>{item.priority.toUpperCase()}</Text>
                    </View>
                </View>

                <Text style={styles.alertMessage}>{item.message}</Text>

                {item.location?.coordinates && (
                    <Text style={styles.alertLocation}>
                        📍 Location: {item.location.coordinates[1].toFixed(4)}, {item.location.coordinates[0].toFixed(4)}
                    </Text>
                )}

                {!acknowledged ? (
                    <TouchableOpacity
                        style={styles.acknowledgeButton}
                        onPress={() => handleAcknowledge(item._id)}
                    >
                        <Text style={styles.acknowledgeButtonText}>ACKNOWLEDGE</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.acknowledgedBadge}>
                        <Text style={styles.acknowledgedText}>✓ Acknowledged</Text>
                    </View>
                )}
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#1e40af" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Active Alerts</Text>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>{alerts.length}</Text>
                </View>
            </View>

            <FlatList
                data={alerts}
                renderItem={renderAlert}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={fetchAlerts} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No active alerts</Text>
                    </View>
                }
            />
        </View>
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
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 60,
        backgroundColor: '#1e40af',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
    },
    badge: {
        backgroundColor: '#dc2626',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    badgeText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    list: {
        padding: 16,
    },
    alertCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#dc2626',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    acknowledgedCard: {
        opacity: 0.7,
        borderLeftColor: '#6b7280',
    },
    alertHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    alertIcon: {
        fontSize: 24,
        marginRight: 12,
    },
    alertHeaderText: {
        flex: 1,
    },
    alertTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111827',
    },
    alertTime: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
    priorityBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    priorityText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    alertMessage: {
        fontSize: 14,
        color: '#374151',
        marginBottom: 12,
        lineHeight: 20,
    },
    alertLocation: {
        fontSize: 12,
        color: '#6b7280',
        marginBottom: 12,
    },
    acknowledgeButton: {
        backgroundColor: '#1e40af',
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
    },
    acknowledgeButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    acknowledgedBadge: {
        backgroundColor: '#dcfce7',
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
    },
    acknowledgedText: {
        color: '#16a34a',
        fontWeight: 'bold',
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: '#6b7280',
    },
});
