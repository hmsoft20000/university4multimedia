import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Typography, Button, Chip, Box, 
    Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert
} from '@mui/material';
import {
    QrCodeScanner, PhoneIphone, Email
} from '@mui/icons-material';
import { LoadingButton } from '@mui/lab';

import { useDisableTwoFactor } from '../../auth/api/authApi';
import type { User } from '../../auth/types';
import { TwoFactorSetupDialog } from './TwoFactorSetupDialog';

interface TwoFactorSettingsProps {
    user: User;
}

export const TwoFactorSettings = ({ user }: TwoFactorSettingsProps) => {
    const { t } = useTranslation();
    const [openSetup, setOpenSetup] = useState(false);
    const [openDisable, setOpenDisable] = useState(false);
    const [password, setPassword] = useState('');

    const disableMutation = useDisableTwoFactor();

    const handleDisable = () => {
        disableMutation.mutate({ password }, {
            onSuccess: () => {
                setOpenDisable(false);
                setPassword('');
            }
        });
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <Typography variant="h6" className="text-text-main font-bold flex items-center gap-2">
                        <QrCodeScanner className="text-primary" /> {t('sec_2fa') || 'Two-Factor Authentication'}
                    </Typography>
                    <Typography variant="body2" className="text-text-secondary mt-1 max-w-lg">
                        {t('desc_2fa') || 'Add an extra layer of security to your account by enabling two-factor authentication.'}
                    </Typography>
                </div>

                <div className="flex items-center gap-3">
                    <Chip
                        label={user.two_fa_enabled ? (t('status_2fa_enabled') || 'Enabled') : (t('status_2fa_disabled') || 'Disabled')}
                        color={user.two_fa_enabled ? 'success' : 'default'}
                        variant={user.two_fa_enabled ? 'filled' : 'outlined'}
                        className="font-bold"
                    />

                    {user.two_fa_enabled ? (
                        <Button
                            variant="outlined"
                            color="error"
                            onClick={() => setOpenDisable(true)}
                        >
                            {t('btn_disable_2fa') || 'Disable'}
                        </Button>
                    ) : (
                        <Button
                            variant="contained"
                            onClick={() => setOpenSetup(true)}
                            className="bg-primary"
                        >
                            {t('btn_enable_2fa') || 'Enable'}
                        </Button>
                    )}
                </div>
            </div>

            {user.two_fa_enabled && (
                <Box className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-center gap-3 animate-fade-in">
                    {user.two_fa_type === 'totp' ? <PhoneIphone color="primary" /> : <Email color="primary" />}
                    <div>
                        <Typography variant="subtitle2" className="font-bold text-text-main">
                            {user.two_fa_type === 'totp' ? 'Authenticator App' : 'Email Authentication'}
                        </Typography>
                        <Typography variant="caption" className="text-text-secondary">
                            {user.two_fa_type === 'totp' 
                                ? (t('desc_totp_active') || 'Device is paired via QR Code.') 
                                : (t('desc_email_active', { email: user.email }) || `Verification codes are sent to ${user.email}`)}
                        </Typography>
                    </div>
                </Box>
            )}

            {/* Setup Dialog */}
            <TwoFactorSetupDialog 
                open={openSetup} 
                onClose={() => setOpenSetup(false)} 
            />

            {/* Disable Dialog */}
            <Dialog open={openDisable} onClose={() => setOpenDisable(false)} maxWidth="xs" fullWidth>
                <DialogTitle>{t('title_disable_2fa') || 'Disable 2FA'}</DialogTitle>
                <DialogContent className="pt-4">
                    <Typography variant="body2" className="mb-4">
                        {t('msg_disable_confirm') || 'Please enter your password to confirm disabling Two-Factor Authentication.'}
                    </Typography>
                    <TextField
                        type="password"
                        label={t('label_password') || 'Password'}
                        fullWidth
                        size="small"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    {disableMutation.isError && (
                        <Alert severity="error" className="mt-2">
                             {(disableMutation.error as any)?.response?.data?.message || t('error_password_incorrect')}
                        </Alert>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenDisable(false)}>{t('btn_cancel') || 'Cancel'}</Button>
                    <LoadingButton 
                        onClick={handleDisable} 
                        loading={disableMutation.isPending}
                        variant="contained" 
                        color="error"
                        disabled={!password}
                    >
                        {t('btn_confirm') || 'Confirm'}
                    </LoadingButton>
                </DialogActions>
            </Dialog>
        </div>
    );
};
