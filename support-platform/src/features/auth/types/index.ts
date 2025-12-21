import type { ApiResponse } from '@/types/api';

export type UserType = 'admin' | 'agent' | 'admin_client' | 'client';

export interface User {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    type: UserType;
    is_admin: boolean;
    company_id: number | null;
    two_fa_type?: string | null;
    two_fa_enabled?: boolean;
    avatar?: string;
    telegram_chat_id?: string|null;
}

export interface TokenData {
    access_token: string;
    token_type: string;
}

// البيانات المتغيرة داخل الـ "data"
export interface AuthData {
    user?: User;
    token?: TokenData; // أو string مباشرة حسب البوست مان أحياناً يكون object
    requires_2fa?: boolean;
    type?: 'totp' | 'email';
    user_id?: number;
}

// استخدام القالب العام
export type AuthResponse = ApiResponse<AuthData>;

export interface LoginCredentials {
    login_identifier: string;
    password: string;
}

export interface Verify2FACredentials {
    user_id: number;
    code: string;
}


export interface ForgotPasswordRequest {
    login_identifier: string;
}

export interface VerifyOtpRequest {
    login_identifier: string;
    otp: string;
}

export interface ResetPasswordRequest {
    login_identifier: string;
    otp: string;
    password: string;
    password_confirmation: string;
}

export interface ProfileUpdateInputs {
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    image?: File | null;
    delete_image?: boolean;

    current_password?: string;
    password?: string;
    password_confirmation?: string;
}

// 2FA Types
export interface TotpSetupResponse {
    secret: string;
    qr_code_url: string;
    qr_image: string;
}