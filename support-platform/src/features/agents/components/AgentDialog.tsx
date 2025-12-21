import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    Button, TextField, Box, CircularProgress, InputAdornment, IconButton
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { useForm, Controller } from 'react-hook-form';
import {
    Save, Cancel, Email, Phone, Person, Lock, Visibility, VisibilityOff, SupportAgent
} from '@mui/icons-material';

import { useCreateAgent, useUpdateAgent, useAgent } from '../api/agentsApi';
import { handleFormErrors } from '@/utils/formUtils';

interface AgentDialogProps {
    open: boolean;
    onClose: () => void;
    agentId?: number | null;
}

interface AgentFormData {
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    password?: string;
    password_confirmation?: string;
    is_active: boolean;
}

export const AgentDialog = ({ open, onClose, agentId }: AgentDialogProps) => {
    const { t } = useTranslation();
    const isEditMode = !!agentId;
    const [showPassword, setShowPassword] = useState(false);

    // Hooks
    const { data: fetchedAgent, isLoading: isLoadingData } = useAgent(agentId || null);
    const createMutation = useCreateAgent();
    const updateMutation = useUpdateAgent();

    const { control, handleSubmit, reset, setError, watch, formState: { errors } } = useForm<AgentFormData>({
        defaultValues: {
            first_name: '', last_name: '', email: '', mobile: '', password: '', password_confirmation: '', is_active: true
        }
    });

    const passwordValue = watch('password');

    useEffect(() => {
        if (open) {
            setShowPassword(false);
            if (isEditMode && fetchedAgent) {
                reset({
                    first_name: fetchedAgent.first_name || '',
                    last_name: fetchedAgent.last_name || '',
                    email: fetchedAgent.email || '',
                    mobile: fetchedAgent.mobile || '',
                    is_active: fetchedAgent.is_active,
                    password: '',
                    password_confirmation: ''
                });
            } else if (!isEditMode) {
                reset({
                    first_name: '', last_name: '', email: '', mobile: '', is_active: true, password: '', password_confirmation: ''
                });
            }
        }
    }, [open, isEditMode, fetchedAgent, reset]);

    // const onSubmit = (data: AgentFormData) => {
    //     // حذف الباسورد الفارغ عند التعديل
    //     if (isEditMode && !data.password) {
    //         delete data.password;
    //         delete data.password_confirmation;
    //     }

    //     if (isEditMode && agentId) {
    //         updateMutation.mutate({ id: agentId, ...data }, { onSuccess: onClose });
    //     } else {
    //         createMutation.mutate(data, { onSuccess: onClose });
    //     }
    // };
    const onSubmit = (data: AgentFormData) => {
        // تنظيف الباسورد
        if (isEditMode && !data.password) {
            delete data.password;
            delete data.password_confirmation;
        }

        if (isEditMode && agentId) {
            updateMutation.mutate({ id: agentId, ...data }, {
                onSuccess: onClose,
                // معالجة الخطأ هنا
                onError: (error) => handleFormErrors(error, setError)
            });
        } else {
            createMutation.mutate(data, {
                onSuccess: onClose,
                // معالجة الخطأ هنا
                onError: (error) => handleFormErrors(error, setError)
            });
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="md"
            PaperProps={{ sx: { borderRadius: '16px' } }}
        >
            <DialogTitle sx={{ borderBottom: '1px solid var(--color-border)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
                <SupportAgent className="text-primary" />
                {isEditMode ? t('edit_agent') : t('create_agent')}
            </DialogTitle>

            <DialogContent dividers>
                {isEditMode && isLoadingData ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '200px', gap: 2 }}>
                        <CircularProgress size={30} />
                        <span className="text-text-secondary text-sm">{t('loading_data')}...</span>
                    </Box>
                ) : (
                    <Box component="form" id="agent-form" onSubmit={handleSubmit(onSubmit)} sx={{ pt: 2 }}>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                            <div className="md:col-span-2">
                                <div className="text-xs font-bold text-text-secondary uppercase mb-1 tracking-wider border-b border-gray-100 pb-1 flex items-center gap-2">
                                    <Person fontSize="inherit" /> {t('sec_basic_info')}
                                </div>
                            </div>

                            <Controller
                                name="first_name" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_first_name')} fullWidth autoFocus
                                        error={!!errors.first_name} helperText={errors.first_name?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Person fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            <Controller
                                name="last_name" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_last_name')} fullWidth
                                        error={!!errors.last_name} helperText={errors.last_name?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Person fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            <Controller
                                name="email" control={control}
                                rules={{ required: t('validation_required'), pattern: { value: /^\S+@\S+$/i, message: t('validation_email_invalid') } }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_email')} fullWidth type="email"
                                        error={!!errors.email} helperText={errors.email?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Email fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            <Controller
                                name="mobile" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_mobile')} fullWidth
                                        error={!!errors.mobile} helperText={errors.mobile?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Phone fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            {/* كلمات المرور */}
                            <div className="md:col-span-2 mt-2">
                                <div className="text-xs font-bold text-text-secondary uppercase mb-1 tracking-wider border-b border-gray-100 pb-1 flex items-center gap-2">
                                    <Lock fontSize="inherit" /> {t('sec_security')}
                                </div>
                            </div>

                            <Controller
                                name="password" control={control}
                                rules={{
                                    required: !isEditMode ? t('validation_required') : false,
                                    minLength: { value: 6, message: t('validation_password_length') }
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label={isEditMode ? t('label_new_password_optional') : t('label_password')}
                                        fullWidth
                                        type={showPassword ? 'text' : 'password'}
                                        error={!!errors.password} helperText={errors.password?.message}
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start"><Lock fontSize="small" className="text-gray-400" /></InputAdornment>,
                                            endAdornment: (
                                                <InputAdornment position="end">
                                                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                                                        {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                                                    </IconButton>
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                )}
                            />

                            <Controller
                                name="password_confirmation" control={control}
                                rules={{
                                    validate: (val) => {
                                        if (!passwordValue) return true;
                                        return val === passwordValue || t('validation_password_match');
                                    }
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_password_confirmation')} fullWidth type={showPassword ? 'text' : 'password'}
                                        error={!!errors.password_confirmation} helperText={errors.password_confirmation?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Lock fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            {/* الحالة */}
                            {/* <div className="md:col-span-2 mt-2">
                                <Box className="bg-gray-50 p-3 rounded-xl border border-border flex items-center justify-between">
                                    <span className="text-sm font-bold text-text-main">{t('label_status_activation')}</span>
                                    <Controller
                                        name="is_active" control={control}
                                        render={({ field: { onChange, value } }) => (
                                            <FormControlLabel
                                                control={<Switch checked={value} onChange={onChange} color="primary" />}
                                                label={value ? t('status_active') : t('status_inactive')}
                                                sx={{ mr: 0 }}
                                            />
                                        )}
                                    />
                                </Box>
                            </div> */}

                        </div>
                    </Box>
                )}
            </DialogContent>

            <DialogActions sx={{ p: 2.5, borderTop: '1px solid var(--color-border)' }}>
                <Button onClick={onClose} disabled={createMutation.isPending || updateMutation.isPending} startIcon={<Cancel />} color="inherit">
                    {t('btn_cancel')}
                </Button>
                <LoadingButton
                    type="submit" form="agent-form" variant="contained"
                    loading={createMutation.isPending || updateMutation.isPending}
                    disabled={isEditMode && isLoadingData}
                    startIcon={<Save />} className="bg-primary hover:bg-primary-hover"
                >
                    {t('btn_save')}
                </LoadingButton>
            </DialogActions>
        </Dialog>
    );
};