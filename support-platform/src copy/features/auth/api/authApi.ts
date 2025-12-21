import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import type { AuthResponse, LoginCredentials, ProfileUpdateInputs, TotpSetupResponse, User, Verify2FACredentials } from '../types';
import type { ForgotPasswordRequest, VerifyOtpRequest, ResetPasswordRequest } from '../types';
import { useAuthStore } from '@/stores/authStore';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { getConfig } from '@/lib/config';


// دالة مساعدة لطلب CSRF (للكوكيز فقط)
const initializeCsrf = async () => {
    const config = getConfig();
    if (config.authMethod === 'cookie') {
        await api.get('/sanctum/csrf-cookie');
    }
};



// ==========================================
// Auth & Login Functions
// ==========================================

export const loginWithEmailOrPhone = async (credentials: LoginCredentials): Promise<AuthResponse> => {
    await initializeCsrf();
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    return response.data;
};

export const verify2FACode = async (credentials: Verify2FACredentials): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login/2fa/verify', credentials);
    return response.data;
};

export const logout = async (): Promise<void> => {
    await api.post('/auth/logout');
};

// ==========================================
// Registration (Company)
// ==========================================

export interface CompanyRegisterInputs {
    company_name: string;
    website?: string;
    company_phone: string;
    address?: string;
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
    const payload = {
        name: data.company_name,
        phone: data.company_phone,
        website: data.website,
        address: data.address,
        note: data.note,
        admin: {
            first_name: data.contact_first_name,
            last_name: data.contact_last_name,
            email: data.contact_email,
            mobile: data.contact_mobile,
            password: data.password,
            password_confirmation: data.password_confirmation
        }
    };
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


export const getProfile = async (): Promise<User> => {
    const response = await api.get('/auth/user');
    // Ensure we return the user object correctly based on API response structure
    return response.data.data?.user || response.data.data || response.data;
};

export const updateProfile = async (data: ProfileUpdateInputs): Promise<User> => {
    const formData = new FormData();

    if (data.first_name) formData.append('first_name', data.first_name);
    if (data.last_name) formData.append('last_name', data.last_name);
    if (data.email) formData.append('email', data.email);
    if (data.mobile) formData.append('mobile', data.mobile);

    if (data.image instanceof File) {
        formData.append('image', data.image);
    }

    if (data.delete_image) {
        formData.append('delete_image', '1');
    }

    if (data.password) {
        formData.append('password', data.password);
        formData.append('password_confirmation', data.password_confirmation || '');
        formData.append('current_password', data.current_password || '');
    }

    const response = await api.post('/auth/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });

    return response.data.data?.user || response.data.data || response.data;
};

// ==========================================
// 2FA Functions
// ==========================================

export const enableTotp = async (): Promise<TotpSetupResponse> => {
    const response = await api.post('/auth/2fa/enable-totp');
    return response.data.data;
};

export const confirmTotp = async (data: { secret: string; code: string }) => {
    const response = await api.post('/auth/2fa/confirm-totp', data);
    return response.data;
};

export const enableEmail = async () => {
    const response = await api.post('/auth/2fa/enable-email');
    return response.data;
};

export const confirmEmail = async (data: { code: string }) => {
    const response = await api.post('/auth/2fa/confirm-email', data);
    return response.data;
};

export const disableTwoFactor = async (data: { password: string }) => {
    const response = await api.post('/auth/2fa/disable', data);
    return response.data;
};

// ==========================================
// Password Reset
// ==========================================

export const requestPasswordReset = async (data: ForgotPasswordRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/forgot-password', data);
    return response.data;
};

export const verifyResetOtp = async (data: VerifyOtpRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/verify-otp', data);
    return response.data;
};

export const resetPassword = async (data: ResetPasswordRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/reset-password', data);
    return response.data;
};


export const getTelegramLink = async () => {
    const response = await api.get('/auth/telegram/link');
    return response.data.data; // { linked: boolean, link?: string, message?: string }
};

export const unlinkTelegram = async () => {
    const response = await api.post('/auth/telegram/unlink');
    return response.data.data;
};


// ==========================================
// Hooks
// ==========================================

export const useAuthLogin = () => {
    const setAuth = useAuthStore((state) => state.setAuth);
    const navigate = useNavigate();

    const [step, setStep] = useState<'credentials' | 'verification'>('credentials');
    const [tempUserId, setTempUserId] = useState<number | null>(null);
    const [twoFaType, setTwoFaType] = useState<'totp' | 'email' | null>(null);

    const loginMutation = useMutation({
        mutationFn: loginWithEmailOrPhone,
        onSuccess: (response) => {
            const { data } = response;

            if (data.requires_2fa && data.user_id) {
                setTempUserId(data.user_id);
                setTwoFaType(data.type || 'email');
                setStep('verification');
            }
            else if (data.user && data.token) {
                setAuth(data.user, data.token.access_token);
                navigate('/');
            }
        },
    });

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

export const useProfile = () => {
    return useQuery({
        queryKey: ['auth-profile'],
        queryFn: getProfile,
        retry: 1
    });
};

export const useUpdateProfile = () => {
    const queryClient = useQueryClient();
    const { setUser } = useAuthStore();

    return useMutation({
        mutationFn: updateProfile,
        onSuccess: (newUser) => {
            queryClient.setQueryData(['auth-profile'], newUser);
            // Update global store as well
            if (newUser) {
                setUser(newUser);
            }
        },
    });
};

// 2FA Hooks
export const useEnableTotp = () => useMutation({ mutationFn: enableTotp });
export const useConfirmTotp = () => {
    const queryClient = useQueryClient();
    const { user, setUser } = useAuthStore();

    return useMutation({
        mutationFn: confirmTotp,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['auth-profile'] });
            // Update local user state to reflect enabled 2FA if possible, or wait for re-fetch
            if (user) setUser({ ...user, two_fa_enabled: true, two_fa_type: 'totp' });
        }
    });
};

export const useEnableEmail = () => useMutation({ mutationFn: enableEmail });
export const useConfirmEmail = () => {
    const queryClient = useQueryClient();
    const { user, setUser } = useAuthStore();

    return useMutation({
        mutationFn: confirmEmail,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['auth-profile'] });
            if (user) setUser({ ...user, two_fa_enabled: true, two_fa_type: 'email' });
        }
    });
};

export const useDisableTwoFactor = () => {
    const queryClient = useQueryClient();
    const { user, setUser } = useAuthStore();

    return useMutation({
        mutationFn: disableTwoFactor,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['auth-profile'] });
            if (user) setUser({ ...user, two_fa_enabled: false, two_fa_type: null });
        }
    });
};



export const useGetTelegramLink = () => {
    return useMutation({
        mutationFn: getTelegramLink
    });
};

export const useUnlinkTelegram = () => {
    const queryClient = useQueryClient();
    const { user, setUser } = useAuthStore();

    return useMutation({
        mutationFn: unlinkTelegram,
        onSuccess: () => {
            // تحديث الكاش والستور المحلي لإخفاء حالة الربط فوراً
            queryClient.invalidateQueries({ queryKey: ['auth-profile'] });
            if (user) {
                setUser({ ...user, telegram_chat_id: null });
            }
        }
    });
};