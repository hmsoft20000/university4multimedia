import { useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TextField, Button, Typography, InputAdornment, IconButton, Link, Box } from '@mui/material';
import { useAuthLogin } from '../api/authApi';
import type { LoginCredentials } from '../types';
import { ArrowBack, EmailOutlined, LockOutlined, Visibility, VisibilityOff, Security } from '@mui/icons-material';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const LoginPage = () => {
    const { t } = useTranslation();
    const { step, twoFaType, tempUserId, login, verify } = useAuthLogin();
    const [showPassword, setShowPassword] = useState(false);

    const loginForm = useForm<LoginCredentials>();
    const codeForm = useForm<{ code: string }>();

    const onLoginSubmit = (data: LoginCredentials) => login.mutate(data);
    const onCodeSubmit = (data: { code: string }) => {
        if (tempUserId) verify.mutate({ user_id: tempUserId, code: data.code });
    };

    const slideAnimation = {
        initial: { opacity: 0, x: 20 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -20 },
        transition: { duration: 0.3 }
    };

    return (
        // استخدام bg-background (المتغير من config)
        <div className="min-h-screen flex w-full bg-background overflow-hidden">

            {/* القسم الأيمن */}
            <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-8 lg:p-16 relative z-10">
                <div className="w-full max-w-md">
                    {/* Header */}
                    <div className="mb-10 text-center lg:text-start">
                        <div className="inline-block p-3 rounded-2xl bg-surface text-primary mb-6">
                            <Security fontSize="large" />
                        </div>
                        <Typography variant="h4" className="font-bold text-text-main mb-3 font-sans">
                            {t('welcome_back')} 👋
                        </Typography>
                        <Typography variant="body1" className="text-text-secondary font-sans">
                            {step === 'credentials' ? t('login_subtitle') : t('2fa_subtitle')}
                        </Typography>
                    </div>

                    {/* Error Alert */}
                    <AnimatePresence>
                        {(login.error || verify.error) && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mb-6 p-4 rounded-lg bg-red-50 border border-red-100 text-red-600 text-sm flex items-center gap-2"
                            >
                                <span>⚠️</span>
                                {((login.error || verify.error) as any)?.response?.data?.message || t('error_generic')}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="relative overflow-hidden min-h-[300px]">
                        <AnimatePresence mode="wait">
                            {/* STEP 1 */}
                            {step === 'credentials' && (
                                <motion.form
                                    key="login-form"
                                    {...slideAnimation}
                                    onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                                    className="flex flex-col gap-5 pt-4"
                                >
                                    <TextField
                                        label={t('login_identifier_label')}
                                        placeholder={t('login_identifier_placeholder')}
                                        fullWidth
                                        variant="outlined"
                                        {...loginForm.register('login_identifier', { required: t('validation_required') })}
                                        error={!!loginForm.formState.errors.login_identifier}
                                        helperText={loginForm.formState.errors.login_identifier?.message}
                                        disabled={login.isPending}
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start"><EmailOutlined className="text-text-secondary" /></InputAdornment>,
                                            className: "rounded-xl bg-surface hover:bg-opacity-80 transition-colors"
                                        }}
                                        sx={{ '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--color-surface)' } }}
                                    />

                                    <TextField
                                        label={t('password_label')}
                                        type={showPassword ? 'text' : 'password'}
                                        fullWidth
                                        variant="outlined"
                                        {...loginForm.register('password', { required: t('validation_password_required') })}
                                        error={!!loginForm.formState.errors.password}
                                        helperText={loginForm.formState.errors.password?.message}
                                        disabled={login.isPending}
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start"><LockOutlined className="text-text-secondary" /></InputAdornment>,
                                            endAdornment: (
                                                <InputAdornment position="end">
                                                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                                                        {showPassword ? <VisibilityOff /> : <Visibility />}
                                                    </IconButton>
                                                </InputAdornment>
                                            ),
                                            className: "rounded-xl bg-surface hover:bg-opacity-80 transition-colors"
                                        }}
                                        sx={{ '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--color-surface)' } }}
                                    />

                                    <div className="flex justify-end">
                                        <Link href="/forgot-password" underline="hover" className="text-sm font-medium text-primary">
                                            {t('forgot_password')}
                                        </Link>
                                    </div>

                                    <Button
                                        type="submit"
                                        variant="contained"
                                        size="large"
                                        fullWidth
                                        disabled={login.isPending}
                                        className="py-3.5 rounded-xl font-bold text-lg shadow-lg normal-case text-white"
                                        // استخدام المتغيرات هنا للتحكم الكامل
                                        sx={{
                                            backgroundColor: 'var(--color-primary)',
                                            '&:hover': { backgroundColor: 'var(--color-primary-hover)' }
                                        }}
                                    >
                                        {login.isPending ? t('logging_in') : t('login_button')}
                                    </Button>



                                    {/* === الجزء المضاف: رابط تسجيل الشركة === */}
                                    <Box sx={{ mt: 4, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            {t('dont_have_account')}{' '}
                                            <Button
                                                component={RouterLink}
                                                to="/register-company"
                                                sx={{ fontWeight: 'bold', textTransform: 'none' }}
                                            >
                                                {t('link_register_company')}
                                            </Button>
                                        </Typography>
                                    </Box>
                                </motion.form>
                            )}

                            {/* STEP 2 */}
                            {step === 'verification' && (
                                <motion.form
                                    key="2fa-form"
                                    {...slideAnimation}
                                    onSubmit={codeForm.handleSubmit(onCodeSubmit)}
                                    className="flex flex-col gap-6"
                                >
                                    <div className="bg-surface p-6 rounded-2xl border border-gray-100 text-center">
                                        <Typography variant="h6" className="font-bold text-text-main mb-1">
                                            {t('2fa_title')}
                                        </Typography>
                                        <Typography variant="body2" className="text-text-secondary">
                                            {twoFaType === 'email' ? t('2fa_email_hint') : t('2fa_app_hint')}
                                        </Typography>
                                    </div>

                                    <TextField
                                        placeholder={t('verify_code_placeholder')}
                                        fullWidth
                                        autoFocus
                                        variant="outlined"
                                        {...codeForm.register('code', { required: t('validation_required'), minLength: { value: 6, message: t('validation_code_length') } })}
                                        error={!!codeForm.formState.errors.code}
                                        helperText={codeForm.formState.errors.code?.message}
                                        disabled={verify.isPending}
                                        inputProps={{
                                            style: { textAlign: 'center', letterSpacing: '0.5em', fontSize: '1.5rem', fontWeight: 'bold' },
                                            maxLength: 6
                                        }}
                                        InputProps={{ className: "rounded-xl bg-surface" }}
                                    />

                                    <Button
                                        type="submit"
                                        variant="contained"
                                        size="large"
                                        fullWidth
                                        disabled={verify.isPending}
                                        className="py-3.5 rounded-xl font-bold shadow-lg text-white"
                                        sx={{
                                            backgroundColor: 'var(--color-primary)',
                                            '&:hover': { backgroundColor: 'var(--color-primary-hover)' }
                                        }}
                                    >
                                        {verify.isPending ? t('verifying') : t('verify_button')}
                                    </Button>

                                    <Button
                                        color="inherit"
                                        onClick={() => window.location.reload()}
                                        startIcon={<ArrowBack className="rtl:rotate-180" />}
                                        className="text-text-secondary hover:text-text-main"
                                    >
                                        {t('back_button')}
                                    </Button>
                                </motion.form>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                <div className="absolute bottom-6 text-center text-xs text-text-secondary">
                    © {new Date().getFullYear()} {t('app_name')}. {t('copyrights')}
                </div>
            </div>

            {/* القسم الأيسر: الصورة (يمكنك أيضاً وضع لون الخلفية من المتغيرات) */}
            <div className="hidden lg:flex w-1/2 bg-black relative justify-center items-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/30 to-black/80 z-10" />
                <img
                    src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1632&q=80"
                    alt="Support Team"
                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                />

                <div className="relative z-20 text-white p-12 max-w-lg">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.8 }}
                    >
                        <Typography variant="h3" className="font-bold mb-6 font-sans leading-tight">
                            {t('slogan_title')} <br />
                            <span className="text-primary">{t('slogan_highlight')}</span>
                        </Typography>
                        <Typography variant="h6" className="text-gray-300 font-light font-sans leading-relaxed">
                            {t('slogan_desc')}
                        </Typography>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};