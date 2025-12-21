import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Drawer, Typography, IconButton, Box, TextField, Button,
    Avatar, Tooltip, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
    CircularProgress,
} from '@mui/material';
import {
    Close, Business, CalendarToday, Subject, FormatQuote, Send,
    ScreenShare, ContentCopy, CheckCircle, Event, Person,
    PriorityHigh, Flag, LowPriority, ReportProblem,
    AssignmentInd
} from '@mui/icons-material';
import type { Ticket } from '../types';
import { useForm, Controller } from 'react-hook-form';
import { useUpdateTicket, useCreateTicket, useTicket } from '../api/ticketsApi'; // استيراد useTicket
import { useAuthStore } from '@/stores/authStore';

interface TicketDetailsDrawerProps {
    open: boolean;
    onClose: () => void;
    ticket?: Ticket | null;
    onSave: (data: any) => void;
}

export const TicketDetailsDrawer = ({ open, onClose, ticket, onSave }: TicketDetailsDrawerProps) => {
    const { t } = useTranslation();

    // Hooks
    const user = useAuthStore((state) => state.user);

    // 1. تحديد الوضع (إنشاء أم عرض)
    const isCreateMode = !ticket;

    // 2. جلب تفاصيل التذكرة من السيرفر (إذا كنا في وضع العرض)
    const { data: fetchedTicket, isLoading: isLoadingData } = useTicket(ticket?.id);

    // استخدام البيانات المجلوبة من السيرفر كأولوية، وإذا لم تصل بعد نستخدم البيانات المبدئية (للعرض السريع)
    // لكن للـ Form Reset سنعتمد كلياً على fetchedTicket لضمان دقة البيانات
    const displayTicket = fetchedTicket || ticket;

    const createMutation = useCreateTicket();
    const updateMutation = useUpdateTicket();

    const isClient = user?.type === 'client' || user?.type === 'admin_client';
    const isAgent = user?.type === 'agent';
    const isAdmin = user?.type === 'admin';
    const canManage = !isClient && displayTicket && (isAdmin || displayTicket.assignee?.id === user?.id);

    const isUnassigned = !displayTicket?.assignee;
    const canPullToMyList = !isClient && displayTicket && (
        (isAgent && isUnassigned) || // يظهر للـ Agent إذا لم تكن موكلة لأحد
        (isAdmin && displayTicket.status.id === 'new') // يظهر للـ Admin إذا كانت الحالة جديد
    );


    // States
    const [copied, setCopied] = useState(false);
    const [resolutionDialogOpen, setResolutionDialogOpen] = useState(false);
    const [resolutionNote, setResolutionNote] = useState('');

    const { control, handleSubmit, reset, setValue, watch } = useForm({
        defaultValues: {
            message: '',
            priority_id: 'medium',
            remote_id: '',
            scheduled_at: '',
            status_id: 'new', // نحتاج مراقبة الحالة
        }
    });

    const currentStatus = watch('status_id');

    // 3. Effect لتعبئة البيانات عند فتح النافذة أو وصول البيانات من السيرفر
    useEffect(() => {
        if (open) {
            if (!isCreateMode && fetchedTicket) {
                // وضع العرض: نملأ النموذج بالبيانات القادمة من الـ API
                reset({
                    message: fetchedTicket.message,
                    priority_id: fetchedTicket.priority_id,
                    remote_id: fetchedTicket.remote_id || '',
                    scheduled_at: fetchedTicket.scheduled_at || '',
                    status_id: fetchedTicket.status_id,
                });
                if (fetchedTicket.resolution_note) setResolutionNote(fetchedTicket.resolution_note);
            } else if (isCreateMode) {
                // وضع الإنشاء: تصفير النموذج
                reset({
                    message: '',
                    priority_id: 'medium',
                    remote_id: '',
                    scheduled_at: '',
                    status_id: 'new'
                });
                setResolutionNote('');
            }
        }
    }, [open, isCreateMode, fetchedTicket, reset]);

    // --- Handlers ---

    const handleCopyAnyDesk = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleFormSubmit = (data: any) => {
        if (isCreateMode) {
            createMutation.mutate({
                message: data.message,
                remote_id: data.remote_id,
                scheduled_at: data.scheduled_at || null,
            }, {
                onSuccess: () => { onSave(data); onClose(); }
            });
        } else {
            updateMutation.mutate({ ...ticket, ...data }, {
                onSuccess: () => { onSave(data); onClose(); }
            });
        }
    };

    const handlePullToMyList = () => {
        if (displayTicket && user) {
            updateMutation.mutate({
                id: displayTicket.id,
                assignee_id: user.id,
                // اختيارياً: يمكنك تغيير الحالة إلى open مباشرة عند السحب
                // status: 'open' 
            }, {
                onSuccess: () => {
                    onSave({ ...displayTicket, assignee_id: user.id });
                    // لا نغلق النافذة ليرى المستخدم أنه أصبح المسؤول
                }
            });
        }
    };


    const handleChangeStatus = (newStatus: string) => {
        if (newStatus === 'resolved') {
            setResolutionDialogOpen(true);
        } else {
            setValue('status_id', newStatus);
            if (ticket) {
                updateMutation.mutate({ ...ticket, status_id: newStatus });
            }
        }
    };

    const handleConfirmResolution = () => {
        if (ticket) {
            updateMutation.mutate({
                ...ticket,
                status_id: 'resolved',
                resolution_note: resolutionNote
            }, {
                onSuccess: () => {
                    setValue('status_id', 'resolved');
                    setResolutionDialogOpen(false);
                    onSave({ ...ticket, status_id: 'resolved' }); // تحديث الواجهة الخارجية
                }
            });
        }
    };

    // --- Helpers ---
    const getPriorityInfo = (priority: string) => {
        switch (priority) {
            case 'urgent': return { color: 'text-red-600', bg: 'bg-red-50', label: t('priority_urgent'), icon: <ReportProblem fontSize="small" /> };
            case 'high': return { color: 'text-orange-600', bg: 'bg-orange-50', label: t('priority_high'), icon: <PriorityHigh fontSize="small" /> };
            case 'medium': return { color: 'text-yellow-600', bg: 'bg-yellow-50', label: t('priority_medium'), icon: <Flag fontSize="small" /> };
            default: return { color: 'text-blue-600', bg: 'bg-blue-50', label: t('priority_low'), icon: <LowPriority fontSize="small" /> };
        }
    };

    const formatDateTime = (dateString: string) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
        });
    };

    const priorityInfo = displayTicket ? getPriorityInfo(displayTicket.priority_id) : getPriorityInfo('medium');

    return (
        <>
            <Drawer
                anchor="right"
                open={open}
                onClose={onClose}
                PaperProps={{ sx: { width: { xs: '100%', md: 600 }, p: 0, bgcolor: 'var(--color-bg-paper)' } }}
            >
                {/* Header */}
                <Box className="p-4 border-b border-border flex justify-between items-center bg-background sticky top-0 z-10">
                    <Box className="flex items-center gap-2">
                        <Typography variant="h6" className="font-bold text-text-main">
                            {isCreateMode ? t('btn_create_ticket') : `#${ticket?.remote_id}`}
                        </Typography>
                    </Box>
                    <IconButton onClick={onClose} size="small"><Close /></IconButton>
                </Box>

                {/* Content */}
                <Box className="p-6 flex-1 overflow-y-auto" component="form" onSubmit={handleSubmit(handleFormSubmit)}>

                    {/* حالة التحميل (تظهر فقط عند فتح تذكرة موجودة ولم تصل البيانات بعد) */}
                    {!isCreateMode && isLoadingData ? (
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', gap: 2 }}>
                            <CircularProgress size={30} />
                            <Typography variant="caption" className="text-text-secondary">{t('loading_data')}...</Typography>
                        </Box>
                    ) : (
                        <>
                            {/* === وضع العرض (View Mode) === */}
                            {!isCreateMode && displayTicket && (
                                <div className="flex flex-col gap-6 animate-fade-in">

                                    {/* 1. صف الحالة والأولوية */}
                                    <div className="grid grid-cols-2 gap-3">
                                        {/* الحالة */}
                                        <div className="bg-background p-3 rounded-xl border border-border flex items-center justify-between">
                                            <span className="text-xs text-text-secondary font-bold">{t('table_header_status')}</span>
                                            <Chip
                                                label={displayTicket.status.name}
                                                size="small"
                                                color={displayTicket.status.id === 'resolved' ? 'success' : displayTicket.status.id === 'new' ? 'primary' : 'default'}
                                                variant="filled"
                                                className="font-bold"
                                            />
                                        </div>
                                        {/* الأولوية */}
                                        <div className={`p-3 rounded-xl border flex items-center justify-between ${priorityInfo.bg} border-transparent`}>
                                            <span className={`text-xs font-bold opacity-70 ${priorityInfo.color}`}>الأولوية</span>
                                            <div className={`flex items-center gap-1 font-bold ${priorityInfo.color}`}>
                                                {priorityInfo.icon}
                                                <span className="text-sm">{priorityInfo.label}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 2. بطاقة العميل */}
                                    <div className="bg-background p-3 rounded-xl border border-border flex items-center gap-3">
                                        <Avatar variant="rounded" sx={{ width: 40, height: 40, bgcolor: 'primary.main' }}><Business /></Avatar>
                                        <div className="overflow-hidden">
                                            <Typography variant="caption" className="text-text-secondary block">العميل</Typography>
                                            <Typography variant="subtitle2" className="font-bold text-text-main truncate">{displayTicket.company?.name}</Typography>
                                        </div>
                                    </div>

                                    {/* 3. تفاصيل تقنية */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {/* المسؤول */}
                                        <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 col-span-1 md:col-span-2 flex items-center gap-3">
                                            <Avatar sx={{ width: 32, height: 32, bgcolor: displayTicket.assignee ? 'var(--color-primary)' : 'grey' }}>
                                                {displayTicket.assignee ? displayTicket.assignee.first_name[0] : <Person fontSize="small" />}
                                            </Avatar>
                                            <div className="overflow-hidden">
                                                <Typography variant="caption" className="text-gray-500 block">المسؤول</Typography>
                                                <Typography variant="subtitle2" className="font-bold text-gray-800 truncate">
                                                    {displayTicket.assignee ? `${displayTicket.assignee.first_name} ${displayTicket.assignee.last_name}` : 'غير مسند'}
                                                </Typography>
                                            </div>
                                        </div>

                                        {/* AnyDesk */}
                                        {displayTicket.remote_id ? (
                                            <div className="bg-red-50 p-3 rounded-xl border border-red-100 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 overflow-hidden">
                                                    <ScreenShare className="text-red-500" fontSize="small" />
                                                    <div>
                                                        <Typography variant="caption" className="text-red-800/70 block">{t('label_anydesk')}</Typography>
                                                        <Typography variant="subtitle2" className="font-bold text-red-900 font-mono tracking-wider">
                                                            {displayTicket.remote_id}
                                                        </Typography>
                                                    </div>
                                                </div>
                                                <Tooltip title={copied ? t('msg_copied') : t('action_copy')}>
                                                    <IconButton size="small" onClick={() => handleCopyAnyDesk(displayTicket.remote_id!)} sx={{ bgcolor: 'white' }}>
                                                        {copied ? <CheckCircle fontSize="small" color="success" /> : <ContentCopy fontSize="small" className="text-red-400" />}
                                                    </IconButton>
                                                </Tooltip>
                                            </div>
                                        ) : (
                                            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 border-dashed flex items-center gap-2 text-gray-400">
                                                <ScreenShare fontSize="small" /> <span className="text-xs">No AnyDesk</span>
                                            </div>
                                        )}

                                        {/* Scheduled At */}
                                        {displayTicket.scheduled_at ? (
                                            <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 flex items-center gap-2">
                                                <Event className="text-blue-600" fontSize="small" />
                                                <div>
                                                    <Typography variant="caption" className="text-blue-800/70 block">التنفيذ</Typography>
                                                    <Typography variant="subtitle2" className="font-bold text-blue-900" dir="ltr">
                                                        {formatDateTime(displayTicket.scheduled_at)}
                                                    </Typography>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 border-dashed flex items-center gap-2 text-gray-400">
                                                <Event fontSize="small" /> <span className="text-xs">فوراً (غير مجدول)</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Typography variant="subtitle2" className="text-text-secondary font-bold flex items-center gap-1">
                                            <Subject fontSize="small" /> نص البطاقة
                                        </Typography>
                                        <Box sx={{ bgcolor: 'var(--color-bg-main)', p: 3, borderRadius: '16px', border: '1px solid var(--color-border)', position: 'relative' }}>
                                            <FormatQuote sx={{ position: 'absolute', top: -5, left: 10, fontSize: '3rem', opacity: 0.1, transform: 'scaleX(-1)' }} />
                                            <Typography variant="body1" className="leading-loose whitespace-pre-wrap">{displayTicket.message}</Typography>
                                        </Box>
                                        <div className="flex items-center gap-2 text-xs text-text-secondary px-2">
                                            <CalendarToday fontSize="inherit" /> <span>تاريخ الطلب: </span> <span dir="ltr" className="font-bold">{formatDateTime(displayTicket.created_at)}</span>
                                        </div>
                                    </div>

                                    {/* ملاحظة الحل */}
                                    {displayTicket.status.id === 'resolved' && displayTicket.resolution_note && (
                                        <div className="bg-green-50 border border-green-200 rounded-xl p-4 animate-fade-in">
                                            <div className="flex items-center gap-2 mb-2 text-green-800">
                                                <CheckCircle fontSize="small" />
                                                <Typography variant="subtitle2" className="font-bold">{t('resolution_details')}</Typography>
                                            </div>
                                            <Typography variant="body2" className="text-green-900 whitespace-pre-wrap leading-relaxed">
                                                {displayTicket.resolution_note}
                                            </Typography>
                                        </div>
                                    )}

                                </div>
                            )}

                            {/* === وضع الإنشاء (Create Mode) === */}
                            {isCreateMode && (
                                <div className="flex flex-col gap-6 animate-fade-in">
                                    <div>
                                        <Typography variant="subtitle2" className="text-text-main font-bold mb-2">تفاصيل المشكلة</Typography>
                                        <Controller name="message" control={control} rules={{ required: true }} render={({ field }) => (
                                            <TextField {...field} placeholder="اشرح مشكلتك بالتفصيل هنا..." fullWidth multiline minRows={6} variant="outlined" autoFocus />
                                        )} />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Controller name="remote_id" control={control} render={({ field }) => (
                                            <TextField {...field} label={t('label_anydesk')} placeholder="123 456 789" fullWidth InputProps={{ startAdornment: <ScreenShare className="text-text-secondary mr-2 ml-1" fontSize="small" />, sx: { fontFamily: 'monospace' } }} />
                                        )} />
                                        <Controller name="scheduled_at" control={control} render={({ field }) => (
                                            <TextField {...field} type="datetime-local" label={t('label_scheduled_at')} fullWidth InputLabelProps={{ shrink: true }} helperText={t('hint_scheduled_at')} sx={{ '& .MuiFormHelperText-root': { color: 'var(--color-text-secondary)', fontSize: '0.7rem' } }} />
                                        )} />
                                    </div>
                                    <div className="bg-blue-50 p-4 rounded-xl text-sm text-blue-800">
                                        <p className="font-bold mb-1">ملاحظة:</p> سيتم إرسال التذكرة مباشرة لفريق الدعم.
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                </Box>

                {/* Footer Actions */}
                {/* <Box className="p-4 border-t border-border bg-background flex flex-col gap-3 z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
                    {isCreateMode ? (
                        <Button type="submit" variant="contained" fullWidth size="large" startIcon={<Send />} onClick={handleSubmit(handleFormSubmit)} loading={createMutation.isPending} className="bg-primary">
                            إرسال التذكرة
                        </Button>
                    ) : (
                        // أزرار التحكم (تظهر فقط إذا اكتمل تحميل البيانات)
                        !isLoadingData && canManage && (
                            <div className="grid grid-cols-2 gap-3">
                                {currentStatus === 'new' && (
                                    <Button variant="contained" fullWidth startIcon={<CheckCircle />} onClick={() => handleChangeStatus('open')} className="col-span-2 bg-blue-600 hover:bg-blue-700 py-2">
                                        بدء العمل
                                    </Button>
                                )}
                                {(currentStatus === 'open' || currentStatus === 'in_progress') && (
                                    <Button variant="contained" fullWidth startIcon={<CheckCircle />} onClick={() => handleChangeStatus('resolved')} className="col-span-2 bg-green-600 hover:bg-green-700 py-2">
                                        إنهاء التذكرة
                                    </Button>
                                )}
                            </div>
                        )
                    )}
                </Box> */}

                <Box className="p-4 border-t border-border bg-background flex flex-col gap-3 z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
                    {isCreateMode ? (
                        <Button type="submit" variant="contained" fullWidth size="large" startIcon={<Send />} onClick={handleSubmit(handleFormSubmit)} loading={createMutation.isPending} className="bg-primary">
                            إرسال التذكرة
                        </Button>
                    ) : (
                        !isLoadingData && (
                            <div className="flex flex-col gap-2">

                                {/* === الزر الجديد: سحب إلى قائمتي === */}
                                {canPullToMyList && (
                                    <Button
                                        variant="outlined"
                                        fullWidth
                                        startIcon={<AssignmentInd />}
                                        onClick={handlePullToMyList}
                                        className="border-primary text-primary hover:bg-primary-50 py-2 mb-2"
                                    >
                                        {t('btn_pull_to_my_list') || 'سحب إلى قائمتي'}
                                    </Button>
                                )}

                                {/* أزرار التحكم الاعتيادية (تظهر فقط للمسؤول أو الأدمن) */}
                                {canManage && (
                                    <div className="grid grid-cols-2 gap-3">
                                        {currentStatus === 'new' && (
                                            <Button variant="contained" fullWidth startIcon={<CheckCircle />} onClick={() => handleChangeStatus('open')} className="col-span-2 bg-blue-600 hover:bg-blue-700 py-2">
                                                بدء العمل
                                            </Button>
                                        )}
                                        {(currentStatus === 'open' || currentStatus === 'in_progress') && (
                                            <Button variant="contained" fullWidth startIcon={<CheckCircle />} onClick={() => handleChangeStatus('resolved')} className="col-span-2 bg-green-600 hover:bg-green-700 py-2">
                                                إنهاء التذكرة
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    )}
                </Box>
            </Drawer>

            {/* Dialog الحل */}
            <Dialog
                open={resolutionDialogOpen}
                onClose={() => setResolutionDialogOpen(false)}
                fullWidth
                maxWidth="xs"
                PaperProps={{ sx: { borderRadius: '16px' } }}
            >
                <DialogTitle className="border-b border-border bg-gray-50 flex items-center gap-2">
                    <CheckCircle className="text-green-600" />
                    <Typography variant="h6" className="font-bold text-text-main">{t('btn_confirm_resolve')}</Typography>
                </DialogTitle>
                <DialogContent className="pt-4">
                    <Typography variant="body2" className="text-text-secondary mb-4 mt-2">
                        {t('desc_resolution_note')}
                    </Typography>
                    <TextField
                        autoFocus
                        multiline
                        rows={4}
                        fullWidth
                        label={t('label_resolution_note')}
                        value={resolutionNote}
                        onChange={(e) => setResolutionNote(e.target.value)}
                        variant="outlined"
                    />
                </DialogContent>
                <DialogActions className="p-4 pt-0">
                    <Button onClick={() => setResolutionDialogOpen(false)} color="inherit">إلغاء</Button>
                    <Button variant="contained" onClick={handleConfirmResolution} className="bg-green-600 hover:bg-green-700" disabled={!resolutionNote.trim()}>
                        تأكيد وإغلاق
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
};