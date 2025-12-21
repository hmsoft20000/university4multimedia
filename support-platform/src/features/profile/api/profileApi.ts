import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import type { TwoFactorStatus, TwoFactorMethod, TOTPResponse } from '../types';

// --- Mock Storage ---
// متغير محلي لمحاكاة قاعدة البيانات أثناء الجلسة
// (في الواقع هذه البيانات تأتي من السيرفر)
let MOCK_2FA_STATE: TwoFactorStatus = {
    enabled: false,
    method: null,
    email: 'user@company.com'
};

// محاكاة تأخير الشبكة
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// ==========================================
// 1. Profile Information & Security
// ==========================================

export const useUpdateProfile = () => {
    const { user, setUser } = useAuthStore();

    return useMutation({
        mutationFn: async (data: any) => {
            await delay(800);

            console.log('API: Profile Updated', data);

            // تحديث الـ Store محلياً ليعكس التغييرات في الهيدر والسايدبار فوراً
            if (user) {
                setUser({ ...user, ...data });
            }

            return data;
        }
    });
};

export const useChangePassword = () => {
    return useMutation({
        mutationFn: async (data: any) => {
            await delay(1000);

            // محاكاة تحقق بسيط
            if (data.new_password !== data.confirm_password) {
                throw new Error("Passwords do not match");
            }

            if (data.current_password === 'wrong') {
                throw new Error("Current password is incorrect");
            }

            console.log('API: Password Changed');
            return true;
        }
    });
};

// ==========================================
// 2. Two-Factor Authentication (2FA) Flow
// ==========================================

// أ) جلب حالة الـ 2FA الحالية للمستخدم
export const use2FAStatus = () => {
    return useQuery({
        queryKey: ['2fa-status'],
        queryFn: async (): Promise<TwoFactorStatus> => {
            await delay(500);
            return MOCK_2FA_STATE;
        },
        // لا نريد تخزين مؤقت طويل لضمان دقة الحالة
        staleTime: 0
    });
};

// ب) بدء إعداد TOTP (الحصول على Secret Key + QR URL)
export const useGenerateTOTP = () => {
    return useMutation({
        mutationFn: async (): Promise<TOTPResponse> => {
            await delay(800);

            // في الباك اند الحقيقي، يتم إنشاء Secret فريد وتخزينه مؤقتاً في السشن
            const mockSecret = 'JBSWY3DPEHPK3PXP';
            const userEmail = 'user@company.com';
            const issuer = 'SupportSystem';

            // رابط QR Code حقيقي يعمل مع Google Authenticator
            const otpAuthUrl = `otpauth://totp/${issuer}:${userEmail}?secret=${mockSecret}&issuer=${issuer}`;
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpAuthUrl)}`;

            return {
                secret: mockSecret,
                qr_code_url: qrUrl
            };
        }
    });
};

// ج) إرسال رمز التحقق للإيميل (Email OTP)
export const useSendEmailOTP = () => {
    return useMutation({
        mutationFn: async () => {
            await delay(1000);
            console.log('API: OTP Email sent to user@company.com');
            // في الواقع هنا يتم استدعاء endpoint مثل POST /api/2fa/send-email
            return true;
        }
    });
};

// د) التحقق والتفعيل (Verify & Enable)
// هذه الدالة تستقبل الكود والطريقة، وإذا صح الكود يتم تفعيل الـ 2FA في الحساب
export const useEnable2FA = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: { method: TwoFactorMethod; code: string }) => {
            await delay(1200);

            console.log(`API: Verifying code ${data.code} for method ${data.method}`);

            // محاكاة التحقق من الكود (أي كود '123456' سيعتبر صحيحاً للتجربة)
            if (data.code !== '123456') {
                throw new Error("Invalid verification code");
            }

            // تحديث الحالة في السيرفر (المحاكاة)
            MOCK_2FA_STATE = {
                enabled: true,
                method: data.method,
                email: 'user@company.com'
            };

            return true;
        },
        onSuccess: () => {
            // إعادة جلب الحالة لتحديث الواجهة (تغيير الزر من تفعيل إلى تعطيل)
            queryClient.invalidateQueries({ queryKey: ['2fa-status'] });
        }
    });
};

// هـ) تعطيل الـ 2FA
export const useDisable2FA = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (password: string) => {
            await delay(1000);

            // عادة يطلب الباك اند كلمة المرور للتأكد قبل التعطيل
            console.log('API: Disabling 2FA');

            MOCK_2FA_STATE = {
                enabled: false,
                method: null,
                email: 'user@company.com'
            };

            return true;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['2fa-status'] });
        }
    });
};