import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';

// --- Types ---
export interface TelegramConfig {
    token: string;
    username: string;
    webhook_url: string;
}

// --- API Functions ---

// جلب إعدادات تيليجرام
export const getTelegramSettings = async (): Promise<TelegramConfig> => {
    const response = await api.get('/settings/telegram');
    return response.data.data;
};

// تحديث إعدادات تيليجرام
export const updateTelegramSettings = async (data: TelegramConfig): Promise<any> => {
    const response = await api.post('/settings/telegram', data);
    return response.data.data;
};

// --- Hooks ---

export const useTelegramSettings = () => {
    return useQuery({
        queryKey: ['settings-telegram'],
        queryFn: getTelegramSettings,
        // لا نريد تخزين مؤقت طويل لهذه البيانات الحساسة
        staleTime: 0,
    });
};

export const useUpdateTelegramSettings = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateTelegramSettings,
        onSuccess: () => {
            // تحديث البيانات في الواجهة بعد الحفظ
            queryClient.invalidateQueries({ queryKey: ['settings-telegram'] });
        },
    });
};