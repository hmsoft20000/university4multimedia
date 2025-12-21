import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
    TextField, Button, Typography, InputAdornment, IconButton,
    LinearProgress, List, ListItem, ListItemIcon, ListItemText,
    Dialog, DialogTitle, DialogContent, DialogActions, DialogContentText
} from '@mui/material';
import {
    ArrowBack, EmailOutlined, LockOutlined, Visibility, VisibilityOff,
    Key, MarkEmailRead, CheckCircle, Cancel, WarningAmberRounded
} from '@mui/icons-material';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { requestPasswordReset, verifyResetOtp, resetPassword } from '../api/authApi';
import type { ForgotPasswordRequest, VerifyOtpRequest, ResetPasswordRequest } from '../types';

export const ForgotPasswordPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [activeStep, setActiveStep] = useState(0);
    const [identifier, setIdentifier] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [password, setPassword] = useState('');

    // States for Weak Password Confirmation
    const [showWeakPasswordDialog, setShowWeakPasswordDialog] = useState(false);
    const [pendingData, setPendingData] = useState<ResetPasswordRequest | null>(null);

    // Forms
    const emailForm = useForm<ForgotPasswordRequest>();
    const otpForm = useForm<VerifyOtpRequest>();
    const resetForm = useForm<ResetPasswordRequest>({
        mode: 'onSubmit', // التحقق يظهر عند الضغط على الزر
        reValidateMode: 'onChange'
    });

    // Calculate Password Strength (Derived State)
    const calculateScore = (pwd: string) => {
        let score = 0;
        if (!pwd) return 0;
        if (pwd.length >= 8) score += 1;
        if (/[A-Z]/.test(pwd)) score += 1;
        if (/[a-z]/.test(pwd)) score += 1;
        if (/[0-9]/.test(pwd)) score += 1;
        if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
        return score;
    };

    const passwordScore = calculateScore(password);

    const getStrengthColor = () => {
        if (passwordScore <= 2) return 'error';
        if (passwordScore === 3 || passwordScore === 4) return 'warning';
        return 'success';
    };

    const getStrengthLabel = () => {
        if (passwordScore <= 2) return t('password_strength_weak');
        if (passwordScore === 3 || passwordScore === 4) return t('password_strength_medium');
        return t('password_strength_strong');
    };

    // Mutations
    const requestMutation = useMutation({
        mutationFn: requestPasswordReset,
        onSuccess: () => setActiveStep(1),
    });

    const verifyMutation = useMutation({
        mutationFn: verifyResetOtp,
        onSuccess: () => setActiveStep(2),
    });

    const resetMutation = useMutation({
        mutationFn: resetPassword,
        onSuccess: () => {
            navigate('/login', { state: { message: t('success_reset_message') } });
        },
    });

    const slideAnimation = {
        initial: { opacity: 0, x: 20 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -20 },
        transition: { duration: 0.3 }
    };

    // Handlers
    const onResetSubmit = (data: { password: string, password_confirmation: string }) => {
        const payload = {
            login_identifier: identifier,
            otp: otpCode,
            password: data.password,
            password_confirmation: data.password_confirmation
        };

        // إذا كلمة المرور ضعيفة (أقل من 3 معايير)، نظهر التحذير
        if (passwordScore < 3) {
            setPendingData(payload);
            setShowWeakPasswordDialog(true);
        } else {
            // إذا قوية، نرسل مباشرة
            resetMutation.mutate(payload);
        }
    };

    const handleConfirmWeakPassword = () => {
        if (pendingData) {
            resetMutation.mutate(pendingData);
            setShowWeakPasswordDialog(false);
        }
    };

    return (
        <div className="min-h-screen flex w-full bg-background overflow-hidden">

            <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-8 lg:p-16 relative z-10">
                <div className="w-full max-w-md">

                    <div className="mb-8 text-center lg:text-start">
                        <div className="inline-block p-3 rounded-2xl bg-surface text-primary mb-6">
                            <Key fontSize="large" />
                        </div>
                        <Typography variant="h4" className="font-bold text-text-main mb-2 font-sans">
                            {t('forgot_password_title')}
                        </Typography>
                        <Typography variant="body1" className="text-text-secondary font-sans">
                            {activeStep === 0 && t('forgot_password_subtitle_step0')}
                            {activeStep === 1 && t('forgot_password_subtitle_step1')}
                            {activeStep === 2 && t('forgot_password_subtitle_step2')}
                        </Typography>
                    </div>

                    <div className="relative overflow-hidden min-h-[300px]">
                        <AnimatePresence mode="wait">

                            {/* STEP 0 */}
                            {activeStep === 0 && (
                                <motion.form key="step0" {...slideAnimation} onSubmit={emailForm.handleSubmit((data) => { setIdentifier(data.login_identifier); requestMutation.mutate(data); })} className="flex flex-col gap-5 pt-4">
                                    <TextField
                                        label={t('login_identifier_label')}
                                        fullWidth
                                        variant="outlined"
                                        {...emailForm.register('login_identifier', { required: t('validation_required') })}
                                        error={!!emailForm.formState.errors.login_identifier || requestMutation.isError}
                                        helperText={emailForm.formState.errors.login_identifier?.message || (requestMutation.error as any)?.response?.data?.message}
                                        disabled={requestMutation.isPending}
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start"><EmailOutlined className="text-text-secondary" /></InputAdornment>,
                                            className: "rounded-xl bg-surface"
                                        }}
                                    />
                                    <Button type="submit" variant="contained" size="large" fullWidth disabled={requestMutation.isPending} className="py-3.5 rounded-xl font-bold text-white shadow-lg" sx={{ backgroundColor: 'var(--color-primary)' }}>
                                        {requestMutation.isPending ? t('logging_in') : t('send_code_button')}
                                    </Button>
                                </motion.form>
                            )}

                            {/* STEP 1 */}
                            {activeStep === 1 && (
                                <motion.form key="step1" {...slideAnimation} onSubmit={otpForm.handleSubmit((d) => { setOtpCode(d.otp); verifyMutation.mutate({ login_identifier: identifier, otp: d.otp }) })} className="flex flex-col gap-5 pt-4">
                                    <div className="bg-blue-50 p-4 rounded-xl flex items-center gap-3 text-blue-700 mb-2">
                                        <MarkEmailRead />
                                        <Typography variant="body2">{t('email_sent_to')} <b>{identifier}</b></Typography>
                                    </div>
                                    <TextField
                                        placeholder={t('verify_code_placeholder')}
                                        fullWidth
                                        autoFocus
                                        {...otpForm.register('otp', { required: t('validation_required'), minLength: { value: 6, message: t('validation_code_length') } })}
                                        error={!!otpForm.formState.errors.otp || verifyMutation.isError}
                                        helperText={otpForm.formState.errors.otp?.message || (verifyMutation.error as any)?.response?.data?.message}
                                        disabled={verifyMutation.isPending}
                                        inputProps={{ style: { textAlign: 'center', letterSpacing: '0.5em', fontSize: '1.5rem', fontWeight: 'bold' }, maxLength: 6 }}
                                        InputProps={{ className: "rounded-xl bg-surface" }}
                                    />
                                    <Button type="submit" variant="contained" size="large" fullWidth disabled={verifyMutation.isPending} className="py-3.5 rounded-xl font-bold text-white shadow-lg" sx={{ backgroundColor: 'var(--color-primary)' }}>
                                        {verifyMutation.isPending ? t('verifying') : t('verify_code_button')}
                                    </Button>
                                    <Button color="inherit" onClick={() => setActiveStep(0)}>{t('change_email')}</Button>
                                </motion.form>
                            )}

                            {/* STEP 2: Password Reset */}
                            {activeStep === 2 && (
                                <motion.form key="step2" {...slideAnimation} onSubmit={resetForm.handleSubmit(onResetSubmit)} className="flex flex-col gap-5 pt-4">
                                    <div>
                                        <TextField
                                            label={t('new_password_label')}
                                            type={showPassword ? 'text' : 'password'}
                                            fullWidth
                                            {...resetForm.register('password', {
                                                required: t('validation_required'),
                                                minLength: { value: 8, message: t('validation_password_min') },
                                                onChange: (e) => setPassword(e.target.value)
                                            })}
                                            error={!!resetForm.formState.errors.password}
                                            helperText={resetForm.formState.errors.password?.message}
                                            InputProps={{
                                                className: "rounded-xl bg-surface",
                                                startAdornment: <InputAdornment position="start"><LockOutlined className="text-text-secondary" /></InputAdornment>,
                                                endAdornment: (<InputAdornment position="end"><IconButton onClick={() => setShowPassword(!showPassword)}>{showPassword ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment>)
                                            }}
                                        />

                                        {password && (
                                            <div className="mt-2 px-1">
                                                <div className="flex justify-between text-xs mb-1">
                                                    <span className="font-bold" style={{ color: `var(--color-${getStrengthColor()}-main)` }}>
                                                        {getStrengthLabel()}
                                                    </span>
                                                    <span>{Math.min((passwordScore / 5) * 100, 100)}%</span>
                                                </div>
                                                <LinearProgress variant="determinate" value={(passwordScore / 5) * 100} color={getStrengthColor()} className="rounded-full h-1.5" />
                                                <List dense className="mt-2">
                                                    {[
                                                        { regex: /.{8,}/, label: 'password_req_length' },
                                                        { regex: /[A-Z]/, label: 'password_req_upper' },
                                                        { regex: /[a-z]/, label: 'password_req_lower' },
                                                        { regex: /[0-9]/, label: 'password_req_number' },
                                                        { regex: /[^A-Za-z0-9]/, label: 'password_req_special' },
                                                    ].map((req, index) => (
                                                        <ListItem key={index} disablePadding className="py-0">
                                                            <ListItemIcon sx={{ minWidth: 24 }}>
                                                                {req.regex.test(password) ? <CheckCircle fontSize="small" color="success" /> : <Cancel fontSize="small" color="disabled" />}
                                                            </ListItemIcon>
                                                            <ListItemText primary={t(req.label)} primaryTypographyProps={{ variant: 'caption', color: req.regex.test(password) ? 'text.primary' : 'text.secondary' }} />
                                                        </ListItem>
                                                    ))}
                                                </List>
                                            </div>
                                        )}
                                    </div>

                                    <TextField
                                        label={t('confirm_password_label')}
                                        type={showPassword ? 'text' : 'password'}
                                        fullWidth
                                        {...resetForm.register('password_confirmation', {
                                            required: t('validation_required'),
                                            validate: (val, all) => val === all.password || t('validation_password_mismatch')
                                        })}
                                        error={!!resetForm.formState.errors.password_confirmation || resetMutation.isError}
                                        helperText={resetForm.formState.errors.password_confirmation?.message || (resetMutation.error as any)?.response?.data?.message}
                                        InputProps={{ className: "rounded-xl bg-surface" }}
                                    />

                                    <Button
                                        type="submit"
                                        variant="contained"
                                        size="large"
                                        fullWidth
                                        // تم إزالة شرط تعطيل الزر بناءً على قوة الكلمة
                                        disabled={resetMutation.isPending}
                                        className="py-3.5 rounded-xl font-bold text-white shadow-lg"
                                        sx={{ backgroundColor: 'var(--color-primary)' }}
                                    >
                                        {resetMutation.isPending ? t('logging_in') : t('reset_password_button')}
                                    </Button>
                                </motion.form>
                            )}
                        </AnimatePresence>
                    </div>

                    <div className="mt-6 text-center">
                        <Link to="/login" className="text-sm font-medium text-text-secondary hover:text-primary flex items-center justify-center gap-2">
                            <ArrowBack className="rtl:rotate-180" fontSize="small" />
                            {t('back_button')}
                        </Link>
                    </div>
                </div>
            </div>

            {/* Left Section: Image */}
            <div className="hidden lg:flex w-1/2 bg-black relative justify-center items-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-secondary/20 to-primary/40 z-10" />
                <img src="https://images.unsplash.com/photo-1633265486064-086b219458ec?q=80&w=2070&auto=format&fit=crop" alt="Security" className="absolute inset-0 w-full h-full object-cover opacity-50 grayscale" />
            </div>

            {/* Weak Password Warning Dialog */}
            <Dialog
                open={showWeakPasswordDialog}
                onClose={() => setShowWeakPasswordDialog(false)}
                aria-labelledby="alert-dialog-title"
                aria-describedby="alert-dialog-description"
                PaperProps={{ className: "rounded-xl p-2" }}
            >
                <DialogTitle id="alert-dialog-title" className="flex items-center gap-2 text-orange-600">
                    <WarningAmberRounded /> {t('weak_password_title')}
                </DialogTitle>
                <DialogContent>
                    <DialogContentText id="alert-dialog-description">
                        {t('weak_password_msg')}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setShowWeakPasswordDialog(false)} color="inherit">
                        {t('cancel')}
                    </Button>
                    <Button onClick={handleConfirmWeakPassword} color="warning" variant="contained" autoFocus>
                        {t('confirm_anyway')}
                    </Button>
                </DialogActions>
            </Dialog>

        </div>
    );
};