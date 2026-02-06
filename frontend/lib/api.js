import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            if (typeof window !== 'undefined') {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/';
            }
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getMe: () => api.get('/auth/me'),
};

// Notes API
export const notesAPI = {
    getAll: (params = {}) => api.get('/notes', { params }),
    getOne: (id) => api.get(`/notes/${id}`),
    create: (data) => api.post('/notes', data),
    update: (id, data) => api.put(`/notes/${id}`, data),
    delete: (id) => api.delete(`/notes/${id}`),
    export: () => api.get('/notes/export/json'),
};

// Bookmarks API
export const bookmarksAPI = {
    getAll: (params = {}) => api.get('/bookmarks', { params }),
    getOne: (id) => api.get(`/bookmarks/${id}`),
    create: (data) => api.post('/bookmarks', data),
    update: (id, data) => api.put(`/bookmarks/${id}`, data),
    delete: (id) => api.delete(`/bookmarks/${id}`),
    export: () => api.get('/bookmarks/export/json'),
};

export default api;
