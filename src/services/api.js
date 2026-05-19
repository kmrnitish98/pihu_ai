import axios from 'axios';

// Use environment variable — falls back to localhost for local dev
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api';

// Axios instance with timeout
const apiClient = axios.create({
    baseURL: API_URL,
    timeout: 30000, // 30s — Gemini can be slow on first call
});

export const sendMessage = async (message) => {
    try {
        const response = await apiClient.post('/chat', { message });
        return response.data;
    } catch (error) {
        if (error.code === 'ERR_NETWORK' || error.code === 'ERR_CONNECTION_REFUSED') {
            throw new Error('Cannot connect to server. Please make sure the backend is running.');
        }
        if (error.code === 'ECONNABORTED') {
            throw new Error('Request timed out. The AI is taking too long to respond.');
        }
        if (error.response?.status === 429) {
            const msg = error.response?.data?.error || '';
            if (msg.toLowerCase().includes('quota')) {
                throw new Error('⏳ Gemini API quota exceeded. Please wait a few minutes or create a new API key at aistudio.google.com.');
            }
            throw new Error('Too many requests. Please wait a moment before sending another message.');
        }
        if (error.response?.status === 503) {
            throw new Error('Database is unavailable. Please start MongoDB and restart the server.');
        }
        // Use server-provided message if available
        const serverMsg = error.response?.data?.error;
        throw new Error(serverMsg || error.message || 'Failed to get a response.');
    }
};

export const getHistory = async () => {
    try {
        const response = await apiClient.get('/history');
        return response.data;
    } catch (error) {
        if (error.code === 'ERR_NETWORK' || error.code === 'ERR_CONNECTION_REFUSED') {
            console.warn('Server is not running. Chat history unavailable.');
            return [];
        }
        if (error.response?.status === 503) {
            console.warn('MongoDB is not running. Chat history unavailable.');
            return [];
        }
        console.error('Error fetching history:', error.response?.data || error.message);
        return [];
    }
};

export const uploadFile = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);
        const response = await apiClient.post('/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
};

export const clearMemory = async () => {
    try {
        const response = await apiClient.post('/clear-memory');
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
};

export const getSettings = async () => {
    try {
        const response = await apiClient.get('/settings');
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
};

export const updateSettings = async (settings) => {
    try {
        const response = await apiClient.post('/settings', settings);
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
};
