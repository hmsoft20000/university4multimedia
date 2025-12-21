import axios from 'axios';
import { getConfig } from './config';
import i18n from './i18n'; // استيراد i18n للوصول للغة الحالية

// إنشاء الـ Instance بقيم افتراضية
export const api = axios.create({
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Client-Application': 'server-to-server',
    },
});

// دالة لضبط الرابط الأساسي بعد تحميل ملف الإعدادات
export const setupAxios = () => {
    const config = getConfig();
    api.defaults.baseURL = config.baseUrl;

    // إذا كان النظام يعتمد على الكوكيز
    if (config.authMethod === 'cookie') {
        // 1. السماح بإرسال الكوكيز مع الطلب
        api.defaults.withCredentials = true;

        // 2. إعدادات Laravel Sanctum CSRF القياسية
        // يقوم أكسيوس تلقائياً بقراءة XSRF-TOKEN من الكوكيز ووضعه في الهيدر X-XSRF-TOKEN
    }

};

// --- Request Interceptor ---
api.interceptors.request.use((reqConfig) => {
    const config = getConfig();

    // فقط في حالة التوكن، نقوم بحقنه يدوياً
    if (config.authMethod === 'token') {
        const token = localStorage.getItem('token');
        if (token) {
            reqConfig.headers.Authorization = `Bearer ${token}`;
        }
    }

    reqConfig.headers['Accept-Language'] = i18n.language;
    return reqConfig;
});

// --- Response Interceptor ---
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // معالجة انتهاء الجلسة (401 Unauthenticated)
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            // توجيه المستخدم لصفحة الدخول (إلا إذا كان أصلاً فيها)
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);