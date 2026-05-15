import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

// For React Native, use your computer's local IP instead of localhost
// Example: 'http://192.168.1.100:5000'
const SOCKET_URL = 'http://localhost:5000';

let socket = null;

export const initSocket = async () => {
    const token = await AsyncStorage.getItem('token');

    socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
        console.log('✅ Socket connected');
    });

    socket.on('disconnect', () => {
        console.log('❌ Socket disconnected');
    });

    socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error.message);
    });

    return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};
