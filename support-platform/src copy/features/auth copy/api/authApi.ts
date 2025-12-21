import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import type { AuthResponse, LoginCredentials, Verify2FACredentials } from '../types';
import type { ForgotPasswordRequest, VerifyOtpRequest, ResetPasswordRequest } from '../types';
import { useAuthStore } from '@/stores/authStore';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { getConfig } from '@/lib/config';


// دالة مساعدة لطلب CSRF (للكوكيز فقط)
const initializeCsrf = async () => {
    const config = getConfig();
    if (config.authMethod === 'cookie') {
        // هذا الرابط ثابت في لارفيل لتهيئة الكوكيز
        // نستخدم axios.get مباشرة لتجنب التداخلات
        await api.get('/sanctum/csrf-cookie');
    }
};

// 1. دالة تسجيل الدخول الأولية
export const loginWithEmailOrPhone = async (credentials: LoginCredentials): Promise<AuthResponse> => {

    // 1. طلب CSRF إذا كنا نستخدم الكوكيز
    await initializeCsrf();

    const response = await api.post<AuthResponse>('/auth/login', credentials);
    return response.data;
};

// 2. دالة التحقق من كود 2FA
export const verify2FACode = async (credentials: Verify2FACredentials): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login/2fa/verify', credentials);
    return response.data;
};

export const logout = async (): Promise<void> => {
    // نرسل الطلب للباك اند لإلغاء التوكن الحالي
    await api.post('/auth/logout');
};


export interface CompanyRegisterInputs {
    company_name: string;
    website?: string;
    company_phone: string;
    address?: string;
    // بيانات المدير
    contact_first_name: string;
    contact_last_name: string;
    contact_email: string;
    contact_mobile: string;
    password: string;
    password_confirmation: string;
    note?: string;
}
export interface CompanyRegisterResponse {
    message: string;
    data?: {
        code: string;
    };
}


export const registerCompany = async (data: CompanyRegisterInputs): Promise<CompanyRegisterResponse> => {

    // تحويل البيانات من الشكل المسطح (Flat) في الفورم إلى الشكل المتداخل (Nested) المطلوب للـ API
    const payload = {
        name: data.company_name,      // API expects "name"
        phone: data.company_phone,    // أضفنا هذا إذا كان الـ API يدعمه في المستوى الأول
        website: data.website,
        address: data.address,
        note: data.note,

        // الكائن المتداخل admin
        admin: {
            first_name: data.contact_first_name,
            last_name: data.contact_last_name, // انتبه: الـ API JSON الخاص بك كان مكتوباً "lastt_name" (خطأ مطبعي؟) سأستخدم الصحيح "last_name" أو عدلها حسب الباك اند
            email: data.contact_email,
            mobile: data.contact_mobile,
            password: data.password,
            password_confirmation: data.password_confirmation
        }
    };

    // إرسال الطلب
    // ملاحظة: تأكد من المسار الصحيح، هل هو /register أم /rejecter كما كتبت؟
    // سأستخدم /auth/register كاسم منطقي، عدله إذا كان مختلفاً
    const response = await api.post('/auth/register', payload);
    return response.data;
};


export const useSubmitCompanyRequest = () => {
    return useMutation({
        mutationFn: registerCompany,
    });
};

// const submitCompanyRequestFn = async (data: CompanyRegisterInputs): Promise<any> => {
//     await new Promise((resolve) => setTimeout(resolve, 2000));
//     console.log("Company Request Submitted:", data);
//     return { success: true, message: "Request submitted successfully" };
// };

// export const useSubmitCompanyRequest = () => {
//     return useMutation({
//         mutationFn: submitCompanyRequestFn,
//     });
// };


// --- Custom Hook الموحد لإدارة العملية ---
export const useAuthLogin = () => {
    const setAuth = useAuthStore((state) => state.setAuth);
    const navigate = useNavigate();

    // حالة محلية للتحكم في ظهور نافذة الكود
    const [step, setStep] = useState<'credentials' | 'verification'>('credentials');
    const [tempUserId, setTempUserId] = useState<number | null>(null);
    const [twoFaType, setTwoFaType] = useState<'totp' | 'email' | null>(null);

    // Mutation 1: Login
    const loginMutation = useMutation({
        mutationFn: loginWithEmailOrPhone,
        onSuccess: (response) => {
            const { data } = response;

            // السيناريو 1: مطلوب 2FA
            if (data.requires_2fa && data.user_id) {
                setTempUserId(data.user_id);
                setTwoFaType(data.type || 'email');
                setStep('verification'); // ننتقل للخطوة التالية
            }
            // السيناريو 2: دخول ناجح مباشرة
            else if (data.user && data.token) {
                setAuth(data.user, data.token.access_token);
                navigate('/');
            }
        },
    });

    // Mutation 2: Verify 2FA
    const verifyMutation = useMutation({
        mutationFn: verify2FACode,
        onSuccess: (response) => {
            const { data } = response;
            if (data.user && data.token) {
                setAuth(data.user, data.token.access_token);
                navigate('/');
            }
        },
    });

    return {
        step,
        twoFaType,
        tempUserId,
        login: loginMutation,
        verify: verifyMutation,
    };
};

// 1. طلب رمز الاستعادة
export const requestPasswordReset = async (data: ForgotPasswordRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/forgot-password', data);
    return response.data;
};

// 2. التحقق من الرمز
export const verifyResetOtp = async (data: VerifyOtpRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/verify-otp', data);
    return response.data;
};

// 3. تعيين كلمة المرور الجديدة
export const resetPassword = async (data: ResetPasswordRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/reset-password', data);
    return response.data;
};