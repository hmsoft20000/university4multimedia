import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button,
    Typography, Box, RadioGroup, FormControlLabel, Radio,
    Alert, IconButton
} from '@mui/material';
import {
    Close, Email, PhoneIphone, ArrowBack
} from '@mui/icons-material';
import { LoadingButton } from '@mui/lab';
import { 
    useEnableTotp, 
    useEnableEmail, 
    useConfirmTotp, 
    useConfirmEmail 
} from '../../auth/api/authApi';
import { OtpInput } from '@/components/ui/OtpInput';

interface TwoFactorSetupDialogProps {
    open: boolean;
    onClose: () => void;
}

type Step = 'select_method' | 'verify_totp' | 'verify_email';
type Method = 'totp' | 'email';

export const TwoFactorSetupDialog = ({ open, onClose }: TwoFactorSetupDialogProps) => {
    const { t } = useTranslation();

    // State
    const [step, setStep] = useState<Step>('select_method');
    const [selectedMethod, setSelectedMethod] = useState<Method>('totp');
    const [otpCode, setOtpCode] = useState('');
    const [qrData, setQrData] = useState<{ secret: string; url: string; image: string } | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Mutations
    const enableTotpMutation = useEnableTotp();
    const enableEmailMutation = useEnableEmail();
    const confirmTotpMutation = useConfirmTotp();
    const confirmEmailMutation = useConfirmEmail();

    // --- دالة إغلاق مخصصة لإعادة ضبط الحالة ---
    const handleCloseInternal = () => {
        // إعادة تعيين جميع القيم للافتراضي
        setStep('select_method');
        setSelectedMethod('totp');
        setOtpCode('');
        setQrData(null);
        setError(null);

        // استدعاء دالة الإغلاق القادمة من الأب
        onClose();
    };

    // معالجة محاولة الإغلاق من الـ Dialog نفسه
    const handleDialogClose = (event: {}, reason: "backdropClick" | "escapeKeyDown") => {
        // إذا كان السبب النقر في الخارج، لا تغلق
        if (reason === 'backdropClick') return;

        // غير ذلك (مثل زر ESC)، أغلق مع إعادة الضبط
        handleCloseInternal();
    };

    // Handlers
    const handleNext = () => {
        setError(null);
        setOtpCode('');

        if (step === 'select_method') {
            if (selectedMethod === 'totp') {
                enableTotpMutation.mutate(undefined, {
                    onSuccess: (data) => {
                        setQrData({ secret: data.secret, url: data.qr_code_url, image: data.qr_image });
                        setStep('verify_totp');
                    },
                    onError: () => setError('Failed to generate QR Code')
                });
            } else {
                enableEmailMutation.mutate(undefined, {
                    onSuccess: () => setStep('verify_email'),
                    onError: () => setError('Failed to send email')
                });
            }
        }
    };

    const handleVerify = () => {
        setError(null);
        
        if (selectedMethod === 'totp') {
            if (!qrData?.secret) return;
            
            confirmTotpMutation.mutate(
                { secret: qrData.secret, code: otpCode },
                {
                    onSuccess: () => {
                        handleCloseInternal();
                    },
                    onError: () => setError(t('error_invalid_code'))
                }
            );
        } else {
            confirmEmailMutation.mutate(
                { code: otpCode },
                {
                    onSuccess: () => {
                        handleCloseInternal();
                    },
                    onError: () => setError(t('error_invalid_code'))
                }
            );
        }
    };

    const handleBack = () => {
        setError(null);
        setStep('select_method');
        setOtpCode('');
    };

    // إعادة ضبط الحالة عند فتح النافذة (كإجراء احترازي إضافي)
    useEffect(() => {
        if (open) {
            setStep('select_method');
            setSelectedMethod('totp');
            setOtpCode('');
            setError(null);
        }
    }, [open]);

    const isLoading = enableTotpMutation.isPending || enableEmailMutation.isPending || confirmTotpMutation.isPending || confirmEmailMutation.isPending;

    return (
        <Dialog
            open={open}
            // نربط دالة الإغلاق المعدلة هنا
            onClose={handleDialogClose}
            disableEscapeKeyDown={false} // نسمح بالإغلاق عبر زر ESC (اختياري)
            maxWidth="xs"
            fullWidth
            PaperProps={{ sx: { borderRadius: '16px', bgcolor: 'var(--color-bg-paper)' } }}
        >
            <DialogTitle sx={{ borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: 1 }}>
                {step !== 'select_method' && (
                    <IconButton size="small" onClick={handleBack}><ArrowBack /></IconButton>
                )}
                <Typography variant="h6" className="font-bold text-text-main flex-1">
                    {t('setup_2fa_title')}
                </Typography>
                {/* نستخدم دالة إعادة الضبط عند الضغط على X */}
                <IconButton size="small" onClick={handleCloseInternal}><Close /></IconButton>
            </DialogTitle>

            <DialogContent sx={{ py: 3 }}>

                {/* Step 1: Select Method */}
                {step === 'select_method' && (
                    <div className="flex flex-col gap-4">
                        <Typography variant="body2" className="text-text-secondary">
                            {t('setup_2fa_desc')}
                        </Typography>

                        <RadioGroup
                            value={selectedMethod}
                            onChange={(e) => setSelectedMethod(e.target.value as Method)}
                            className="flex flex-col gap-3"
                        >
                            <Box
                                sx={{
                                    border: `1px solid ${selectedMethod === 'totp' ? 'var(--color-primary)' : 'var(--color-border)'}`,
                                    bgcolor: selectedMethod === 'totp' ? 'var(--color-bg-main)' : 'transparent',
                                    borderRadius: '12px', p: 2, cursor: 'pointer'
                                }}
                                onClick={() => setSelectedMethod('totp')}
                            >
                                <FormControlLabel
                                    value="totp"
                                    control={<Radio />}
                                    label={
                                        <Box className="flex items-center gap-3">
                                            <PhoneIphone className="text-primary" />
                                            <Box>
                                                <Typography variant="subtitle2" className="font-bold text-text-main">Authenticator App</Typography>
                                                <Typography variant="caption" className="text-text-secondary">Google Auth, Authy, etc.</Typography>
                                            </Box>
                                        </Box>
                                    }
                                />
                            </Box>

                            <Box
                                sx={{
                                    border: `1px solid ${selectedMethod === 'email' ? 'var(--color-primary)' : 'var(--color-border)'}`,
                                    bgcolor: selectedMethod === 'email' ? 'var(--color-bg-main)' : 'transparent',
                                    borderRadius: '12px', p: 2, cursor: 'pointer'
                                }}
                                onClick={() => setSelectedMethod('email')}
                            >
                                <FormControlLabel
                                    value="email"
                                    control={<Radio />}
                                    label={
                                        <Box className="flex items-center gap-3">
                                            <Email className="text-primary" />
                                            <Box>
                                                <Typography variant="subtitle2" className="font-bold text-text-main">Email Address</Typography>
                                                <Typography variant="caption" className="text-text-secondary">Send code to your email</Typography>
                                            </Box>
                                        </Box>
                                    }
                                />
                            </Box>
                        </RadioGroup>
                    </div>
                )}

                {/* Step 2: Verify TOTP */}
                {step === 'verify_totp' && qrData && (
                    <div className="flex flex-col items-center gap-6 text-center">
                        <Box className="p-3 bg-white rounded-xl border border-border">
                            {/* Prefer image if available, otherwise url (which might be the image url or data URI) */}
                             <img src={qrData.image || qrData.url} alt="QR Code" className="w-40 h-40 mix-blend-multiply" />
                        </Box>

                        <div className="space-y-1 w-full">
                            <Typography variant="body2" className="text-text-secondary">
                                {t('scan_qr_desc')}
                            </Typography>
                            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                                <OtpInput value={otpCode} onChange={setOtpCode} />
                            </Box>
                        </div>
                    </div>
                )}

                {/* Step 2: Verify Email */}
                {step === 'verify_email' && (
                    <div className="flex flex-col items-center gap-4 text-center py-4">
                        <Box className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center text-primary mb-2">
                            <Email fontSize="large" />
                        </Box>

                        <div className="w-full">
                            <Typography variant="body1" className="font-bold text-text-main">
                                {t('email_sent_title')}
                            </Typography>
                            <Typography variant="body2" className="text-text-secondary">
                                {t('email_sent_desc')}
                            </Typography>
                        </div>

                        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                            <OtpInput value={otpCode} onChange={setOtpCode} />
                        </Box>

                        <Button
                            size="small"
                            onClick={() => enableEmailMutation.mutate()}
                            disabled={enableEmailMutation.isPending}
                        >
                            {t('resend_code')}
                        </Button>
                    </div>
                )}

                {/* Error Message */}
                {error && (
                    <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
                )}

            </DialogContent>

            <DialogActions sx={{ p: 3, borderTop: '1px solid var(--color-border)' }}>
                {step === 'select_method' ? (
                    <LoadingButton
                        variant="contained"
                        fullWidth
                        onClick={handleNext}
                        loading={isLoading}
                        className="bg-primary"
                    >
                        {t('btn_continue')}
                    </LoadingButton>
                ) : (
                    <LoadingButton
                        variant="contained"
                        fullWidth
                        onClick={handleVerify}
                        loading={isLoading}
                        disabled={otpCode.length < 6}
                        className="bg-primary"
                    >
                        {t('btn_verify_activate')}
                    </LoadingButton>
                )}
            </DialogActions>
        </Dialog>
    );
};
