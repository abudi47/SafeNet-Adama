import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { patrolsAPI } from '../lib/api';
import { getSocket } from '../lib/socket';

export default function PatrolScreen() {
    const [onDuty, setOnDuty] = useState(false);
    const [loading, setLoading] = useState(false);
    const [patrolId, setPatrolId] = useState(null);
    const [location, setLocation] = useState(null);
    const [route, setRoute] = useState([]);
    const [duration, setDuration] = useState(0);
    const locationSubscription = useRef(null);
    const durationInterval = useRef(null);

    useEffect(() => {
        requestLocationPermission();
        return () => {
            if (locationSubscription.current) {
                locationSubscription.current.remove();
            }
            if (durationInterval.current) {
                clearInterval(durationInterval.current);
            }
        };
    }, []);

    const requestLocationPermission = async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Location permission is required for patrol tracking');
            return;
        }
        getCurrentLocation();
    };

    const getCurrentLocation = async () => {
        try {
            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });
            setLocation({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
            });
        } catch (error) {
            console.error('Location error:', error);
        }
    };

    const startPatrol = async () => {
        if (!location) {
            Alert.alert('Error', 'Unable to get your location');
            return;
        }

        setLoading(true);
        try {
            const response = await patrolsAPI.start({
                location: { lat: location.latitude, lng: location.longitude },
            });

            const patrol = response.data.data;
            setPatrolId(patrol._id);
            setOnDuty(true);
            setRoute([location]);

            // Start location tracking
            locationSubscription.current = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.High,
                    timeInterval: 30000, // 30 seconds
                    distanceInterval: 50, // 50 meters
                },
                (loc) => {
                    const newLocation = {
                        latitude: loc.coords.latitude,
                        longitude: loc.coords.longitude,
                    };
                    setLocation(newLocation);
                    setRoute((prev) => [...prev, newLocation]);

                    // Send location update to server
                    patrolsAPI.updateLocation(
                        patrol._id,
                        loc.coords.latitude,
                        loc.coords.longitude
                    ).catch(console.error);
                }
            );

            // Start duration counter
            durationInterval.current = setInterval(() => {
                setDuration((prev) => prev + 1);
            }, 60000); // Update every minute

            Alert.alert('Patrol Started', 'Your location is being tracked');
        } catch (error) {
            Alert.alert('Error', error.response?.data?.message || 'Failed to start patrol');
        } finally {
            setLoading(false);
        }
    };

    const endPatrol = async () => {
        Alert.alert(
            'End Patrol',
            'Are you sure you want to end your patrol?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'End Patrol',
                    style: 'destructive',
                    onPress: async () => {
                        setLoading(true);
                        try {
                            await patrolsAPI.end(patrolId);

                            if (locationSubscription.current) {
                                locationSubscription.current.remove();
                            }
                            if (durationInterval.current) {
                                clearInterval(durationInterval.current);
                            }

                            setOnDuty(false);
                            setPatrolId(null);
                            setRoute([]);
                            setDuration(0);

                            Alert.alert('Patrol Ended', 'Your patrol has been logged');
                        } catch (error) {
                            Alert.alert('Error', 'Failed to end patrol');
                        } finally {
                            setLoading(false);
                        }
                    },
                },
            ]
        );
    };

    const formatDuration = (minutes) => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
    };

    if (!location) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#1e40af" />
                <Text style={styles.loadingText}>Getting your location...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <MapView
                style={styles.map}
                initialRegion={{
                    latitude: location.latitude,
                    longitude: location.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                }}
                showsUserLocation
                followsUserLocation
            >
                {route.length > 1 && (
                    <Polyline
                        coordinates={route}
                        strokeColor="#1e40af"
                        strokeWidth={4}
                    />
                )}
            </MapView>

            <View style={styles.overlay}>
                <View style={styles.statusCard}>
                    <View style={[styles.statusBadge, onDuty ? styles.onDuty : styles.offDuty]}>
                        <Text style={styles.statusText}>
                            {onDuty ? '🟢 ON DUTY' : '⚫ OFF DUTY'}
                        </Text>
                    </View>

                    {onDuty && (
                        <View style={styles.stats}>
                            <Text style={styles.statLabel}>Duration</Text>
                            <Text style={styles.statValue}>{formatDuration(duration)}</Text>
                            <Text style={styles.statLabel}>Route Points</Text>
                            <Text style={styles.statValue}>{route.length}</Text>
                        </View>
                    )}
                </View>

                <TouchableOpacity
                    style={[
                        styles.dutyButton,
                        onDuty ? styles.endButton : styles.startButton,
                        loading && styles.buttonDisabled,
                    ]}
                    onPress={onDuty ? endPatrol : startPatrol}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.dutyButtonText}>
                            {onDuty ? 'END PATROL' : 'START PATROL'}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f9fafb',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#6b7280',
    },
    map: {
        flex: 1,
    },
    overlay: {
        position: 'absolute',
        top: 60,
        left: 20,
        right: 20,
        bottom: 40,
        justifyContent: 'space-between',
    },
    statusCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    statusBadge: {
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    onDuty: {
        backgroundColor: '#dcfce7',
    },
    offDuty: {
        backgroundColor: '#f3f4f6',
    },
    statusText: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    stats: {
        marginTop: 16,
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    statLabel: {
        fontSize: 12,
        color: '#6b7280',
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1e40af',
    },
    dutyButton: {
        padding: 20,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 8,
    },
    startButton: {
        backgroundColor: '#16a34a',
    },
    endButton: {
        backgroundColor: '#dc2626',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    dutyButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
