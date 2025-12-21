import { Box, Typography, LinearProgress } from '@mui/material';
import { Check, Close } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

interface PasswordStrengthProps {
    password?: string;
}

export const PasswordStrength = ({ password = '' }: PasswordStrengthProps) => {
    const { t } = useTranslation();

    // معايير القوة
    const criteria = [
        { label: t('pwd_min_length'), valid: password.length >= 8 },
        { label: t('pwd_has_upper'), valid: /[A-Z]/.test(password) },
        { label: t('pwd_has_lower'), valid: /[a-z]/.test(password) },
        { label: t('pwd_has_number'), valid: /[0-9]/.test(password) },
        { label: t('pwd_has_special'), valid: /[^A-Za-z0-9]/.test(password) },
    ];

    // حساب النسبة المئوية للقوة
    const validCount = criteria.filter((c) => c.valid).length;
    const progress = (validCount / criteria.length) * 100;

    // تحديد لون شريط التقدم
    const getColor = () => {
        if (progress <= 40) return 'error';
        if (progress <= 80) return 'warning';
        return 'success';
    };

    return (
        <Box sx={{ mt: 1, mb: 2 }}>
            {/* Progress Bar */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <LinearProgress
                    variant="determinate"
                    value={progress}
                    color={getColor()}
                    sx={{ flex: 1, borderRadius: 2, height: 6 }}
                />
                <Typography variant="caption" sx={{ fontWeight: 'bold', color: `var(--color-${getColor()}-main)` }}>
                    {progress}%
                </Typography>
            </Box>

            {/* Criteria List */}
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                {criteria.map((item, index) => (
                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {item.valid ? (
                            <Check fontSize="inherit" color="success" sx={{ fontSize: 14 }} />
                        ) : (
                            <Close fontSize="inherit" color="error" sx={{ fontSize: 14, opacity: 0.5 }} />
                        )}
                        <Typography
                            variant="caption"
                            sx={{
                                color: item.valid ? 'success.main' : 'text.secondary',
                                opacity: item.valid ? 1 : 0.7,
                                fontSize: '0.7rem'
                            }}
                        >
                            {item.label}
                        </Typography>
                    </Box>
                ))}
            </Box>
        </Box>
    );
};