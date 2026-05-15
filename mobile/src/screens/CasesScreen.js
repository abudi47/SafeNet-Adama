import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    RefreshControl,
    ActivityIndicator,
    TextInput,
} from 'react-native';
import { casesAPI } from '../lib/api';

export default function CasesScreen({ navigation }) {
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        fetchCases();
    }, [filter]);

    const fetchCases = async () => {
        try {
            const params = filter !== 'all' ? { status: filter } : {};
            const response = await casesAPI.list(params);
            setCases(response.data.data || []);
        } catch (error) {
            console.error('Failed to fetch cases:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchCases();
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'open':
                return '#2563eb';
            case 'investigating':
                return '#d97706';
            case 'closed':
                return '#16a34a';
            case 'pending':
                return '#6b7280';
            default:
                return '#6b7280';
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high':
                return '#dc2626';
            case 'medium':
                return '#d97706';
            case 'low':
                return '#16a34a';
            default:
                return '#6b7280';
        }
    };

    const renderCase = ({ item }) => (
        <TouchableOpacity
            style={styles.caseCard}
            onPress={() => navigation.navigate('CaseDetail', { caseId: item._id })}
        >
            <View style={styles.caseHeader}>
                <View>
                    <Text style={styles.caseNumber}>{item.caseNumber}</Text>
                    <Text style={styles.crimeType}>{item.crimeType}</Text>
                </View>
                <View style={styles.badges}>
                    <View
                        style={[
                            styles.statusBadge,
                            { backgroundColor: getStatusColor(item.status) },
                        ]}
                    >
                        <Text style={styles.badgeText}>{item.status?.toUpperCase()}</Text>
                    </View>
                    {item.priority && (
                        <View
                            style={[
                                styles.priorityBadge,
                                { backgroundColor: getPriorityColor(item.priority) },
                            ]}
                        >
                            <Text style={styles.badgeText}>
                                {item.priority?.toUpperCase()}
                            </Text>
                        </View>
                    )}
                </View>
            </View>

            <Text style={styles.description} numberOfLines={2}>
                {item.description}
            </Text>

            <View style={styles.caseFooter}>
                <Text style={styles.location}>
                    📍 {item.location?.address || 'Location not specified'}
                </Text>
                <Text style={styles.date}>
                    {new Date(item.createdAt).toLocaleDateString()}
                </Text>
            </View>

            {item.assignedOfficers?.length > 0 && (
                <View style={styles.assignedSection}>
                    <Text style={styles.assignedLabel}>
                        👮 {item.assignedOfficers.length} officer(s) assigned
                    </Text>
                </View>
            )}
        </TouchableOpacity>
    );

    const FilterButton = ({ label, value }) => (
        <TouchableOpacity
            style={[styles.filterButton, filter === value && styles.filterButtonActive]}
            onPress={() => setFilter(value)}
        >
            <Text
                style={[
                    styles.filterButtonText,
                    filter === value && styles.filterButtonTextActive,
                ]}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );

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
                <Text style={styles.headerTitle}>Cases</Text>
            </View>

            <View style={styles.searchContainer}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search cases..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            <View style={styles.filterContainer}>
                <FilterButton label="All" value="all" />
                <FilterButton label="Open" value="open" />
                <FilterButton label="Investigating" value="investigating" />
                <FilterButton label="Closed" value="closed" />
            </View>

            <FlatList
                data={cases.filter((c) =>
                    c.caseNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    c.crimeType?.toLowerCase().includes(searchQuery.toLowerCase())
                )}
                renderItem={renderCase}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No cases found</Text>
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
        backgroundColor: '#1e40af',
        padding: 20,
        paddingTop: 60,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
    },
    searchContainer: {
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    searchInput: {
        backgroundColor: '#f9fafb',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    filterContainer: {
        flexDirection: 'row',
        padding: 16,
        gap: 8,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    filterButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#f3f4f6',
    },
    filterButtonActive: {
        backgroundColor: '#1e40af',
    },
    filterButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#6b7280',
    },
    filterButtonTextActive: {
        color: '#fff',
    },
    list: {
        padding: 16,
    },
    caseCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    caseHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    caseNumber: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111827',
    },
    crimeType: {
        fontSize: 14,
        color: '#6b7280',
        marginTop: 2,
    },
    badges: {
        gap: 4,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    priorityBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        marginTop: 4,
    },
    badgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    description: {
        fontSize: 14,
        color: '#374151',
        marginBottom: 12,
        lineHeight: 20,
    },
    caseFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    location: {
        fontSize: 12,
        color: '#6b7280',
        flex: 1,
    },
    date: {
        fontSize: 12,
        color: '#6b7280',
    },
    assignedSection: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#f3f4f6',
    },
    assignedLabel: {
        fontSize: 12,
        color: '#6b7280',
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
