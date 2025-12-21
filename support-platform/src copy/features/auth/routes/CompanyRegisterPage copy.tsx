import { useState, useMemo, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    TextField, Button, Typography, InputAdornment, IconButton, Link,
    Dialog, DialogTitle, DialogContent, DialogActions, Alert, Tooltip
} from '@mui/material';
import {
    Business, Person, EmailOutlined,
    Smartphone, CheckCircleOutline, ArrowBack, LockOutlined,
    Visibility, VisibilityOff, WarningAmber, ContentCopy,
    Lock
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';

import { type CompanyRegisterInputs, useSubmitCompanyRequest } from '../api/authApi';

export const CompanyRegisterPage = () => {
    const { t } = useTranslation();
    const [isSuccess, setIsSuccess] = useState(false);
    const [reqNumber, setReqNumber] = useState(''); // لتخزين رقم الطلب وعرضه

    // States for Password Visibility
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // State for Weak Password Warning Dialog
    const [isWeakPasswordDialogOpen, setIsWeakPasswordDialogOpen] = useState(false);
    const [pendingData, setPendingData] = useState<CompanyRegisterInputs | null>(null);

    // Copy State
    const [copied, setCopied] = useState(false);

    const [hasCopied, setHasCopied] = useState(false);

    // API Mutation
    const submitMutation = useSubmitCompanyRequest();

    // Form Handling
    const { control, handleSubmit, watch, formState: { errors } } = useForm<CompanyRegisterInputs>({
        defaultValues: {
            company_name: '',
            contact_first_name: '', contact_last_name: '', contact_email: '', contact_mobile: '', note: '',
            password: '', password_confirmation: ''
        }
    });

    const passwordValue = watch('password');

    // --- منطق حساب قوة كلمة المرور (PasswordStrength) ---
    const passwordStrength = useMemo(() => {
        if (!passwordValue) return 0;
        let score = 0;
        if (passwordValue.length >= 8) score += 1;
        if (/[A-Z]/.test(passwordValue)) score += 1;
        if (/[0-9]/.test(passwordValue)) score += 1;
        if (/[^A-Za-z0-9]/.test(passwordValue)) score += 1;
        return score;
    }, [passwordValue]);


    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            // إذا كنا في صفحة النجاح، ولم يقم المستخدم بالنسخ بعد
            if (isSuccess && !hasCopied) {
                e.preventDefault();
                // هذه الخاصية تطلب من المتصفح إظهار رسالة التحذير
                e.returnValue = '';
                return '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        // تنظيف الحدث عند الخروج
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [isSuccess, hasCopied]);


    const getStrengthColor = (score: number) => {
        if (score === 0) return 'bg-gray-200';
        if (score <= 2) return 'bg-red-500';
        if (score === 3) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    const getStrengthLabel = (score: number) => {
        if (score === 0) return '';
        if (score <= 2) return t('strength_weak');
        if (score === 3) return t('strength_medium');
        return t('strength_strong');
    };

    // --- معالجة الإرسال ---
    const processSubmission = (data: CompanyRegisterInputs) => {
        submitMutation.mutate(data, {
            onSuccess: (response) => {
                // 1. جلب رقم المرجع من رد الـ API
                // نفترض أن الباك اند يعيد { ref_number: "#REQ-XXXX" }
                // إذا لم يكن يعيده، نستخدم النص الافتراضي أو المولد محلياً كحل مؤقت
                const apiRefNumber = response.data?.code ?? '';

                setReqNumber(apiRefNumber);
                setIsSuccess(true);
                setIsWeakPasswordDialogOpen(false);
                setHasCopied(false);
                window.scrollTo(0, 0);
            },
            onError: (error: any) => {
                // معالجة الأخطاء (اختياري)
                // يمكن عرض رسالة خطأ باستخدام snackbar أو alert
                console.error("Registration failed:", error);

                // مثال: إذا كان الخطأ validation من لارافيل
                // if (error.response?.data?.errors) { ... }
            }
        });
    };

    const onSubmit = (data: CompanyRegisterInputs) => {
        // التحقق من قوة كلمة المرور قبل الإرسال
        // إذا كانت القوة 2 أو أقل (ضعيفة)، نظهر التحذير
        if (passwordStrength <= 2) {
            setPendingData(data); // حفظ البيانات مؤقتاً
            setIsWeakPasswordDialogOpen(true); // فتح التحذير
        } else {
            // كلمة المرور قوية، إرسال مباشر
            processSubmission(data);
        }
    };

    const handleConfirmWeakPassword = () => {
        if (pendingData) {
            processSubmission(pendingData);
        }
    };

    // نسخ رقم الطلب
    const handleCopyReqNumber = () => {
        navigator.clipboard.writeText(reqNumber);
        setCopied(true);
        setHasCopied(true); // <--- المستخدم قام بالنسخ الآن، اسمح له بالمغادرة
        setTimeout(() => setCopied(false), 2000);
    };

    // Animation & Styles
    const slideAnimation = {
        initial: { opacity: 0, x: 20 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -20 },
        transition: { duration: 0.3 }
    };

    const inputPropsStyle = {
        className: "rounded-xl bg-surface hover:bg-opacity-80 transition-colors"
    };
    const sxStyle = {
        '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--color-surface)' }
    };

    return (
        <div className="min-h-screen flex w-full bg-background overflow-hidden">

            {/* القسم الأيمن (النموذج) */}
            <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 lg:p-12 relative z-10 overflow-y-auto">
                <div className="w-full max-w-lg my-auto">

                    {!isSuccess && (
                        <div className="mb-8 text-center lg:text-start">
                            <div className="inline-block p-3 rounded-2xl bg-surface text-primary mb-4">
                                <Business fontSize="large" />
                            </div>
                            <Typography variant="h4" className="font-bold text-text-main mb-2 font-sans">
                                {t('register_page_title')}
                            </Typography>
                            <Typography variant="body1" className="text-text-secondary font-sans">
                                {t('register_page_subtitle')}
                            </Typography>
                        </div>
                    )}

                    {submitMutation.isError && (
                        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                            {(submitMutation.error as any)?.response?.data?.message || t('error_generic') || "حدث خطأ أثناء إرسال الطلب"}
                        </Alert>
                    )}

                    <div className="relative">
                        <AnimatePresence mode="wait">

                            {/* === FORM STATE === */}
                            {!isSuccess && (
                                <motion.form
                                    key="register-form"
                                    {...slideAnimation}
                                    onSubmit={handleSubmit(onSubmit)}
                                    className="flex flex-col gap-4"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                        {/* بيانات الشركة ... (كما هي) */}
                                        <div className="md:col-span-2">
                                            <Typography variant="subtitle2" className="text-primary font-bold uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
                                                {t('sec_company_info')}
                                            </Typography>
                                        </div>

                                        <div className="md:col-span-2">
                                            <Controller
                                                name="company_name" control={control} rules={{ required: t('validation_required') }}
                                                render={({ field }) => (
                                                    <TextField {...field} label={t('label_company_name')} fullWidth variant="outlined" error={!!errors.company_name} helperText={errors.company_name?.message} InputProps={{ startAdornment: <InputAdornment position="start"><Business className="text-text-secondary" /></InputAdornment>, ...inputPropsStyle }} sx={sxStyle} />
                                                )}
                                            />
                                        </div>

                                        {/* بيانات المسؤول ... (كما هي) */}
                                        <div className="md:col-span-2 mt-2">
                                            <Typography variant="subtitle2" className="text-primary font-bold uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
                                                {t('sec_admin_info')}
                                            </Typography>
                                        </div>
                                        <Controller name="contact_first_name" control={control} rules={{ required: t('validation_required') }} render={({ field }) => (<TextField {...field} label={t('label_first_name')} fullWidth variant="outlined" error={!!errors.contact_first_name} helperText={errors.contact_first_name?.message} InputProps={{ startAdornment: <InputAdornment position="start"><Person className="text-text-secondary" /></InputAdornment>, ...inputPropsStyle }} sx={sxStyle} />)} />
                                        <Controller name="contact_last_name" control={control} rules={{ required: t('validation_required') }} render={({ field }) => (<TextField {...field} label={t('label_last_name')} fullWidth variant="outlined" error={!!errors.contact_last_name} helperText={errors.contact_last_name?.message} InputProps={{ startAdornment: <InputAdornment position="start"><Person className="text-text-secondary" /></InputAdornment>, ...inputPropsStyle }} sx={sxStyle} />)} />
                                        <div className="md:col-span-2"> <Controller name="contact_email" control={control} rules={{ required: t('validation_required'), pattern: { value: /^\S+@\S+$/i, message: t('validation_email_invalid') } }} render={({ field }) => (<TextField {...field} label={t('label_email_official')} fullWidth variant="outlined" type="email" error={!!errors.contact_email} helperText={errors.contact_email?.message} InputProps={{ startAdornment: <InputAdornment position="start"><EmailOutlined className="text-text-secondary" /></InputAdornment>, ...inputPropsStyle }} sx={sxStyle} />)} /> </div>
                                        <div className="md:col-span-2"> <Controller name="contact_mobile" control={control} rules={{ required: t('validation_required') }} render={({ field }) => (<TextField {...field} label={t('label_mobile_personal')} fullWidth variant="outlined" error={!!errors.contact_mobile} helperText={errors.contact_mobile?.message} InputProps={{ startAdornment: <InputAdornment position="start"><Smartphone className="text-text-secondary" /></InputAdornment>, ...inputPropsStyle }} sx={sxStyle} />)} /> </div>

                                        {/* --- كلمات المرور والأمان --- */}
                                        <div className="md:col-span-2 mt-2">
                                            <Typography variant="subtitle2" className="text-primary font-bold uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
                                                {t('sec_security')}
                                            </Typography>
                                        </div>

                                        {/* كلمة المرور */}
                                        <div className="md:col-span-2">
                                            <Controller
                                                name="password"
                                                control={control}
                                                // إزالة التحقق الصارم من القوة هنا، نكتفي بالطول الأدنى فقط
                                                rules={{ required: t('validation_required'), minLength: { value: 8, message: t('validation_password_min') } }}
                                                render={({ field }) => (
                                                    <div className="flex flex-col gap-1">
                                                        <TextField
                                                            {...field}
                                                            label={t('label_password')}
                                                            type={showPassword ? 'text' : 'password'}
                                                            fullWidth
                                                            variant="outlined"
                                                            error={!!errors.password}
                                                            helperText={errors.password?.message}
                                                            InputProps={{
                                                                startAdornment: <InputAdornment position="start"><LockOutlined className="text-text-secondary" /></InputAdornment>,
                                                                endAdornment: (
                                                                    <InputAdornment position="end">
                                                                        <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                                                                            {showPassword ? <VisibilityOff /> : <Visibility />}
                                                                        </IconButton>
                                                                    </InputAdornment>
                                                                ),
                                                                ...inputPropsStyle
                                                            }}
                                                            sx={sxStyle}
                                                        />

                                                        {passwordValue && (
                                                            <div className="px-1 mt-1">
                                                                <div className="flex gap-1 h-1 mb-1">
                                                                    {[1, 2, 3, 4].map((level) => (
                                                                        <div
                                                                            key={level}
                                                                            className={`flex-1 rounded-full transition-all duration-300 ${passwordStrength >= level ? getStrengthColor(passwordStrength) : 'bg-gray-200'
                                                                                }`}
                                                                        />
                                                                    ))}
                                                                </div>
                                                                <div className="flex justify-between items-center text-xs">
                                                                    <span className="text-text-secondary">{t('password_strength')}:</span>
                                                                    <span className={`font-bold ${getStrengthColor(passwordStrength).replace('bg-', 'text-')}`}>
                                                                        {getStrengthLabel(passwordStrength)}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            />
                                        </div>

                                        <div className="md:col-span-2">
                                            <Controller
                                                name="password_confirmation"
                                                control={control}
                                                rules={{
                                                    required: t('validation_required'),
                                                    validate: (val) => val === passwordValue || t('validation_password_mismatch')
                                                }}
                                                render={({ field }) => (
                                                    <TextField
                                                        {...field} label={t('label_password_confirmation')} type={showConfirmPassword ? 'text' : 'password'} fullWidth variant="outlined"
                                                        error={!!errors.password_confirmation} helperText={errors.password_confirmation?.message}
                                                        InputProps={{
                                                            startAdornment: <InputAdornment position="start"><LockOutlined className="text-text-secondary" /></InputAdornment>,
                                                            endAdornment: (
                                                                <InputAdornment position="end">
                                                                    <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end">
                                                                        {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                                                                    </IconButton>
                                                                </InputAdornment>
                                                            ),
                                                            ...inputPropsStyle
                                                        }}
                                                        sx={sxStyle}
                                                    />
                                                )}
                                            />
                                        </div>
                                    </div>

                                    <Button
                                        type="submit"
                                        variant="contained"
                                        size="large"
                                        fullWidth
                                        disabled={submitMutation.isPending}
                                        className="py-3.5 mt-2 rounded-xl font-bold text-lg shadow-lg normal-case text-white"
                                        sx={{ backgroundColor: 'var(--color-primary)', '&:hover': { backgroundColor: 'var(--color-primary-hover)' } }}
                                    >
                                        {submitMutation.isPending ? t('sending_request') : t('btn_submit_request')}
                                    </Button>

                                    <div className="text-center mt-4">
                                        <Typography variant="body2" color="text.secondary">
                                            {t('have_account_question')}{' '}
                                            <Link component={RouterLink} to="/auth/login" underline="hover" className="font-bold text-primary">
                                                {t('link_login_here')}
                                            </Link>
                                        </Typography>
                                    </div>
                                </motion.form>
                            )}

                            {/* === SUCCESS STATE (تم التعديل) === */}
                            {isSuccess && (
                                <motion.div
                                    key="success-message"
                                    {...slideAnimation}
                                    className="flex flex-col items-center justify-center text-center py-10 gap-3"
                                >
                                    <div className="bg-green-50 p-6 rounded-full mb-6 animate-bounce-in">
                                        <CheckCircleOutline className="text-green-500" sx={{ fontSize: 80 }} />
                                    </div>

                                    <Typography variant="h4" className="font-bold text-text-main mb-4">
                                        {t('register_success_title')}
                                    </Typography>


                                    {/* رسالة التأكيد على حفظ الرقم */}
                                    <Alert severity="info" className="mb-6 w-full text-start" sx={{ borderRadius: '12px' }}>
                                        <Typography variant="body2" fontWeight="bold">
                                            {t('important_note')}:
                                        </Typography>
                                        <Typography variant="body2">
                                            {t('register_save_ref_msg')}
                                        </Typography>
                                    </Alert>


                                    {!hasCopied && (
                                        <Alert severity="error" className="mb-4 w-full animate-pulse" sx={{ borderRadius: '12px' }}>
                                            {t('warning_copy_required') || 'يجب نسخ رقم الطلب أدناه قبل المغادرة!'}
                                        </Alert>
                                    )}

                                    <div className="bg-surface p-6 rounded-2xl border-2 border-dashed border-primary mb-8 w-full relative">
                                        <Typography variant="caption" className="block text-text-secondary mb-2 uppercase tracking-widest font-bold">
                                            {t('register_ref_number')}
                                        </Typography>

                                        <div className="flex items-center justify-center gap-2">
                                            <Typography variant="h5" className="font-mono font-bold text-primary tracking-wider select-all">
                                                {reqNumber}
                                            </Typography>
                                            <Tooltip title={copied ? t('msg_copied') : t('action_copy')}>
                                                <IconButton
                                                    onClick={handleCopyReqNumber}
                                                    size="small"
                                                    color={hasCopied ? "primary" : "error"}
                                                    className={!hasCopied ? "animate-bounce" : ""}
                                                >
                                                    {copied ? <CheckCircleOutline fontSize="small" /> : <ContentCopy fontSize="small" />}
                                                </IconButton>
                                            </Tooltip>
                                        </div>
                                    </div>

                                    <Typography variant="body1" className="text-text-secondary mb-6 leading-relaxed max-w-md">
                                        {t('register_success_message')}
                                    </Typography>

                                    <Tooltip title={!hasCopied ? "يجب نسخ رقم الطلب أولاً" : ""}>
                                        <span> {/* Span مطلوب لتفعيل التلميح عندما يكون الزر معطلاً */}
                                            <Button
                                                component={RouterLink}
                                                to="/auth/login"
                                                variant="contained"
                                                size="large"
                                                fullWidth
                                                disabled={!hasCopied} // <--- تعطيل الزر
                                                startIcon={!hasCopied ? <Lock fontSize="small" /> : <ArrowBack className="rtl:rotate-180" />}
                                                className="py-3.5 rounded-xl font-bold shadow-lg normal-case text-white transition-all"
                                                sx={{
                                                    backgroundColor: !hasCopied ? 'gray' : 'var(--color-primary)',
                                                    '&:hover': { backgroundColor: !hasCopied ? 'gray' : 'var(--color-primary-hover)' }
                                                }}
                                            >
                                                {t('btn_back_to_login')}
                                            </Button>
                                        </span>
                                    </Tooltip>
                                </motion.div>
                            )}

                        </AnimatePresence>
                    </div>
                </div>

                <div className="mt-8 text-center text-xs text-text-secondary">
                    © {new Date().getFullYear()} {t('app_name')}. {t('copyrights')}
                </div>
            </div>

            {/* القسم الأيسر: الصورة (كما هو) */}
            <div className="hidden lg:flex w-1/2 bg-black relative justify-center items-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tl from-primary/40 to-black/90 z-10" />
                <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80" alt="Office" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                <div className="relative z-20 text-white p-12 max-w-lg">
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}>
                        <Typography variant="h3" className="font-bold mb-6 font-sans leading-tight">
                            {t('register_slogan_title')} <br /> <span className="text-primary">{t('register_slogan_highlight')}</span>
                        </Typography>
                        <Typography variant="h6" className="text-gray-300 font-light font-sans leading-relaxed"> {t('register_slogan_desc')} </Typography>
                    </motion.div>
                </div>
            </div>

            {/* === Weak Password Warning Dialog === */}
            <Dialog
                open={isWeakPasswordDialogOpen}
                onClose={() => setIsWeakPasswordDialogOpen(false)}
                PaperProps={{ sx: { borderRadius: '16px', padding: 1 } }}
            >
                <DialogTitle className="flex items-center gap-2 text-orange-600">
                    <WarningAmber fontSize="large" />
                    <Typography variant="h6" fontWeight="bold">
                        {t('title_weak_password')}
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" className="text-gray-700">
                        {t('desc_weak_password_warning')}
                    </Typography>
                    <Typography variant="body2" className="text-gray-500 mt-2">
                        {t('desc_weak_password_advice')}
                    </Typography>
                </DialogContent>
                <DialogActions className="p-3">
                    <Button
                        onClick={() => setIsWeakPasswordDialogOpen(false)}
                        variant="outlined" color="inherit"
                        className="rounded-lg"
                    >
                        {t('btn_edit_password')}
                    </Button>
                    <Button
                        onClick={handleConfirmWeakPassword}
                        variant="contained" color="warning"
                        className="rounded-lg font-bold shadow-none"
                    >
                        {t('btn_submit_anyway')}
                    </Button>
                </DialogActions>
            </Dialog>

        </div>
    );
};