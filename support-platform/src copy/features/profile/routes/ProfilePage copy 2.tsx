import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Box, Typography, Tabs, Tab, TextField, Button, Avatar,
    Divider, Alert, IconButton, InputAdornment, Paper, Chip, CircularProgress
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import {
    Save, CloudUpload, DeleteOutline, VpnKey, Security,
    Person, Visibility, VisibilityOff, QrCodeScanner, PhoneIphone, Email
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { useAuthStore } from '@/stores/authStore';
import { PasswordStrength } from '@/components/auth/PasswordStrength';

// استيراد الـ Hooks الجديدة من ملف الـ API المحدث
import {
    useUpdateProfile,
    useChangePassword,
    use2FAStatus,
    useDisable2FA
} from '../api/profileApi';

// استيراد Dialog الإعداد الذي أنشأناه سابقاً
import { TwoFactorSetupDialog } from '../components/TwoFactorSetupDialog';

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

    // Security States
    const [showPassword, setShowPassword] = useState(false);
    const [open2FADialog, setOpen2FADialog] = useState(false); // حالة فتح نافذة الإعداد

    // --- API Hooks ---
    const updateProfileMutation = useUpdateProfile();
    const changePasswordMutation = useChangePassword();

    // 2FA Hooks (الجديدة)
    const { data: twoFactorStatus, isLoading: isLoading2FA } = use2FAStatus();
    const disable2FAMutation = useDisable2FA();

    // --- Forms ---

    // 1. General Info Form
    const { control: infoControl, handleSubmit: handleInfoSubmit } = useForm({
        defaultValues: {
            first_name: user?.first_name || '',
            last_name: user?.last_name || '',
            email: user?.email || '',
            mobile: '0501234567'
        }
    });

    // 2. Password Form
    const {
        control: passControl,
        handleSubmit: handlePassSubmit,
        reset: resetPass,
        watch, // نحتاج watch لمراقبة الكتابة
        formState: { errors: passErrors }
    } = useForm({
        defaultValues: {
            current_password: '',
            new_password: '',
            confirm_password: ''
        },
        mode: 'onChange' // لتفعيل التحقق أثناء الكتابة
    });


    const newPasswordValue = watch('new_password');


    // دالة التحقق من القوة (نفس المنطق المستخدم في المكون)
    const validatePasswordStrength = (value: string) => {
        if (!value) return true; // المطلوب (required) يتم فحصه بقاعدة أخرى
        const isStrong =
            value.length >= 8 &&
            /[A-Z]/.test(value) &&
            /[a-z]/.test(value) &&
            /[0-9]/.test(value) &&
            /[^A-Za-z0-9]/.test(value);

        return isStrong || t('err_password_strength');
    };
    // --- Handlers ---

    const onSubmitInfo = (data: any) => {
        updateProfileMutation.mutate(data);
    };

    const onSubmitPassword = (data: any) => {
        changePasswordMutation.mutate(data, {
            onSuccess: () => resetPass()
        });
    };

    const handleDisable2FA = () => {
        if (window.confirm(t('confirm_disable_2fa'))) {
            disable2FAMutation.mutate('password_placeholder');
        }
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
                                    {user?.first_name?.[0]}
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

                                {/* Current Password */}
                                <Controller
                                    name="current_password" control={passControl}
                                    rules={{ required: t('validation_required') }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            type={showPassword ? 'text' : 'password'}
                                            label={t('label_current_password')}
                                            fullWidth
                                            error={!!passErrors.current_password}
                                            helperText={passErrors.current_password?.message as string}
                                            InputProps={{
                                                endAdornment: <InputAdornment position="end"><IconButton onClick={() => setShowPassword(!showPassword)}>{showPassword ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment>
                                            }}
                                        />
                                    )}
                                />

                                {/* New Password + Strength Meter */}
                                <Box>
                                    <Controller
                                        name="new_password" control={passControl}
                                        rules={{
                                            required: t('validation_required'),
                                            validate: validatePasswordStrength // ربط دالة التحقق
                                        }}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                type={showPassword ? 'text' : 'password'}
                                                label={t('label_new_password')}
                                                fullWidth
                                                error={!!passErrors.new_password}
                                            // لا نعرض رسالة الخطأ هنا لأن المؤشر يوضح النقص، إلا إذا أردت التأكيد
                                            />
                                        )}
                                    />
                                    {/* عرض مؤشر القوة فقط إذا كان هناك نص */}
                                    {newPasswordValue && (
                                        <div className="mt-1 animate-fade-in">
                                            <PasswordStrength password={newPasswordValue} />
                                        </div>
                                    )}
                                </Box>

                                {/* Confirm Password */}
                                <Controller
                                    name="confirm_password" control={passControl}
                                    rules={{
                                        required: t('validation_required'),
                                        validate: (val) => val === newPasswordValue || t('validation_password_match')
                                    }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            type={showPassword ? 'text' : 'password'}
                                            label={t('label_confirm_password')}
                                            fullWidth
                                            error={!!passErrors.confirm_password}
                                            helperText={passErrors.confirm_password?.message as string}
                                        />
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

                            {isLoading2FA ? (
                                <CircularProgress size={24} />
                            ) : (
                                <div className="flex items-center gap-3">
                                    <Chip
                                        label={twoFactorStatus?.enabled ? t('status_2fa_enabled') : t('status_2fa_disabled')}
                                        color={twoFactorStatus?.enabled ? 'success' : 'default'}
                                        variant={twoFactorStatus?.enabled ? 'filled' : 'outlined'}
                                        className="font-bold"
                                    />

                                    {twoFactorStatus?.enabled ? (
                                        <LoadingButton
                                            variant="outlined"
                                            color="error"
                                            onClick={handleDisable2FA}
                                            loading={disable2FAMutation.isPending}
                                        >
                                            {t('btn_disable_2fa')}
                                        </LoadingButton>
                                    ) : (
                                        <Button
                                            variant="contained"
                                            onClick={() => setOpen2FADialog(true)}
                                            className="bg-primary"
                                        >
                                            {t('btn_enable_2fa')}
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* عرض طريقة التفعيل الحالية */}
                        {!isLoading2FA && twoFactorStatus?.enabled && (
                            <Box className="mt-4 p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-center gap-3 animate-fade-in">
                                {twoFactorStatus.method === 'totp' ? <PhoneIphone color="primary" /> : <Email color="primary" />}
                                <div>
                                    <Typography variant="subtitle2" className="font-bold text-text-main">
                                        {twoFactorStatus.method === 'totp' ? 'Authenticator App' : 'Email Authentication'}
                                    </Typography>
                                    <Typography variant="caption" className="text-text-secondary">
                                        {twoFactorStatus.method === 'totp' ? 'Device is paired via QR Code.' : `Verification codes are sent to ${twoFactorStatus.email}`}
                                    </Typography>
                                </div>
                            </Box>
                        )}

                        {/* Dialog الإعداد */}
                        <TwoFactorSetupDialog
                            open={open2FADialog}
                            onClose={() => setOpen2FADialog(false)}
                        />

                    </TabPanel>

                </div>
            </Paper>
        </div>
    );
};