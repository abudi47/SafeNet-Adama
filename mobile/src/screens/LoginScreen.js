import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator,
    Image,
} from 'react-native';
import { AuthContext } from '../contexts/AuthContext';
import { authAPI } from '../lib/api';
import { initSocket } from '../lib/socket';

export default function LoginScreen() {
    const [badgeNumber, setBadgeNumber] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useContext(AuthContext);

    const handleLogin = async () => {
        if (!badgeNumber || !password) {
            Alert.alert('Error', 'Please enter badge number and password');
            return;
        }

        setLoading(true);
        try {
            const response = await authAPI.login(badgeNumber.toUpperCase(), password);
            const { token, user } = response.data.data;

            await login(token, user);
            await initSocket();

            Alert.alert('Success', `Welcome, ${user.fullName}`);
        } catch (error) {
            Alert.alert(
                'Login Failed',
                error.response?.data?.message || 'Invalid credentials'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>SafeNet Mobile</Text>
                <Text style={styles.subtitle}>Field Officer Portal</Text>
            </View>

            <View style={styles.form}>
                <Text style={styles.label}>Badge Number</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., POL-042"
                    value={badgeNumber}
                    onChangeText={setBadgeNumber}
                    autoCapitalize="characters"
                    autoCorrect={false}
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Enter your password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />

                <TouchableOpacity
                    style={[styles.button, loading && styles.buttonDisabled]}
                    onPress={handleLogin}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>Login</Text>
                    )}
                </TouchableOpacity>
            </View>

            <Text style={styles.footer}>
                Adama City Police Force • UPIIS v1.0
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1e40af',
        justifyContent: 'center',
        padding: 20,
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#93c5fd',
    },
    form: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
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
    button: {
        backgroundColor: '#1e40af',
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    footer: {
        textAlign: 'center',
        color: '#93c5fd',
        marginTop: 24,
        fontSize: 12,
    },
});
