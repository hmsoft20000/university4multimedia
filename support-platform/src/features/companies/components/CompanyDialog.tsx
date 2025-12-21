import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    Button, TextField, Box, CircularProgress, FormControlLabel, Switch, InputAdornment, IconButton
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { useForm, Controller } from 'react-hook-form';
import {
    Save, Cancel, Email, Phone, Language, LocationOn, Description,
    Business, VpnKey, Person, Lock, Visibility, VisibilityOff
} from '@mui/icons-material';

import { useCreateCompany, useUpdateCompany, useCompany } from '../api/companiesApi';
import { handleFormErrors } from '@/utils/formUtils';

interface CompanyDialogProps {
    open: boolean;
    onClose: () => void;
    companyId?: number | null;
}

// تحديث الواجهة لتشمل كائن المدير
interface CompanyFormData {
    name: string;
    code: string;
    email: string;
    phone: string;
    website: string;
    address: string;
    notes: string;
    is_active: boolean;
    // حقول المدير
    admin: {
        first_name: string;
        last_name: string;
        email: string;
        mobile: string;
        password?: string;
        password_confirmation?: string;
    };
}

export const CompanyDialog = ({ open, onClose, companyId }: CompanyDialogProps) => {
    const { t } = useTranslation();
    const isEditMode = !!companyId;

    // States لإظهار وإخفاء كلمة المرور
    const [showPassword, setShowPassword] = useState(false);

    // API Hooks
    const { data: fetchedCompany, isLoading: isLoadingData } = useCompany(companyId || null);
    const createMutation = useCreateCompany();
    const updateMutation = useUpdateCompany();

    // Form Setup
    const { control, handleSubmit, reset, setError, watch, formState: { errors } } = useForm<CompanyFormData>({
        defaultValues: {
            name: '',
            code: '',
            notes: '',
            is_active: true,
            admin: {
                first_name: '',
                last_name: '',
                email: '',
                mobile: '',
                password: '',
                password_confirmation: ''
            }
        }
    });

    // لمراقبة كلمة المرور من أجل التحقق من المطابقة
    const passwordValue = watch('admin.password');

    useEffect(() => {
        if (open) {
            // إعادة تعيين حالة إظهار كلمة المرور عند الفتح
            setShowPassword(false);

            if (isEditMode && fetchedCompany) {
                reset({
                    name: fetchedCompany.name,
                    code: fetchedCompany.code,
                    notes: fetchedCompany.notes || '',
                    is_active: Boolean(fetchedCompany.is_active),
                    // تعبئة بيانات المدير (تأكد أن الباك اند يرسلها داخل كائن admin)
                    admin: {
                        first_name: fetchedCompany.admin?.first_name || '',
                        last_name: fetchedCompany.admin?.last_name || '', // أو lastt_name حسب الباك اند
                        email: fetchedCompany.admin?.email || '',
                        mobile: fetchedCompany.admin?.mobile || '',
                        password: '', // لا نملأ كلمة المرور عند التعديل
                        password_confirmation: ''
                    }
                });
            } else if (!isEditMode) {
                reset({
                    name: '', code: '', notes: '', is_active: true,
                    admin: { first_name: '', last_name: '', email: '', mobile: '', password: '', password_confirmation: '' }
                });
            }
        }
    }, [open, isEditMode, fetchedCompany, reset]);

    const onSubmit = (data: CompanyFormData) => {
        // في وضع التعديل، إذا كانت كلمة المرور فارغة، نحذفها من الإرسال لكي لا يتم تغييرها
        if (isEditMode && !data.admin.password) {
            delete data.admin.password;
            delete data.admin.password_confirmation;
        }

        if (isEditMode && companyId) {
            updateMutation.mutate({ id: companyId, ...data }, {
                onSuccess: onClose,
                onError: (error) => handleFormErrors(error, setError)
            });
        } else {
            createMutation.mutate(data, {
                onSuccess: onClose,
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
                <Business className="text-primary" />
                {isEditMode ? t('edit_company') : t('create_company')}
            </DialogTitle>

            <DialogContent dividers>
                {isEditMode && isLoadingData ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '200px', gap: 2 }}>
                        <CircularProgress size={30} />
                        <span className="text-text-secondary text-sm">{t('loading_data')}...</span>
                    </Box>
                ) : (
                    <Box component="form" id="company-form" onSubmit={handleSubmit(onSubmit)} sx={{ pt: 2 }}>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                            {/* ==========================
                  1. معلومات الشركة
                 ========================== */}
                            <div className="md:col-span-2">
                                <div className="text-xs font-bold text-text-secondary uppercase mb-1 tracking-wider border-b border-gray-100 pb-1 flex items-center gap-2">
                                    <Business fontSize="inherit" /> {t('sec_company_info')}
                                </div>
                            </div>

                            <Controller
                                name="name" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_company_name')} fullWidth autoFocus
                                        error={!!errors.name} helperText={errors.name?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Business fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            <Controller
                                name="code" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_code')} fullWidth placeholder="EX: COMP-001"
                                        error={!!errors.code} helperText={errors.code?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><VpnKey fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />


                            {/* ==========================
                  2. معلومات مدير الشركة (Admin)
                 ========================== */}
                            <div className="md:col-span-2 mt-4">
                                <div className="text-xs font-bold text-text-secondary uppercase mb-1 tracking-wider border-b border-gray-100 pb-1 flex items-center gap-2">
                                    <Person fontSize="inherit" /> {t('sec_admin_info')}
                                </div>
                            </div>

                            <Controller
                                name="admin.first_name" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_first_name')} fullWidth
                                        error={!!errors.admin?.first_name} helperText={errors.admin?.first_name?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Person fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            <Controller
                                name="admin.last_name" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_last_name')} fullWidth
                                        error={!!errors.admin?.last_name} helperText={errors.admin?.last_name?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Person fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            <Controller
                                name="admin.email" control={control}
                                rules={{
                                    required: t('validation_required'),
                                    pattern: { value: /^\S+@\S+$/i, message: t('validation_email_invalid') }
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_admin_email')} fullWidth type="email"
                                        error={!!errors.admin?.email} helperText={errors.admin?.email?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Email fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            <Controller
                                name="admin.mobile" control={control} rules={{ required: t('validation_required') }}
                                render={({ field }) => (
                                    <TextField
                                        {...field} label={t('label_mobile')} fullWidth
                                        error={!!errors.admin?.mobile} helperText={errors.admin?.mobile?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Phone fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            {/* كلمات المرور */}
                            <Controller
                                name="admin.password" control={control}
                                // كلمة المرور مطلوبة في الإنشاء فقط، أو إذا قام المستخدم بالكتابة فيها أثناء التعديل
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
                                        error={!!errors.admin?.password} helperText={errors.admin?.password?.message}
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
                                name="admin.password_confirmation" control={control}
                                rules={{
                                    // مطلوبة فقط إذا كان حقل كلمة المرور غير فارغ
                                    validate: (val) => {
                                        if (!passwordValue) return true; // إذا لم يكتب كلمة مرور، لا داعي للتأكيد
                                        if (passwordValue && !val) return t('validation_required');
                                        return val === passwordValue || t('validation_password_match');
                                    }
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label={t('label_password_confirmation')}
                                        fullWidth
                                        type={showPassword ? 'text' : 'password'}
                                        error={!!errors.admin?.password_confirmation} helperText={errors.admin?.password_confirmation?.message}
                                        InputProps={{ startAdornment: <InputAdornment position="start"><Lock fontSize="small" className="text-gray-400" /></InputAdornment> }}
                                    />
                                )}
                            />

                            {/* ==========================
                  3. معلومات إضافية
                 ========================== */}
                            <div className="md:col-span-2 mt-4">
                                <div className="text-xs font-bold text-text-secondary uppercase mb-1 tracking-wider border-b border-gray-100 pb-1 flex items-center gap-2">
                                    <Description fontSize="inherit" /> {t('sec_additional_info')}
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <Controller
                                    name="notes" control={control}
                                    render={({ field }) => (
                                        <TextField
                                            {...field} label={t('label_notes')} fullWidth multiline rows={2}
                                        />
                                    )}
                                />
                            </div>

                            <div className="md:col-span-2">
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
                            </div>

                        </div>
                    </Box>
                )}
            </DialogContent>

            <DialogActions sx={{ p: 2.5, borderTop: '1px solid var(--color-border)' }}>
                <Button onClick={onClose} disabled={createMutation.isPending || updateMutation.isPending} startIcon={<Cancel />} color="inherit">
                    {t('btn_cancel')}
                </Button>
                <LoadingButton
                    type="submit" form="company-form" variant="contained"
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