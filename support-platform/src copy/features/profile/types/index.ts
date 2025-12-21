export type TwoFactorMethod = 'totp' | 'email' | null;

export interface TwoFactorStatus {
    enabled: boolean;
    method: TwoFactorMethod;
    email?: string; // لعرض الإيميل الذي سيتم الإرسال عليه
}

export interface TOTPResponse {
    secret: string;
    qr_code_url: string; // Base64 or URL
}