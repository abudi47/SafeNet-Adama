import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    RefreshControl,
} from 'react-native';

export default function NotificationsScreen({ navigation }) {
    const [notifications, setNotifications] = useState([
        {
            id: '1',
            type: 'alert',
            title: 'New Alert Assigned',
            message: 'High priority alert in Kebele 03',
            time: new Date(),
            read: false,
        },
        {
            id: '2',
            type: 'case',
            title: 'Case Updated',
            message: 'FIR-2026-0042 status changed to investigating',
            time: new Date(Date.now() - 3600000),
            read: false,
        },
        {
            id: '3',
            type: 'patrol',
            title: 'Patrol Reminder',
            message: 'Your patrol shift starts in 30 minutes',
            time: new Date(Date.now() - 7200000),
            read: true,
        },
    ]);
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = () => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1000);
    };

    const markAsRead = (id) => {
        setNotifications((prev) =>
            prev.map((notif) =>
                notif.id === id ? { ...notif, read: true } : notif
            )
        );
    };

    const getIcon = (type) => {
        switch (type) {
            case 'alert':
                return '🚨';
            case 'case':
                return '📋';
            case 'patrol':
                return '🚓';
            default:
                return '📢';
        }
    };

    const renderNotification = ({ item }) => (
        <TouchableOpacity
            style={[styles.notificationCard, !item.read && styles.unreadCard]}
            onPress={() => markAsRead(item.id)}
        >
            <Text style={styles.icon}>{getIcon(item.type)}</Text>
            <View style={styles.content}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.time}>
                    {item.time.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                    })}
                </Text>
            </View>
            {!item.read && <View style={styles.unreadDot} />}
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Notifications</Text>
            </View>

            <FlatList
                data={notifications}
                renderItem={renderNotification}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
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
    list: {
        padding: 16,
    },
    notificationCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    unreadCard: {
        borderLeftWidth: 4,
        borderLeftColor: '#1e40af',
    },
    icon: {
        fontSize: 32,
        marginRight: 12,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 4,
    },
    message: {
        fontSize: 14,
        color: '#6b7280',
        marginBottom: 4,
    },
    time: {
        fontSize: 12,
        color: '#9ca3af',
    },
    unreadDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#1e40af',
    },
});
