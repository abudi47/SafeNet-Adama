import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { casesAPI } from '../lib/api';

export default function CaseDetailScreen({ route, navigation }) {
    const { caseId } = route.params;
    const [caseData, setCase] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCaseDetail();
    }, []);

    const fetchCaseDetail = async () => {
        try {
            const response = await casesAPI.getById(caseId);
            setCase(response.data.data);
        } catch (error) {
            Alert.alert('Error', 'Failed to load case details');
            navigation.goBack();
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#1e40af" />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.caseNumber}>{caseData.caseNumber}</Text>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Case Information</Text>
                <View style={styles.infoCard}>
                    <InfoRow label="Crime Type" value={caseData.crimeType} />
                    <InfoRow label="Status" value={caseData.status?.toUpperCase()} />
                    <InfoRow
                        label="Priority"
                        value={caseData.priority?.toUpperCase() || 'N/A'}
                    />
                    <InfoRow
                        label="Reported"
                        value={new Date(caseData.createdAt).toLocaleString()}
                    />
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Description</Text>
                <View style={styles.descriptionCard}>
                    <Text style={styles.descriptionText}>{caseData.description}</Text>
                </View>
            </View>

            {caseData.location && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Location</Text>
                    <View style={styles.infoCard}>
                        <Text style={styles.locationText}>
                            📍 {caseData.location.address || 'Address not specified'}
                        </Text>
                        {caseData.location.coordinates && (
                            <Text style={styles.coordinatesText}>
                                Coordinates: {caseData.location.coordinates[1].toFixed(4)},{' '}
                                {caseData.location.coordinates[0].toFixed(4)}
                            </Text>
                        )}
                    </View>
                </View>
            )}

            {caseData.assignedOfficers?.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Assigned Officers</Text>
                    {caseData.assignedOfficers.map((officer, index) => (
                        <View key={index} style={styles.officerCard}>
                            <Text style={styles.officerName}>
                                👮 {officer.fullName || 'Officer'}
                            </Text>
                            <Text style={styles.officerBadge}>
                                {officer.badgeNumber || 'N/A'}
                            </Text>
                        </View>
                    ))}
                </View>
            )}

            {caseData.evidence?.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Evidence</Text>
                    <View style={styles.infoCard}>
                        <Text style={styles.evidenceCount}>
                            📦 {caseData.evidence.length} evidence item(s)
                        </Text>
                    </View>
                </View>
            )}

            {caseData.notes?.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Notes</Text>
                    {caseData.notes.map((note, index) => (
                        <View key={index} style={styles.noteCard}>
                            <Text style={styles.noteText}>{note.text}</Text>
                            <Text style={styles.noteDate}>
                                {new Date(note.createdAt).toLocaleString()}
                            </Text>
                        </View>
                    ))}
                </View>
            )}
        </ScrollView>
    );
}

const InfoRow = ({ label, value }) => (
    <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>{label}:</Text>
        <Text style={styles.infoValue}>{value}</Text>
    </View>
);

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
    backButton: {
        marginBottom: 12,
    },
    backButtonText: {
        color: '#93c5fd',
        fontSize: 16,
    },
    caseNumber: {
        fontSize: 24,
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
        paddingVertical: 8,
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
    descriptionCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    descriptionText: {
        fontSize: 14,
        color: '#374151',
        lineHeight: 20,
    },
    locationText: {
        fontSize: 14,
        color: '#111827',
        marginBottom: 4,
    },
    coordinatesText: {
        fontSize: 12,
        color: '#6b7280',
    },
    officerCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    officerName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111827',
    },
    officerBadge: {
        fontSize: 12,
        color: '#6b7280',
    },
    evidenceCount: {
        fontSize: 14,
        color: '#111827',
    },
    noteCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    noteText: {
        fontSize: 14,
        color: '#374151',
        marginBottom: 8,
        lineHeight: 20,
    },
    noteDate: {
        fontSize: 12,
        color: '#6b7280',
    },
});
