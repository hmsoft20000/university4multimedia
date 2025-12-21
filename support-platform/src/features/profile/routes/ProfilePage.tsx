import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Box, Typography, Tabs, Tab, TextField, Button, Avatar,
    Divider, Alert, IconButton, InputAdornment, Paper,
    Skeleton
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import {
    Save, CloudUpload, DeleteOutline, VpnKey, Security,
    Person, Visibility, VisibilityOff
} from '@mui/icons-material';
import { useForm, Controller, type UseFormSetError } from 'react-hook-form';
import { useAuthStore } from '@/stores/authStore';
import { PasswordStrength } from '@/components/auth/PasswordStrength';

// Import from Auth API (Real API)
import { useUpdateProfile, useProfile } from '../../auth/api/authApi';

import { TwoFactorSettings } from '../components/TwoFactorSettings';
import { TelegramSettings } from '../components/TelegramSettings';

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
    const { user: storeUser } = useAuthStore();
    const [activeTab, setActiveTab] = useState(0);

    // Fetch freshest user data
    const { data: userProfile, isLoading: isProfileLoading } = useProfile();
    const user = userProfile || storeUser; // Prefer fresh data

    // Security States
    const [showPassword, setShowPassword] = useState(false);

    // --- API Hooks ---
    const updateProfileMutation = useUpdateProfile();
    // Reuse updateProfile for password changes
    const changePasswordMutation = useUpdateProfile();

    // --- Forms ---

    // 1. General Info Form
    const { control: infoControl, handleSubmit: handleInfoSubmit, reset: resetInfo, setError: setInfoError } = useForm({
        defaultValues: {
            first_name: '',
            last_name: '',
            email: '',
            mobile: ''
        }
    });

    // Update form when user data is loaded
    useEffect(() => {
        if (user) {
            resetInfo({
                first_name: user.first_name || '',
                last_name: user.last_name || '',
                email: user.email || '',
                mobile: user.mobile || ''
            });
        }
    }, [user, resetInfo]);

    // 2. Password Form
    const {
        control: passControl,
        handleSubmit: handlePassSubmit,
        reset: resetPass,
        watch,
        setError: setPassError,
        formState: { errors: passErrors }
    } = useForm({
        defaultValues: {
            current_password: '',
            new_password: '',
            confirm_password: ''
        },
        mode: 'onChange'
    });


    const newPasswordValue = watch('new_password');

    const validatePasswordStrength = (value: string) => {
        if (!value) return true;
        const isStrong =
            value.length >= 8 &&
            /[A-Z]/.test(value) &&
            /[a-z]/.test(value) &&
            /[0-9]/.test(value) &&
            /[^A-Za-z0-9]/.test(value);

        return isStrong || t('err_password_strength');
    };

    // Helper to handle API validation errors (Laravel 422)
    const handleApiErrors = (error: any, setError: UseFormSetError<any>) => {
        if (error.response?.status === 422 && error.response?.data?.errors) {
            Object.entries(error.response.data.errors).forEach(([key, messages]: [string, any]) => {
                // Laravel returns array of strings for each field
                setError(key, {
                    type: 'manual',
                    message: Array.isArray(messages) ? messages[0] : messages
                });
            });
        }
    };

    // --- Handlers ---

    const onSubmitInfo = (data: any) => {
        updateProfileMutation.mutate({
            ...data,
        }, {
            onError: (error) => handleApiErrors(error, setInfoError)
        });
    };

    const onSubmitPassword = (data: any) => {
        const apiData = {
            // Include basic info to satisfy potential required fields if backend needs them (often not for patch, but to be safe)
            // Or ideally backend handles partial updates. Assuming partial updates or ignoring missing fields if nullable.
            // If backend requires them, we should pass them from 'user' object.
            // Let's pass what we have from user state just in case, or rely on partial update capability.
            first_name: user?.first_name || '',
            last_name: user?.last_name || '',
            email: user?.email || '',
            mobile: user?.mobile || '',

            current_password: data.current_password,
            password: data.new_password,
            password_confirmation: data.confirm_password
        };

        changePasswordMutation.mutate(apiData, {
            onSuccess: () => {
                resetPass();
                // We might want to clear errors manually if reset doesn't do it fully, but reset() usually does.
            },
            onError: (error) => handleApiErrors(error, setPassError)
        });
    };

    if (isProfileLoading && !user) return <ProfileSkeleton />;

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
                        onChange={(_e, v) => setActiveTab(v)}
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
                                    render={({ field, fieldState }) => (
                                        <TextField
                                            {...field}
                                            label={t('label_first_name')}
                                            fullWidth
                                            error={!!fieldState.error}
                                            helperText={fieldState.error?.message}
                                            InputLabelProps={{ sx: { color: 'text.secondary' } }}
                                        />
                                    )}
                                />
                                <Controller
                                    name="last_name" control={infoControl}
                                    render={({ field, fieldState }) => (
                                        <TextField
                                            {...field}
                                            label={t('label_last_name')}
                                            fullWidth
                                            error={!!fieldState.error}
                                            helperText={fieldState.error?.message}
                                            InputLabelProps={{ sx: { color: 'text.secondary' } }}
                                        />
                                    )}
                                />
                                <Controller
                                    name="email" control={infoControl}
                                    render={({ field, fieldState }) => (
                                        <TextField
                                            {...field}
                                            label={t('label_email')}
                                            fullWidth
                                            error={!!fieldState.error}
                                            helperText={fieldState.error?.message}
                                            InputLabelProps={{ sx: { color: 'text.secondary' } }}
                                        />
                                    )}
                                />
                                <Controller
                                    name="mobile" control={infoControl}
                                    render={({ field, fieldState }) => (
                                        <TextField
                                            {...field}
                                            label={t('label_mobile')}
                                            fullWidth
                                            error={!!fieldState.error}
                                            helperText={fieldState.error?.message}
                                            InputLabelProps={{ sx: { color: 'text.secondary' } }}
                                        />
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
                            {/* Show Generic Error if not validation error */}
                            {updateProfileMutation.isError && !(updateProfileMutation.error as any)?.response?.data?.errors && (
                                <Alert severity="error" sx={{ mt: 2 }}>
                                    {(updateProfileMutation.error as any)?.response?.data?.message || t('error_general')}
                                </Alert>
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
                                            validate: validatePasswordStrength
                                        }}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                type={showPassword ? 'text' : 'password'}
                                                label={t('label_new_password')}
                                                fullWidth
                                                error={!!passErrors.new_password}
                                                // Don't show generic error here if we have strength meter, but validation error from API might come here
                                                helperText={passErrors.new_password?.message as string}
                                            />
                                        )}
                                    />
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

                            {/* Generic error message only if NOT validation error (handled by setError) */}
                            {changePasswordMutation.isError && !(changePasswordMutation.error as any)?.response?.data?.errors && (
                                <Alert severity="error" sx={{ mt: 2 }}>
                                    {(changePasswordMutation.error as any)?.response?.data?.message || t('error_general')}
                                </Alert>
                            )}
                        </form>


                        <Divider sx={{ my: 4, borderColor: 'var(--color-border)' }} />

                        {user && <TwoFactorSettings user={user} />}

                        <Divider sx={{ my: 4, borderColor: 'var(--color-border)' }} />

                        {user && <TelegramSettings user={user} />}

                    </TabPanel>

                </div>
            </Paper>
        </div>
    );
};

const ProfileSkeleton = () => (
    <div className="p-8 max-w-5xl mx-auto">
        <Skeleton variant="text" width={200} height={40} className="mb-2" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton variant="rectangular" height={300} className="rounded-2xl" />
            <Skeleton variant="rectangular" height={500} className="rounded-2xl col-span-2" />
        </div>
    </div>
);
