import axios from 'axios';

// نستخدم المتغير البيئي للرابط الأساسي
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost/supportApp/public/api';

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

// Interceptor لإضافة التوكن تلقائياً مع كل طلب
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token'); // سنغير هذا لاحقاً لنستخدم Zustand
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        // معالجة الأخطاء العامة (مثلاً انتهاء الجلسة)
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);