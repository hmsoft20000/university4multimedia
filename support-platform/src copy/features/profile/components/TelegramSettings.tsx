import { useTranslation } from 'react-i18next';
import {
    Box, Typography, Chip, Alert
} from '@mui/material';
import {
    Telegram, LinkOff, CheckCircle
} from '@mui/icons-material';
import { LoadingButton } from '@mui/lab';
import { useGetTelegramLink, useUnlinkTelegram } from '../../auth/api/authApi';
import type { User } from '../../auth/types';

interface TelegramSettingsProps {
    user: User;
}

export const TelegramSettings = ({ user }: TelegramSettingsProps) => {
    const { t } = useTranslation();

    // Hooks
    const getLinkMutation = useGetTelegramLink();
    const unlinkMutation = useUnlinkTelegram();

    // Handlers
    const handleConnect = () => {
        getLinkMutation.mutate(undefined, {
            onSuccess: (data) => {
                if (data.link) {
                    // فتح رابط البوت في نافذة جديدة
                    window.open(data.link, '_blank');
                }
            }
        });
    };

    const handleUnlink = () => {
        if (window.confirm(t('confirm_unlink_telegram') || 'Are you sure you want to unlink Telegram?')) {
            unlinkMutation.mutate();
        }
    };

    const isLinked = !!user.telegram_chat_id;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <Typography variant="h6" className="text-text-main font-bold flex items-center gap-2">
                        <Telegram className="text-[#229ED9]" /> {t('sec_telegram_notifications') || 'Telegram Notifications'}
                    </Typography>
                    <Typography variant="body2" className="text-text-secondary mt-1 max-w-lg">
                        {t('desc_telegram') || 'Connect your Telegram account to receive instant notifications about your tickets.'}
                    </Typography>
                </div>

                <div className="flex items-center gap-3">
                    <Chip
                        label={isLinked ? (t('status_linked') || 'Linked') : (t('status_not_linked') || 'Not Linked')}
                        color={isLinked ? 'success' : 'default'}
                        variant={isLinked ? 'filled' : 'outlined'}
                        className="font-bold"
                    />

                    {isLinked ? (
                        <LoadingButton
                            variant="outlined"
                            color="error"
                            onClick={handleUnlink}
                            loading={unlinkMutation.isPending}
                            startIcon={<LinkOff />}
                        >
                            {t('btn_unlink') || 'Unlink'}
                        </LoadingButton>
                    ) : (
                        <LoadingButton
                            variant="contained"
                            onClick={handleConnect}
                            loading={getLinkMutation.isPending}
                            className="bg-[#229ED9] hover:bg-[#1b8bc2]"
                            startIcon={<Telegram />}
                        >
                            {t('btn_connect_telegram') || 'Connect Telegram'}
                        </LoadingButton>
                    )}
                </div>
            </div>

            {/* عرض حالة النجاح أو رسالة الرابط */}
            {isLinked && (
                <Box className="p-4 bg-[#229ED9]/5 border border-[#229ED9]/20 rounded-xl flex items-center gap-3 animate-fade-in">
                    <CheckCircle className="text-[#229ED9]" />
                    <div>
                        <Typography variant="subtitle2" className="font-bold text-text-main">
                            {t('telegram_active') || 'Notifications Active'}
                        </Typography>
                        <Typography variant="caption" className="text-text-secondary">
                            {t('telegram_active_desc') || 'You will receive updates on your connected Telegram account.'}
                        </Typography>
                    </div>
                </Box>
            )}

            {/* في حال لم يكن مربوطاً وتم طلب الرابط (تعليمات) */}
            {!isLinked && getLinkMutation.isSuccess && getLinkMutation.data?.link && (
                <Alert severity="info" className="animate-fade-in">
                    {t('msg_telegram_link_sent') || 'Please click the button above to open Telegram and press START.'}
                </Alert>
            )}

            {/* رسالة خطأ إن وجدت */}
            {(getLinkMutation.isError || unlinkMutation.isError) && (
                <Alert severity="error">
                    {t('error_generic') || 'An error occurred. Please try again.'}
                </Alert>
            )}
        </div>
    );
};