import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import {
    Box, TextField, Typography, Alert, Paper,
    InputAdornment, IconButton, CircularProgress
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import {
    Telegram, Save, Visibility, VisibilityOff, VpnKey, Link, AlternateEmail
} from '@mui/icons-material';
import { useTelegramSettings, useUpdateTelegramSettings, type TelegramConfig } from '../api/settingsApi';

export const TelegramSettingsForm = () => {
    const { t } = useTranslation();
    const [showToken, setShowToken] = useState(false);

    // API Hooks
    const { data: settings, isLoading: isLoadingData } = useTelegramSettings();
    const updateMutation = useUpdateTelegramSettings();

    // Form
    const { control, handleSubmit, reset } = useForm<TelegramConfig>({
        defaultValues: {
            token: '',
            username: '',
            webhook_url: ''
        }
    });

    // ملء النموذج عند وصول البيانات
    useEffect(() => {
        if (settings) {
            reset({
                token: settings.token || '',
                username: settings.username || '',
                webhook_url: settings.webhook_url || ''
            });
        }
    }, [settings, reset]);

    const onSubmit = (data: TelegramConfig) => {
        updateMutation.mutate(data);
    };

    if (isLoadingData) {
        return <Box className="p-8 text-center"><CircularProgress /></Box>;
    }

    return (
        <Paper elevation={0} className="p-6 border border-border rounded-xl bg-background-paper">
            
            {/* Header */}
            <div className="flex items-center gap-3 mb-6 border-b border-border pb-4">
                <div className="p-2 bg-[#229ED9]/10 rounded-lg text-[#229ED9]">
                    <Telegram fontSize="large" />
                </div>
                <div>
                    <Typography variant="h6" className="font-bold text-text-main">
                        Telegram Bot Configuration
                    </Typography>
                    <Typography variant="body2" className="text-text-secondary">
                        Configure your bot credentials to enable notifications and linking.
                    </Typography>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 max-w-3xl">
                
                {/* 1. Bot Token */}
                <Controller
                    name="token"
                    control={control}
                    rules={{ required: t('validation_required') || 'Required' }}
                    render={({ field, fieldState }) => (
                        <TextField
                            {...field}
                            label="Bot Token"
                            type={showToken ? 'text' : 'password'}
                            fullWidth
                            error={!!fieldState.error}
                            helperText={fieldState.error?.message || "From BotFather (e.g., 123456:ABC-DEF...)"}
                            InputProps={{
                                startAdornment: <InputAdornment position="start"><VpnKey fontSize="small" className="text-text-secondary" /></InputAdornment>,
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton onClick={() => setShowToken(!showToken)} edge="end">
                                            {showToken ? <VisibilityOff /> : <Visibility />}
                                        </IconButton>
                                    </InputAdornment>
                                )
                            }}
                        />
                    )}
                />

                {/* 2. Bot Username */}
                <Controller
                    name="username"
                    control={control}
                    rules={{ required: t('validation_required') || 'Required' }}
                    render={({ field, fieldState }) => (
                        <TextField
                            {...field}
                            label="Bot Username"
                            placeholder="@MySupportBot"
                            fullWidth
                            error={!!fieldState.error}
                            helperText={fieldState.error?.message || "Without @ symbol (optional in logic but good for display)"}
                            InputProps={{
                                startAdornment: <InputAdornment position="start"><AlternateEmail fontSize="small" className="text-text-secondary" /></InputAdornment>,
                            }}
                        />
                    )}
                />

                {/* 3. Webhook URL */}
                <Controller
                    name="webhook_url"
                    control={control}
                    rules={{ 
                        required: t('validation_required') || 'Required',
                        pattern: {
                            value: /^https:\/\/.+/,
                            message: "Webhook URL must start with https://"
                        }
                    }}
                    render={({ field, fieldState }) => (
                        <TextField
                            {...field}
                            label="Webhook URL"
                            fullWidth
                            error={!!fieldState.error}
                            helperText={fieldState.error?.message || "Must be HTTPS. This system will auto-set this on save."}
                            InputProps={{
                                startAdornment: <InputAdornment position="start"><Link fontSize="small" className="text-text-secondary" /></InputAdornment>,
                            }}
                        />
                    )}
                />

                <Box className="mt-2">
                    <LoadingButton
                        type="submit"
                        variant="contained"
                        loading={updateMutation.isPending}
                        startIcon={<Save />}
                        className="bg-primary hover:bg-primary-hover px-8 py-2"
                    >
                        {t('btn_save_settings') || 'Save Configuration'}
                    </LoadingButton>
                </Box>

                {/* Success/Error Messages */}
                {updateMutation.isSuccess && (
                    <Alert severity="success" className="mt-2">
                        Settings saved and Webhook updated successfully!
                    </Alert>
                )}
                
                {updateMutation.isError && (
                    <Alert severity="error" className="mt-2">
                        {(updateMutation.error as any)?.response?.data?.message || "Failed to update settings."}
                    </Alert>
                )}

            </form>
        </Paper>
    );
};