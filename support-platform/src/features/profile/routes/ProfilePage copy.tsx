import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Box, Typography, Tabs, Tab, TextField, Button, Avatar, Switch,
    Divider, Alert, IconButton, InputAdornment, Paper, Chip
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import {
    Save, CloudUpload, DeleteOutline, VpnKey, Security,
    Person, Visibility, VisibilityOff, QrCodeScanner
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { useAuthStore } from '@/stores/authStore';
import { useUpdateProfile, useChangePassword, useToggle2FA } from '../api/profileApi';

interface TabPanelProps {
    children?: React.ReactNode;
    index: number;
    value: number;
}

const TabPanel = (props: TabPanelProps) => {
    const { children, value, index, ...other } = props;
    return (
        <div role="tabpanel" hidden={value !== index} {...other} className="animate-fade-in">
            {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
        </div>
    );
};

export const ProfilePage = () => {
    const { t } = useTranslation();
    const { user } = useAuthStore();
    const [activeTab, setActiveTab] = useState(0);

    // States for Security Tab
    const [showPassword, setShowPassword] = useState(false);
    const [is2FAEnabled, setIs2FAEnabled] = useState(false); // Default logic

    // API Mutations
    const updateProfileMutation = useUpdateProfile();
    const changePasswordMutation = useChangePassword();
    const toggle2FAMutation = useToggle2FA();

    // --- Forms ---

    // 1. General Info Form
    const { control: infoControl, handleSubmit: handleInfoSubmit, reset: resetInfo } = useForm({
        defaultValues: {
            first_name: user?.first_name || '',
            last_name: user?.last_name || '',
            email: user?.email || '',
            mobile: '0501234567' // افترضنا وجوده
        }
    });

    // 2. Password Form
    const { control: passControl, handleSubmit: handlePassSubmit, reset: resetPass, formState: { errors: passErrors } } = useForm({
        defaultValues: {
            current_password: '',
            new_password: '',
            confirm_password: ''
        }
    });

    // Handlers
    const onSubmitInfo = (data: any) => {
        updateProfileMutation.mutate(data);
    };

    const onSubmitPassword = (data: any) => {
        changePasswordMutation.mutate(data, {
            onSuccess: () => resetPass()
        });
    };

    const handleToggle2FA = () => {
        const newState = !is2FAEnabled;
        toggle2FAMutation.mutate(newState, {
            onSuccess: () => setIs2FAEnabled(newState)
        });
    };

    return (
        <div className="max-w-4xl mx-auto pb-10 animate-fade-in">

            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-text-main">{t('profile_page_title')}</h1>
                <p className="text-text-secondary text-sm">{t('profile_page_subtitle')}</p>
            </div>

            <Paper
                elevation={0}
                sx={{
                    bgcolor: 'var(--color-bg-paper)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '16px',
                    overflow: 'hidden'
                }}
            >
                {/* Tabs Header */}
                <Box sx={{ borderBottom: 1, borderColor: 'var(--color-border)', px: 2 }}>
                    <Tabs
                        value={activeTab}
                        onChange={(e, v) => setActiveTab(v)}
                        textColor="primary"
                        indicatorColor="primary"
                    >
                        <Tab icon={<Person fontSize="small" />} iconPosition="start" label={t('tab_general')} sx={{ fontWeight: 'bold' }} />
                        <Tab icon={<Security fontSize="small" />} iconPosition="start" label={t('tab_security')} sx={{ fontWeight: 'bold' }} />
                    </Tabs>
                </Box>

                <div className="p-6">

                    {/* ================= TAB 1: GENERAL INFO ================= */}
                    <TabPanel value={activeTab} index={0}>
                        <form onSubmit={handleInfoSubmit(onSubmitInfo)}>

                            {/* Avatar Section */}
                            <div className="flex flex-col md:flex-row items-center gap-6 mb-8">
                                <Avatar
                                    src={user?.avatar}
                                    sx={{ width: 100, height: 100, bgcolor: 'var(--color-primary)', fontSize: '2rem' }}
                                >
                                    {user?.first_name[0]}
                                </Avatar>
                                <div className="flex flex-col gap-2">
                                    <Typography variant="subtitle2" className="text-text-main font-bold">{t('label_avatar')}</Typography>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outlined"
                                            size="small"
                                            startIcon={<CloudUpload />}
                                            component="label"
                                            sx={{ borderColor: 'var(--color-border)', color: 'var(--color-text-main)' }}
                                        >
                                            {t('btn_upload_photo')}
                                            <input hidden accept="image/*" type="file" />
                                        </Button>
                                        <Button
                                            variant="outlined"
                                            color="error"
                                            size="small"
                                            startIcon={<DeleteOutline />}
                                        >
                                            {t('btn_remove_photo')}
                                        </Button>
                                    </div>
                                    <Typography variant="caption" className="text-text-secondary">
                                        JPG, GIF or PNG. Max size of 800K
                                    </Typography>
                                </div>
                            </div>

                            <Divider sx={{ my: 4, borderColor: 'var(--color-border)' }} />

                            {/* Fields */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Controller
                                    name="first_name" control={infoControl}
                                    render={({ field }) => (
                                        <TextField {...field} label={t('label_first_name')} fullWidth InputLabelProps={{ sx: { color: 'text.secondary' } }} />
                                    )}
                                />
                                <Controller
                                    name="last_name" control={infoControl}
                                    render={({ field }) => (
                                        <TextField {...field} label={t('label_last_name')} fullWidth InputLabelProps={{ sx: { color: 'text.secondary' } }} />
                                    )}
                                />
                                <Controller
                                    name="email" control={infoControl}
                                    render={({ field }) => (
                                        <TextField {...field} label={t('label_email')} fullWidth InputLabelProps={{ sx: { color: 'text.secondary' } }} />
                                    )}
                                />
                                <Controller
                                    name="mobile" control={infoControl}
                                    render={({ field }) => (
                                        <TextField {...field} label={t('label_mobile')} fullWidth InputLabelProps={{ sx: { color: 'text.secondary' } }} />
                                    )}
                                />
                            </div>

                            <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
                                <LoadingButton
                                    type="submit"
                                    variant="contained"
                                    loading={updateProfileMutation.isPending}
                                    startIcon={<Save />}
                                    className="bg-primary"
                                >
                                    {t('btn_save')}
                                </LoadingButton>
                            </Box>

                            {updateProfileMutation.isSuccess && (
                                <Alert severity="success" sx={{ mt: 2 }}>{t('msg_profile_updated')}</Alert>
                            )}
                        </form>
                    </TabPanel>

                    {/* ================= TAB 2: SECURITY ================= */}
                    <TabPanel value={activeTab} index={1}>

                        {/* 1. Change Password */}
                        <Typography variant="h6" className="text-text-main font-bold mb-4 flex items-center gap-2">
                            <VpnKey className="text-primary" /> {t('sec_change_password')}
                        </Typography>

                        <form onSubmit={handlePassSubmit(onSubmitPassword)} className="mb-8">
                            <div className="grid grid-cols-1 gap-4 max-w-lg">
                                <Controller
                                    name="current_password" control={passControl}
                                    rules={{ required: true }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field} type={showPassword ? 'text' : 'password'} label={t('label_current_password')} fullWidth
                                            InputProps={{
                                                endAdornment: <InputAdornment position="end"><IconButton onClick={() => setShowPassword(!showPassword)}>{showPassword ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment>
                                            }}
                                        />
                                    )}
                                />
                                <Controller
                                    name="new_password" control={passControl}
                                    rules={{ required: true }}
                                    render={({ field }) => (
                                        <TextField {...field} type={showPassword ? 'text' : 'password'} label={t('label_new_password')} fullWidth />
                                    )}
                                />
                                <Controller
                                    name="confirm_password" control={passControl}
                                    rules={{ required: true }}
                                    render={({ field }) => (
                                        <TextField {...field} type={showPassword ? 'text' : 'password'} label={t('label_confirm_password')} fullWidth />
                                    )}
                                />
                            </div>

                            <Box sx={{ mt: 3 }}>
                                <LoadingButton
                                    type="submit"
                                    variant="contained"
                                    loading={changePasswordMutation.isPending}
                                    className="bg-primary"
                                >
                                    {t('sec_change_password')}
                                </LoadingButton>
                            </Box>
                            {changePasswordMutation.isSuccess && <Alert severity="success" sx={{ mt: 2 }}>{t('msg_password_updated')}</Alert>}
                        </form>

                        <Divider sx={{ my: 4, borderColor: 'var(--color-border)' }} />

                        {/* 2. Two Factor Authentication */}
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                                <Typography variant="h6" className="text-text-main font-bold flex items-center gap-2">
                                    <QrCodeScanner className="text-primary" /> {t('sec_2fa')}
                                </Typography>
                                <Typography variant="body2" className="text-text-secondary mt-1 max-w-lg">
                                    {t('desc_2fa')}
                                </Typography>
                            </div>

                            <div className="flex items-center gap-3">
                                <Chip
                                    label={is2FAEnabled ? t('status_2fa_enabled') : t('status_2fa_disabled')}
                                    color={is2FAEnabled ? 'success' : 'default'}
                                    variant={is2FAEnabled ? 'filled' : 'outlined'}
                                    className="font-bold"
                                />
                                <Switch
                                    checked={is2FAEnabled}
                                    onChange={handleToggle2FA}
                                    color="primary"
                                />
                            </div>
                        </div>

                        {/* محاكاة ظهور الـ QR Code عند التفعيل */}
                        {is2FAEnabled && (
                            <Box className="mt-6 p-4 bg-background border border-border rounded-xl flex items-center gap-4 animate-fade-in">
                                <div className="w-24 h-24 bg-white p-2 rounded-lg">
                                    {/* Placeholder QR */}
                                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=Example2FA" alt="QR Code" className="w-full h-full" />
                                </div>
                                <div>
                                    <Typography variant="subtitle2" className="font-bold text-text-main">Scan this QR Code</Typography>
                                    <Typography variant="caption" className="text-text-secondary block">
                                        Use Google Authenticator or Authy to scan this code.
                                    </Typography>
                                    <TextField
                                        size="small"
                                        placeholder="Enter Code to Confirm"
                                        sx={{ mt: 2, bgcolor: 'background.paper' }}
                                    />
                                </div>
                            </Box>
                        )}

                    </TabPanel>

                </div>
            </Paper>
        </div>
    );
};