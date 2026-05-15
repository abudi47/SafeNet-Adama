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
import * as Location from 'expo-location';
import { publicAPI } from '../lib/api';

export default function CreateReportScreen({ navigation }) {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        crimeType: '',
        description: '',
        location: '',
        reporterName: '',
        reporterPhone: '',
    });

    const handleGetLocation = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Location permission is required');
                return;
            }

            const location = await Location.getCurrentPositionAsync({});
            const address = await Location.reverseGeocodeAsync({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
            });

            if (address[0]) {
                const locationStr = `${address[0].street || ''}, ${address[0].city || ''}, ${address[0].region || ''}`;
                setFormData({ ...formData, location: locationStr.trim() });
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to get location');
        }
    };

    const handleSubmit = async () => {
        if (!formData.crimeType || !formData.description) {
            Alert.alert('Error', 'Please fill in all required fields');
            return;
        }

        setLoading(true);
        try {
            await publicAPI.submitReport(formData);
            Alert.alert('Success', 'Report submitted successfully', [
                { text: 'OK', onPress: () => navigation.goBack() },
            ]);
        } catch (error) {
            Alert.alert('Error', 'Failed to submit report');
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
                <Text style={styles.headerTitle}>Create Report</Text>
            </View>

            <View style={styles.form}>
                <Text style={styles.label}>
                    Crime Type <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., Theft, Assault, Vandalism"
                    value={formData.crimeType}
                    onChangeText={(text) => setFormData({ ...formData, crimeType: text })}
                />

                <Text style={styles.label}>
                    Description <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Describe what happened..."
                    value={formData.description}
                    onChangeText={(text) =>
                        setFormData({ ...formData, description: text })
                    }
                    multiline
                    numberOfLines={4}
                />

                <Text style={styles.label}>Location</Text>
                <View style={styles.locationRow}>
                    <TextInput
                        style={[styles.input, styles.locationInput]}
                        placeholder="Enter location"
                        value={formData.location}
                        onChangeText={(text) => setFormData({ ...formData, location: text })}
                    />
                    <TouchableOpacity
                        style={styles.locationButton}
                        onPress={handleGetLocation}
                    >
                        <Text style={styles.locationButtonText}>📍</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.label}>Reporter Name</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Your name"
                    value={formData.reporterName}
                    onChangeText={(text) =>
                        setFormData({ ...formData, reporterName: text })
                    }
                />

                <Text style={styles.label}>Reporter Phone</Text>
                <TextInput
                    style={styles.input}
                    placeholder="+251..."
                    value={formData.reporterPhone}
                    onChangeText={(text) =>
                        setFormData({ ...formData, reporterPhone: text })
                    }
                    keyboardType="phone-pad"
                />

                <TouchableOpacity
                    style={[styles.submitButton, loading && styles.buttonDisabled]}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitButtonText}>Submit Report</Text>
                    )}
                </TouchableOpacity>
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
    form: {
        padding: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
        marginTop: 16,
    },
    required: {
        color: '#dc2626',
    },
    input: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    locationRow: {
        flexDirection: 'row',
        gap: 8,
    },
    locationInput: {
        flex: 1,
    },
    locationButton: {
        backgroundColor: '#1e40af',
        borderRadius: 8,
        width: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationButtonText: {
        fontSize: 24,
    },
    submitButton: {
        backgroundColor: '#16a34a',
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        marginTop: 24,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
