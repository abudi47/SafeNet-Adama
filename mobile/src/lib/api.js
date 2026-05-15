import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// For React Native, use your computer's local IP instead of localhost
// Example: 'http://192.168.1.100:5000/api'
const API_URL = 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000,
});

api.interceptors.request.use(async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            await AsyncStorage.removeItem('token');
            await AsyncStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

export const authAPI = {
    login: (badgeNumber, password) => api.post('/auth/login', { badgeNumber, password }),
    getMe: () => api.get('/auth/me'),
    logout: () => api.post('/auth/logout'),
};

export const patrolsAPI = {
    getActive: () => api.get('/patrols/active'),
    start: (data) => api.post('/patrols/start', data),
    updateLocation: (id, lat, lng) => api.put(`/patrols/${id}/location`, { lat, lng }),
    end: (id) => api.put(`/patrols/${id}/end`),
};

export const alertsAPI = {
    list: (params) => api.get('/alerts', { params }),
    getActive: () => api.get('/alerts/active'),
    acknowledge: (id) => api.put(`/alerts/${id}/acknowledge`),
};

export const personsAPI = {
    lookup: (nationalId) => api.get(`/persons/lookup/${nationalId}`),
};

export const criminalRecordsAPI = {
    lookup: (nationalId) => api.get(`/criminal-records/lookup/${nationalId}`),
};

export const casesAPI = {
    list: (params) => api.get('/cases', { params }),
    getById: (id) => api.get(`/cases/${id}`),
    create: (data) => api.post('/cases', data),
    update: (id, data) => api.put(`/cases/${id}`, data),
};

export const evidenceAPI = {
    list: (params) => api.get('/evidence', { params }),
    getById: (id) => api.get(`/evidence/${id}`),
    scanQR: (qrCode) => api.get(`/evidence/scan/${qrCode}`),
};

export const publicAPI = {
    submitReport: (data) => axios.post(`${API_URL}/public/report`, data),
    trackCase: (caseNumber) => axios.get(`${API_URL}/public/track/${caseNumber}`),
};

export default api;
