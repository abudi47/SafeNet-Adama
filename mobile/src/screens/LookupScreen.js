import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { personsAPI, criminalRecordsAPI } from '../lib/api';

export default function LookupScreen() {
    const [nationalId, setNationalId] = useState('');
    const [loading, setLoading] = useState(false);
    const [personData, setPersonData] = useState(null);
    const [criminalData, setCriminalData] = useState(null);

    const handleLookup = async () => {
        if (!nationalId) {
            Alert.alert('Error', 'Please enter a National ID');
            return;
        }

        setLoading(true);
        setPersonData(null);
        setCriminalData(null);

        try {
            // Try person lookup
            try {
                const personResponse = await personsAPI.lookup(nationalId);
                setPersonData(personResponse.data.data);
            } catch (error) {
                if (error.response?.status !== 404) {
                    console.error('Person lookup error:', error);
                }
            }

            // Try criminal record lookup
            try {
                const criminalResponse = await criminalRecordsAPI.lookup(nationalId);
                setCriminalData(criminalResponse.data.data);
            } catch (error) {
                if (error.response?.status !== 404) {
                    console.error('Criminal lookup error:', error);
                }
            }

            if (!personData && !criminalData) {
                Alert.alert('Not Found', 'No records found for this National ID');
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to perform lookup');
        } finally {
            setLoading(false);
        }
    };

    const clearSearch = () => {
        setNationalId('');
        setPersonData(null);
        setCriminalData(null);
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>ID Lookup</Text>
                <Text style={styles.headerSubtitle}>Verify National ID</Text>
            </View>

            <View style={styles.searchCard}>
                <Text style={styles.label}>National ID</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., ETH-12345"
                    value={nationalId}
                    onChangeText={setNationalId}
                    autoCapitalize="characters"
                />

                <View style={styles.buttonRow}>
                    <TouchableOpacity
                        style={[styles.button, styles.searchButton, loading && styles.buttonDisabled]}
                        onPress={handleLookup}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Search</Text>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, styles.clearButton]}
                        onPress={clearSearch}
                    >
                        <Text style={styles.clearButtonText}>Clear</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {personData && (
                <View style={styles.resultCard}>
                    <Text style={styles.resultTitle}>👤 Person Record</Text>

                    <View style={styles.resultRow}>
                        <Text style={styles.resultLabel}>Full Name:</Text>
                        <Text style={styles.resultValue}>{personData.fullName}</Text>
                    </View>

                    <View style={styles.resultRow}>
                        <Text style={styles.resultLabel}>Type:</Text>
                        <Text style={[styles.badge, styles.personBadge]}>
                            {personData.type?.toUpperCase()}
                        </Text>
                    </View>

                    {personData.phone && (
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Phone:</Text>
                            <Text style={styles.resultValue}>{personData.phone}</Text>
                        </View>
                    )}

                    {personData.address && (
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Address:</Text>
                            <Text style={styles.resultValue}>{personData.address}</Text>
                        </View>
                    )}

                    {personData.caseIds?.length > 0 && (
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Linked Cases:</Text>
                            <Text style={styles.resultValue}>{personData.caseIds.length}</Text>
                        </View>
                    )}
                </View>
            )}

            {criminalData && (
                <View style={[styles.resultCard, styles.criminalCard]}>
                    <Text style={styles.resultTitle}>⚠️ Criminal Record</Text>

                    <View style={styles.resultRow}>
                        <Text style={styles.resultLabel}>Full Name:</Text>
                        <Text style={styles.resultValue}>{criminalData.fullName}</Text>
                    </View>

                    <View style={styles.resultRow}>
                        <Text style={styles.resultLabel}>Status:</Text>
                        <Text
                            style={[
                                styles.badge,
                                criminalData.wantedStatus === 'wanted'
                                    ? styles.wantedBadge
                                    : styles.clearBadge,
                            ]}
                        >
                            {criminalData.wantedStatus?.toUpperCase()}
                        </Text>
                    </View>

                    {criminalData.aliases?.length > 0 && (
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Aliases:</Text>
                            <Text style={styles.resultValue}>
                                {criminalData.aliases.join(', ')}
                            </Text>
                        </View>
                    )}

                    {criminalData.criminalHistory?.length > 0 && (
                        <View style={styles.historySection}>
                            <Text style={styles.historyTitle}>Criminal History:</Text>
                            {criminalData.criminalHistory.map((record, index) => (
                                <View key={index} style={styles.historyItem}>
                                    <Text style={styles.historyDate}>
                                        {new Date(record.date).toLocaleDateString()}
                                    </Text>
                                    <Text style={styles.historyOffense}>{record.offense}</Text>
                                    {record.sentence && (
                                        <Text style={styles.historySentence}>
                                            Sentence: {record.sentence}
                                        </Text>
                                    )}
                                </View>
                            ))}
                        </View>
                    )}

                    {criminalData.wantedStatus === 'wanted' && (
                        <View style={styles.warningBox}>
                            <Text style={styles.warningText}>
                                ⚠️ CAUTION: This individual is wanted. Exercise appropriate
                                safety protocols.
                            </Text>
                        </View>
                    )}
                </View>
            )}

            {!loading && !personData && !criminalData && nationalId && (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No records found</Text>
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f9fafb',
    },
    header: {
        padding: 20,
        paddingTop: 60,
        backgroundColor: '#1e40af',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#93c5fd',
        marginTop: 4,
    },
    searchCard: {
        backgroundColor: '#fff',
        margin: 16,
        padding: 16,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        marginBottom: 16,
        backgroundColor: '#f9fafb',
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 12,
    },
    button: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    searchButton: {
        backgroundColor: '#1e40af',
    },
    clearButton: {
        backgroundColor: '#f3f4f6',
        borderWidth: 1,
        borderColor: '#d1d5db',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '600',
    },
    clearButtonText: {
        color: '#374151',
        fontWeight: '600',
    },
    resultCard: {
        backgroundColor: '#fff',
        margin: 16,
        marginTop: 0,
        padding: 16,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    criminalCard: {
        borderLeftWidth: 4,
        borderLeftColor: '#dc2626',
    },
    resultTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 16,
    },
    resultRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    resultLabel: {
        fontSize: 14,
        color: '#6b7280',
        fontWeight: '500',
    },
    resultValue: {
        fontSize: 14,
        color: '#111827',
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
    },
    badge: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 'bold',
        color: '#fff',
    },
    personBadge: {
        backgroundColor: '#2563eb',
    },
    wantedBadge: {
        backgroundColor: '#dc2626',
    },
    clearBadge: {
        backgroundColor: '#16a34a',
    },
    historySection: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
    },
    historyTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 12,
    },
    historyItem: {
        backgroundColor: '#f9fafb',
        padding: 12,
        borderRadius: 8,
        marginBottom: 8,
    },
    historyDate: {
        fontSize: 12,
        color: '#6b7280',
        marginBottom: 4,
    },
    historyOffense: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111827',
    },
    historySentence: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 4,
    },
    warningBox: {
        backgroundColor: '#fee2e2',
        padding: 12,
        borderRadius: 8,
        marginTop: 16,
    },
    warningText: {
        color: '#dc2626',
        fontSize: 13,
        fontWeight: '600',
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
