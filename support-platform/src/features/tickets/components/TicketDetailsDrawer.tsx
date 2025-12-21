import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Drawer, Typography, IconButton, Box, TextField, Button, Chip,
    Dialog, DialogTitle, DialogContent, DialogActions, Avatar, Tooltip, CircularProgress,
    Popover, InputAdornment, MenuItem, ListItemIcon, ListItemText, Divider, Menu, Skeleton, LinearProgress,
    Rating
} from '@mui/material';
import {
    Close, Business, Send, ScreenShare, ContentCopy,
    CheckCircle, Person, Flag,
    Subject, FormatQuote, AssignmentInd, PersonAdd, Search, Check,
    Schedule, AccessTime, Edit, PlayArrow, Stop,
    ThumbUp, ThumbDown, RateReview, Cancel, Delete
} from '@mui/icons-material';
import type { Ticket } from '../types';
import { useForm, Controller } from 'react-hook-form';
import { useUpdateTicket, useCreateTicket, useTicket, useDeleteTicket } from '../api/ticketsApi';
import { useAgents } from '@/features/agents/api/agentsApi';
import { useAuthStore } from '@/stores/authStore';

interface TicketDetailsDrawerProps {
    open: boolean;
    onClose: () => void;
    ticket?: Ticket | null;
    onSave: (data: any) => void;
}

export const TicketDetailsDrawer = ({ open, onClose, ticket, onSave }: TicketDetailsDrawerProps) => {
    const { t } = useTranslation();

    // --- Hooks & Stores ---
    const user = useAuthStore((state) => state.user);
    const isCreateMode = !ticket;

    // جلب بيانات التذكرة الطازجة
    const { data: fetchedTicket, isLoading: isLoadingData } = useTicket(ticket?.id);

    // دمج البيانات (الأولوية للبيانات القادمة من السيرفر)
    const displayTicket = fetchedTicket || ticket;

    const createMutation = useCreateTicket();
    const updateMutation = useUpdateTicket();
    const deleteMutation = useDeleteTicket();

    // --- Permissions ---
    const isClient = user?.type === 'client' || user?.type === 'admin_client';
    const isAgent = user?.type === 'agent';
    const isAdmin = user?.type === 'admin';

    // Check if current user is the requester (Ticket Owner)
    // We assume user.id matches requester.id. 
    // Note: ensure your auth store and ticket types align on ID types (number vs string).
    const isRequester = !!(displayTicket && user && displayTicket.requester?.id === user.id);

    // هل يمكنه إدارة التذكرة؟ (Agent مسؤول عنها، أو Admin)
    const canManage = !isClient && displayTicket && (isAdmin || displayTicket.assignee_user?.id === user?.id || displayTicket.assignee?.id === user?.id);

    // شرط زر "سحب إلى قائمتي"
    // (Agent والتذكرة غير مسندة) أو (Admin والحالة جديد)
    const isUnassigned = !displayTicket?.assignee_user && !displayTicket?.assignee;
    const canPullToMyList = !isClient && displayTicket && (
        (isAgent && isUnassigned) ||
        (isAdmin && displayTicket.status_id === 'new')
    );

    // --- States ---
    const [copied, setCopied] = useState(false);
    const [resolutionDialogOpen, setResolutionDialogOpen] = useState(false);
    const [resolutionNote, setResolutionNote] = useState('');

    // Client Actions States
    const [isEditing, setIsEditing] = useState(false);

    const [rateDialogOpen, setRateDialogOpen] = useState(false);
    const [rating, setRating] = useState<number | null>(4);
    const [feedback, setFeedback] = useState('');

    const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');

    // Schedule Dialog State
    const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
    const [scheduledDate, setScheduledDate] = useState('');

    // Priority State
    const [priorityAnchor, setPriorityAnchor] = useState<null | HTMLElement>(null);

    // --- Assign To Logic (Admin) ---
    const [assignAnchor, setAssignAnchor] = useState<null | HTMLElement>(null);
    const [agentSearch, setAgentSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(agentSearch), 300);
        return () => clearTimeout(handler);
    }, [agentSearch]);

    const { data: agentsData, isLoading: isLoadingAgents } = useAgents(
        { is_active: true, search: debouncedSearch }, 1, 20
    );
    const agents = agentsData?.data || [];

    // --- Form Setup ---
    const { control, handleSubmit, reset, setValue, watch } = useForm({
        defaultValues: {
            message: '',
            priority_id: 'medium',
            remote_id: '',
            scheduled_at: '',
            request_date: '',
            status_id: 'new',
        }
    });

    const currentStatus = watch('status_id');

    // --- Effects ---
    useEffect(() => {
        if (open) {
            setIsEditing(false); // Reset edit mode on open
            if (!isCreateMode && fetchedTicket) {
                reset({
                    message: fetchedTicket.message,
                    priority_id: fetchedTicket.priority_id,
                    remote_id: fetchedTicket.remote_id || '',
                    scheduled_at: fetchedTicket.scheduled_at || '',
                    request_date: fetchedTicket.request_date || '',
                    status_id: fetchedTicket.status_id,
                });
                if (fetchedTicket.resolution_note) setResolutionNote(fetchedTicket.resolution_note);
            } else if (isCreateMode) {
                reset({ message: '', priority_id: 'medium', remote_id: '', scheduled_at: '', request_date: '', status_id: 'new' });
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
                request_date: data.request_date || null,
            }, {
                onSuccess: () => { onSave(data); onClose(); }
            });
        } else {
            // Update mode
            updateMutation.mutate({ ...ticket, ...data }, {
                onSuccess: () => {
                    onSave(data);
                    setIsEditing(false); // Exit edit mode
                    // onClose(); // Optional: Keep drawer open or close it? Prompt implies "update", often closes or stays.
                    // Let's close it to be consistent with previous behavior, or maybe just view mode.
                    // If we want to view the updated ticket, we should just setIsEditing(false) and refetch happens automatically via query invalidation.
                }
            });
        }
    };

    // Client Action Handlers
    const handleEnableEdit = () => {
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        // Reset form to original values
        if (fetchedTicket) {
            reset({
                message: fetchedTicket.message,
                priority_id: fetchedTicket.priority_id,
                remote_id: fetchedTicket.remote_id || '',
                scheduled_at: fetchedTicket.scheduled_at || '',
                request_date: fetchedTicket.request_date || '',
                status_id: fetchedTicket.status_id,
            });
        }
    };

    const handleAcceptSolution = () => {
        setRateDialogOpen(true);
        setRating(5);
        setFeedback('');
    };

    const handleConfirmAccept = () => {
        if (!ticket) return;
        // to % from 1 to 5,
        const ratingPercentage = (rating || 0) * 20;
        updateMutation.mutate({
            id: ticket.id,
            action: 'close',
            rating: ratingPercentage || 0,
            feedback: feedback,
        } as any, {
            onSuccess: () => {
                setRateDialogOpen(false);
                onSave({ ...ticket, status_id: 'closed' });
                onClose();
            }
        });
    };

    const handleRejectSolution = () => {
        setRejectDialogOpen(true);
        setRejectionReason('');
    };

    const handleConfirmReject = () => {
        if (!ticket) return;
        updateMutation.mutate({
            id: ticket.id,
            action: 'reject',
            rejection_reason: rejectionReason
        } as any, {
            onSuccess: () => {
                setRejectDialogOpen(false);
                onSave({ ...ticket, status_id: 'open' }); // Assuming reject re-opens or sets to specific status
                onClose();
            }
        });
    };

    const handleDeleteTicket = () => {
        if (!ticket) return;
        if (window.confirm(t('confirm_delete_ticket') || 'هل أنت متأكد من رغبتك في حذف هذه البطاقة؟')) {
            deleteMutation.mutate(ticket.id, {
                onSuccess: () => {
                    onClose();
                    // Refetch is handled by hook invalidation
                    // We might need to trigger a refetch in the parent if it relies on a local state, but usually query invalidation is enough.
                    // The onSave callback might be used to update local list if manual, but for delete we just close.
                    // If the parent list uses useQuery, it will update automatically.
                    // However, if the parent passed onSave to update local state (like in board view maybe?), we might want to signal deletion.
                    // But onSave expects data. Let's assume closing and query invalidation is enough for now.
                    // To be safe, we can call onSave with null or a deleted flag if the parent supports it, 
                    // but the types say onSave: (data: any) => void.
                    // Let's just close.
                    onSave({ ...ticket, _deleted: true }); // Signal deletion if needed
                }
            });
        }
    };

    const handlePullToMyList = () => {
        if (displayTicket && user) {
            updateMutation.mutate({ id: displayTicket.id, assignee_id: user.id }, {
                onSuccess: () => onSave({ ...displayTicket, assignee_id: user.id })
            });
        }
    };

    const handleOpenAssign = (event: React.MouseEvent<HTMLElement>) => setAssignAnchor(event.currentTarget);
    const handleCloseAssign = () => { setAssignAnchor(null); setAgentSearch(''); };

    const handleAssignToAgent = (agentId: number) => {
        if (displayTicket) {
            updateMutation.mutate({ id: displayTicket.id, assignee_id: agentId }, {
                onSuccess: () => {
                    onSave({ ...displayTicket, assignee_id: agentId });
                    handleCloseAssign();
                }
            });
        }
    };

    const handleChangeStatus = (newStatus: string) => {
        if (newStatus === 'resolved') {
            setResolutionDialogOpen(true);
        } else {
            setValue('status_id', newStatus);
            if (ticket) updateMutation.mutate({ ...ticket, status_id: newStatus });
        }
    };

    const handleConfirmResolution = () => {
        if (ticket) {
            updateMutation.mutate({ ...ticket, status_id: 'resolved', resolution_note: resolutionNote }, {
                onSuccess: () => {
                    setValue('status_id', 'resolved');
                    setResolutionDialogOpen(false);
                    onSave({ ...ticket, status_id: 'resolved' });
                }
            });
        }
    };

    const handleOpenSchedule = () => {
        if (displayTicket?.scheduled_at) {
            // Format for datetime-local input: YYYY-MM-DDThh:mm
            const date = new Date(displayTicket.scheduled_at);
            const iso = date.toISOString().slice(0, 16);
            setScheduledDate(iso);
        } else {
            setScheduledDate('');
        }
        setScheduleDialogOpen(true);
    };

    const handleSaveSchedule = () => {
        if (ticket) {
            updateMutation.mutate({ ...ticket, scheduled_at: scheduledDate || null }, {
                onSuccess: () => {
                    setScheduleDialogOpen(false);
                    onSave({ ...ticket, scheduled_at: scheduledDate });
                }
            });
        }
    };

    const handlePriorityClick = (event: React.MouseEvent<HTMLElement>) => {
        setPriorityAnchor(event.currentTarget);
    };

    const handlePriorityClose = () => {
        setPriorityAnchor(null);
    };

    const handlePrioritySelect = (priority: string) => {
        if (ticket) {
            updateMutation.mutate({ ...ticket, priority_id: priority as any }, {
                onSuccess: () => {
                    handlePriorityClose();
                    onSave({ ...ticket, priority_id: priority });
                }
            });
        }
    };

    // --- Helpers ---
    const formatDateTime = (dateString?: string | null) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
        });
    };

    // بيانات المسؤول (Support old 'assignee' or new 'assignee_user')
    const assigneeData = displayTicket?.assignee_user || displayTicket?.assignee;
    // بيانات العميل
    const requesterData = displayTicket?.requester;

    return (
        <>
            <Drawer
                anchor="right"
                open={open}
                onClose={onClose}
                PaperProps={{ sx: { width: { xs: '100%', md: 600 }, p: 0, bgcolor: 'var(--color-bg-paper)' } }}
            >
                {/* === Header === */}
                <Box className="p-4 border-b border-border flex justify-between items-center bg-background sticky top-0 z-10">
                    <Box className="flex items-center gap-2">
                        <Typography variant="h6" className="font-bold text-text-main">
                            {isCreateMode ? t('btn_create_ticket') : (
                                isEditing ? t('edit_ticket') || 'تعديل التذكرة' :
                                    (isLoadingData ? <Skeleton width={100} /> : `${displayTicket?.code}`)
                            )}
                        </Typography>
                    </Box>
                    <IconButton onClick={onClose} size="small"><Close /></IconButton>
                </Box>

                {/* Loading Indicator for Updates */}
                {updateMutation.isPending && <LinearProgress />}

                {/* === Content === */}
                <Box className="p-6 flex-1 overflow-y-auto relative" component="form" onSubmit={handleSubmit(handleFormSubmit)}>

                    {/* Update Loading Overlay */}
                    {updateMutation.isPending && (
                        <Box sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            bgcolor: 'rgba(255, 255, 255, 0.7)',
                            zIndex: 20,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <CircularProgress />
                        </Box>
                    )}

                    {/* Loading State (Shimmer) */}
                    {!isCreateMode && !isEditing && isLoadingData ? (
                        <div className="flex flex-col gap-6 animate-fade-in">
                            {/* Status & Priority Skeleton */}
                            <div className="grid grid-cols-2 gap-3">
                                <Skeleton variant="rounded" height={60} />
                                <Skeleton variant="rounded" height={60} />
                            </div>

                            {/* Client Info Skeleton */}
                            <div className="bg-white p-3 rounded-xl border border-border shadow-sm">
                                <div className="flex items-center gap-3">
                                    <Skeleton variant="circular" width={40} height={40} />
                                    <div className="flex flex-col flex-1 gap-2">
                                        <Skeleton width="40%" height={20} />
                                        <Skeleton width="60%" height={24} />
                                    </div>
                                </div>
                            </div>

                            {/* Grid Skeleton */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <Skeleton variant="rounded" height={80} className="col-span-1 md:col-span-2" />
                                <Skeleton variant="rounded" height={80} />
                                <Skeleton variant="rounded" height={80} />
                                <Skeleton variant="rounded" height={80} />
                                <Skeleton variant="rounded" height={80} />
                            </div>

                            {/* Message Skeleton */}
                            <div className="flex flex-col gap-2">
                                <Skeleton width="30%" />
                                <Skeleton variant="rounded" height={200} />
                            </div>
                        </div>
                    ) : (
                        // Loaded Content (Read Only)
                        !isCreateMode && !isEditing && displayTicket && (
                            <div className="flex flex-col gap-6 animate-fade-in">

                                {/* 2. Client / Requester Info (NEW) */}
                                <div className="bg-white p-3 rounded-xl border border-border shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <Avatar variant="rounded" sx={{ bgcolor: 'primary.light', color: 'primary.main' }}>
                                            <Business />
                                        </Avatar>
                                        <div className="flex flex-col">
                                            <Typography variant="caption" className="text-text-secondary">مقدم الطلب (العميل)</Typography>
                                            <div className="flex items-center gap-2">
                                                <Typography variant="subtitle2" className="font-bold text-text-main">
                                                    {requesterData ? `${requesterData.first_name} ${requesterData.last_name}` : 'غير معروف'}
                                                </Typography>
                                                {displayTicket.company && (
                                                    <Chip
                                                        label={displayTicket.company.name}
                                                        size="small"
                                                        variant="outlined"
                                                        className="text-xs h-5 bg-gray-50 border-gray-200 text-gray-500"
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* 3. Dates & Assignee Info */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                                    {/* Assignee */}
                                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 col-span-1 md:col-span-2 flex items-center gap-3">
                                        <Avatar sx={{ width: 32, height: 32, bgcolor: assigneeData ? 'secondary.main' : 'grey.400' }}>
                                            {assigneeData ? assigneeData.first_name[0] : <Person fontSize="small" />}
                                        </Avatar>
                                        <div className="overflow-hidden">
                                            <Typography variant="caption" className="text-gray-500 block">المسؤول عن الحل</Typography>
                                            <Typography variant="subtitle2" className="font-bold text-gray-800 truncate">
                                                {assigneeData ? `${assigneeData.first_name} ${assigneeData.last_name}` : 'غير مسند'}
                                            </Typography>
                                        </div>
                                    </div>

                                    {/* Priority */}
                                    <div className="bg-yellow-50 p-3 rounded-xl border border-yellow-100 flex items-center justify-between">
                                        <span className="text-xs font-bold text-yellow-800 opacity-70">الأولوية</span>
                                        <div className="flex items-center gap-1 font-bold text-yellow-700">
                                            <Flag fontSize="small" />
                                            <span className="text-sm">{t(`priority_${displayTicket.priority_id}`)}</span>
                                        </div>
                                    </div>

                                    {/* Status */}
                                    <div className="bg-background p-3 rounded-xl border border-border flex items-center justify-between">
                                        <span className="text-xs text-text-secondary font-bold">{t('table_header_status')}</span>
                                        <Chip
                                            label={displayTicket.status.name}
                                            size="small"
                                            color={displayTicket.status_id === 'resolved' ? 'success' : displayTicket.status_id === 'new' ? 'primary' : 'default'}
                                            variant="filled"
                                            className="font-bold"
                                        />
                                    </div>

                                    {/* Dates Section */}
                                    {/* Request Date */}
                                    <div className="bg-purple-50 p-3 rounded-xl border border-purple-100 flex items-center gap-2">
                                        <AccessTime className="text-purple-600" fontSize="small" />
                                        <div>
                                            <Typography variant="caption" className="text-purple-800/70 block">وقت الطلب</Typography>
                                            <Typography variant="subtitle2" className="font-bold text-purple-900" dir="ltr">
                                                {formatDateTime(displayTicket.request_date || displayTicket.created_at)}
                                            </Typography>
                                        </div>
                                    </div>

                                    {/* Scheduled Date */}
                                    <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 flex items-center gap-2">
                                        <Schedule className="text-blue-600" fontSize="small" />
                                        <div className="flex-1">
                                            <Typography variant="caption" className="text-blue-800/70 block">موعد التنفيذ</Typography>
                                            <Typography variant="subtitle2" className="font-bold text-blue-900" dir="ltr">
                                                {displayTicket.scheduled_at ? formatDateTime(displayTicket.scheduled_at) : 'غير محدد'}
                                            </Typography>
                                        </div>
                                    </div>

                                    {/* Start Time */}
                                    <div className="bg-teal-50 p-3 rounded-xl border border-teal-100 flex items-center gap-2">
                                        <PlayArrow className="text-teal-600" fontSize="small" />
                                        <div>
                                            <Typography variant="caption" className="text-teal-800/70 block">وقت البدء</Typography>
                                            <Typography variant="subtitle2" className="font-bold text-teal-900" dir="ltr">
                                                {formatDateTime(displayTicket.started_at)}
                                            </Typography>
                                        </div>
                                    </div>

                                    {/* End Time */}
                                    <div className="bg-gray-100 p-3 rounded-xl border border-gray-200 flex items-center gap-2">
                                        <Stop className="text-gray-600" fontSize="small" />
                                        <div>
                                            <Typography variant="caption" className="text-gray-700/70 block">وقت الانتهاء</Typography>
                                            <Typography variant="subtitle2" className="font-bold text-gray-900" dir="ltr">
                                                {formatDateTime(displayTicket.ended_at)}
                                            </Typography>
                                        </div>
                                    </div>

                                    {/* AnyDesk (Full Width) */}
                                    {displayTicket.remote_id && (
                                        <div className="col-span-1 md:col-span-2 bg-red-50 p-3 rounded-xl border border-red-100 flex items-center justify-between gap-2">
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
                                    )}
                                </div>

                                <Divider />

                                {/* 4. Message Body */}
                                <div className="flex flex-col gap-2">
                                    <Typography variant="subtitle2" className="text-text-secondary font-bold flex items-center gap-1">
                                        <Subject fontSize="small" /> نص البطاقة
                                    </Typography>
                                    <Box sx={{ bgcolor: 'var(--color-bg-main)', p: 3, borderRadius: '16px', border: '1px solid var(--color-border)', position: 'relative' }}>
                                        <FormatQuote sx={{ position: 'absolute', top: -5, left: 10, fontSize: '3rem', opacity: 0.1, transform: 'scaleX(-1)' }} />
                                        <Typography variant="body1" className="leading-loose whitespace-pre-wrap">{displayTicket.message}</Typography>
                                    </Box>
                                </div>

                                {/* 5. Resolution Note */}
                                {displayTicket.status_id === 'resolved' && displayTicket.resolution_note && (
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
                        )
                    )}

                    {/* Edit/Create Mode Form */}
                    {(isCreateMode || isEditing) && (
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
                                <Controller name="request_date" control={control} render={({ field }) => (
                                    <TextField {...field} type="datetime-local" label={t('label_request_date')} fullWidth InputLabelProps={{ shrink: true }} />
                                )} />
                            </div>
                        </div>
                    )}
                </Box>

                {/* === Footer Actions === */}
                <Box className="p-4 border-t border-border bg-background flex flex-col gap-3 z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">

                    {/* Create Mode Actions */}
                    {isCreateMode && (
                        <Button type="submit" variant="contained" fullWidth size="large" startIcon={<Send />} onClick={handleSubmit(handleFormSubmit)} loading={createMutation.isPending} className="bg-primary">
                            إرسال التذكرة
                        </Button>
                    )}

                    {/* Edit Mode Actions */}
                    {isEditing && !isCreateMode && (
                        <div className="grid grid-cols-2 gap-3">
                            <Button variant="outlined" color="inherit" onClick={handleCancelEdit} startIcon={<Cancel />}>
                                {t('btn_cancel') || 'إلغاء'}
                            </Button>
                            <Button type="submit" variant="contained" startIcon={<CheckCircle />} onClick={handleSubmit(handleFormSubmit)} loading={updateMutation.isPending} className="bg-primary">
                                {t('btn_save_changes') || 'حفظ التعديلات'}
                            </Button>
                        </div>
                    )}

                    {/* View Mode Actions */}
                    {!isCreateMode && !isEditing && !isLoadingData && (
                        <div className="flex flex-col gap-2">

                            {/* --- Client Actions (Ticket Owner) --- */}
                            {isRequester && (
                                <>
                                    {/* Case 1: Status is 'new' -> Update & Delete */}
                                    {displayTicket?.status_id === 'new' && (
                                        <div className="grid grid-cols-4 gap-2">
                                            <Button
                                                variant="contained" startIcon={<Edit />} onClick={handleEnableEdit}
                                                className="bg-primary hover:bg-primary-hover py-2 col-span-3"
                                            >
                                                {t('btn_update_ticket') || 'تحديث الطلب'}
                                            </Button>
                                            <Button
                                                variant="outlined" color="error" onClick={handleDeleteTicket}
                                                className="border-red-200 text-red-500 hover:bg-red-50 hover:border-red-300 py-2 col-span-1"
                                            >
                                                <Delete />
                                            </Button>
                                        </div>
                                    )}

                                    {/* Case 2: Status is 'resolved' -> Accept/Reject */}
                                    {displayTicket?.status_id === 'resolved' && (
                                        <div className="grid grid-cols-2 gap-3">
                                            <Button
                                                variant="contained" color="success" startIcon={<ThumbUp />} onClick={handleAcceptSolution}
                                                className="bg-green-600 hover:bg-green-700 py-2 font-bold"
                                            >
                                                {t('btn_accept_solution') || 'قبول الحل'}
                                            </Button>
                                            <Button
                                                variant="contained" color="error" startIcon={<ThumbDown />} onClick={handleRejectSolution}
                                                className="bg-red-600 hover:bg-red-700 py-2 font-bold"
                                            >
                                                {t('btn_reject_solution') || 'رفض الحل'}
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}
    
                            {/* --- Staff Actions --- */}
                            {displayTicket?.status_id !== 'resolved' && displayTicket?.status_id !== 'closed' && (
                                <>
                                    {/* Pull To My List */}
                                    {canPullToMyList && (
                                        <Button
                                            variant="outlined" fullWidth startIcon={<AssignmentInd />} onClick={handlePullToMyList}
                                            className="border-primary text-primary hover:bg-primary-50 py-2"
                                        >
                                            {t('btn_pull_to_my_list') || 'سحب إلى قائمتي'}
                                        </Button>
                                    )}

                                    {/* Assign To (Admin) */}
                                    {isAdmin && (
                                        <Button
                                            variant="outlined" fullWidth startIcon={<PersonAdd />} onClick={handleOpenAssign}
                                            className="border-gray-300 text-gray-700 hover:bg-gray-50 py-2"
                                        >
                                            {t('btn_assign_to') || 'إسناد إلى...'}
                                        </Button>
                                    )}

                                    {/* Management Actions (Schedule & Priority) */}
                                    {canManage && (
                                        <div className="grid grid-cols-2 gap-3">
                                            <Button
                                                variant="outlined"
                                                startIcon={<Schedule />}
                                                onClick={handleOpenSchedule}
                                                className="border-blue-200 text-blue-700 hover:bg-blue-50 py-2"
                                            >
                                                {t('action_schedule') || 'جدولة'}
                                            </Button>
                                            <Button
                                                variant="outlined"
                                                startIcon={<Flag />}
                                                onClick={handlePriorityClick}
                                                className="border-yellow-200 text-yellow-800 hover:bg-yellow-50 py-2"
                                            >
                                                {t('action_priority') || 'الأولوية'}
                                            </Button>
                                        </div>
                                    )}

                                    {/* Status Actions */}
                                    {canManage && (
                                        <div className="grid grid-cols-2 gap-3 mt-1">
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
                                </>
                            )}

                        </div>
                    )}
                </Box>
            </Drawer>

            {/* === Assign Popover === */}
            <Popover
                open={Boolean(assignAnchor)}
                anchorEl={assignAnchor}
                onClose={handleCloseAssign}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                PaperProps={{ sx: { width: 300, borderRadius: '12px', overflow: 'hidden' } }}
            >
                <Box className="p-3 bg-gray-50 border-b border-gray-200">
                    <Typography variant="subtitle2" className="font-bold mb-2 text-gray-700">{t('select_agent') || 'اختر موظفاً'}</Typography>
                    <TextField
                        size="small" fullWidth placeholder={t('search_agent') || "بحث..."}
                        value={agentSearch} onChange={(e) => setAgentSearch(e.target.value)}
                        autoFocus
                        InputProps={{
                            startAdornment: <InputAdornment position="start"><Search fontSize="small" className="text-gray-400" /></InputAdornment>,
                            className: "bg-white"
                        }}
                    />
                </Box>
                <Box className="max-h-[300px] overflow-y-auto">
                    {isLoadingAgents ? (
                        <Box className="flex justify-center p-4"><CircularProgress size={20} /></Box>
                    ) : agents.length > 0 ? (
                        agents.map((agent) => (
                            <MenuItem
                                key={agent.id}
                                onClick={() => handleAssignToAgent(agent.id)}
                                selected={assigneeData?.id === agent.id}
                                className="border-b border-gray-50 last:border-0 py-2"
                            >
                                <ListItemIcon>
                                    <Avatar sx={{ width: 30, height: 30, fontSize: 14, bgcolor: 'primary.light' }}>{agent.first_name[0]}</Avatar>
                                </ListItemIcon>
                                <ListItemText
                                    primary={`${agent.first_name} ${agent.last_name}`}
                                    secondary={agent.email}
                                />
                                {assigneeData?.id === agent.id && <Check fontSize="small" color="primary" />}
                            </MenuItem>
                        ))
                    ) : (
                        <Box className="p-4 text-center text-gray-400 text-xs">{t('no_results')}</Box>
                    )}
                </Box>
            </Popover>

            {/* === Resolution Dialog === */}
            <Dialog
                open={resolutionDialogOpen} onClose={() => setResolutionDialogOpen(false)}
                fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: '16px' } }}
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
                        autoFocus multiline rows={4} fullWidth
                        label={t('label_resolution_note')}
                        value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)}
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

            {/* === Rate Service Dialog === */}
            <Dialog
                open={rateDialogOpen}
                onClose={() => setRateDialogOpen(false)}
                maxWidth="xs" fullWidth
                PaperProps={{ sx: { borderRadius: '16px' } }}
            >
                <DialogTitle className="border-b border-border bg-gray-50 text-center">
                    <RateReview className="text-primary mb-1 text-3xl" />
                    <Typography variant="h6" className="font-bold text-text-main">{t('title_rate_service') || 'تقييم الخدمة'}</Typography>
                </DialogTitle>
                <DialogContent className="pt-6 flex flex-col items-center gap-4">
                    <Typography variant="body2" className="text-text-secondary text-center">
                        {t('desc_rate_service') || 'يرجى تقييم مستوى الخدمة المقدمة لحل هذه المشكلة'}
                    </Typography>

                    <Rating
                        name="service-rating"
                        value={rating}
                        onChange={(_, newValue) => setRating(newValue)}
                        size="large"
                        sx={{ fontSize: '3rem' }}
                    />

                    <TextField
                        fullWidth
                        multiline
                        rows={3}
                        placeholder={t('placeholder_feedback') || 'ملاحظات إضافية (اختياري)...'}
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        variant="outlined"
                        className="mt-2"
                    />
                </DialogContent>
                <DialogActions className="p-4 pt-0">
                    <Button onClick={() => setRateDialogOpen(false)} color="inherit" className="rounded-lg">{t('btn_cancel')}</Button>
                    <Button
                        onClick={handleConfirmAccept}
                        variant="contained"
                        disabled={!rating}
                        className="bg-primary hover:bg-primary-hover rounded-lg shadow-none px-6"
                    >
                        {t('btn_submit_rating') || 'إرسال التقييم'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* === Reject Solution Dialog === */}
            <Dialog
                open={rejectDialogOpen}
                onClose={() => setRejectDialogOpen(false)}
                maxWidth="xs" fullWidth
                PaperProps={{ sx: { borderRadius: '16px' } }}
            >
                <DialogTitle className="border-b border-border bg-red-50 flex items-center gap-2">
                    <ThumbDown className="text-red-600" />
                    <Typography variant="h6" className="font-bold text-red-900">{t('title_reject_solution') || 'رفض الحل'}</Typography>
                </DialogTitle>
                <DialogContent className="pt-6">
                    <Typography variant="body2" className="text-text-secondary mb-3">
                        {t('desc_reject_reason') || 'يرجى توضيح سبب رفض الحل المقدم:'}
                    </Typography>
                    <TextField
                        autoFocus
                        fullWidth
                        multiline
                        rows={4}
                        label={t('label_rejection_reason') || 'سبب الرفض'}
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        variant="outlined"
                        error={!rejectionReason.trim()}
                        helperText={!rejectionReason.trim() ? (t('err_reason_required') || 'هذا الحقل مطلوب') : ''}
                    />
                </DialogContent>
                <DialogActions className="p-4 pt-0">
                    <Button onClick={() => setRejectDialogOpen(false)} color="inherit" className="rounded-lg">{t('btn_cancel')}</Button>
                    <Button
                        onClick={handleConfirmReject}
                        variant="contained"
                        color="error"
                        disabled={!rejectionReason.trim()}
                        className="bg-red-600 hover:bg-red-700 rounded-lg shadow-none"
                    >
                        {t('btn_confirm_reject') || 'تأكيد الرفض'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* === Priority Menu === */}
            <Menu
                anchorEl={priorityAnchor}
                open={Boolean(priorityAnchor)}
                onClose={handlePriorityClose}
                PaperProps={{ sx: { width: 150, borderRadius: '12px' } }}
            >
                {['low', 'medium', 'high', 'urgent'].map((p) => (
                    <MenuItem key={p} onClick={() => handlePrioritySelect(p)}>
                        <ListItemIcon style={{ minWidth: 30 }}>
                            <Flag fontSize="small" className={
                                p === 'urgent' ? 'text-red-500' :
                                    p === 'high' ? 'text-orange-500' :
                                        p === 'medium' ? 'text-yellow-500' : 'text-blue-500'
                            } />
                        </ListItemIcon>
                        <ListItemText primary={t(`priority_${p}`)} />
                        {displayTicket?.priority_id === p && <Check fontSize="small" className="text-primary" />}
                    </MenuItem>
                ))}
            </Menu>

            {/* === Schedule Dialog === */}
            <Dialog
                open={scheduleDialogOpen}
                onClose={() => setScheduleDialogOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: '16px' } }}
            >
                <DialogTitle className="border-b border-border bg-gray-50 flex items-center gap-2">
                    <Schedule className="text-blue-600" />
                    <Typography variant="h6" className="font-bold text-text-main">{t('title_schedule_ticket') || 'جدولة المهمة'}</Typography>
                </DialogTitle>
                <DialogContent className="pt-6">
                    <Typography variant="body2" className="text-text-secondary mb-2">
                        {t('desc_schedule_ticket') || 'يرجى تحديد موعد وتوقيت تنفيذ هذه المهمة:'}
                    </Typography>
                    <TextField
                        type="datetime-local"
                        fullWidth
                        margin="dense"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        variant="outlined"
                        InputLabelProps={{ shrink: true }}
                    />
                </DialogContent>
                <DialogActions className="p-4 pt-0">
                    <Button onClick={() => setScheduleDialogOpen(false)} color="inherit" className="rounded-lg">{t('btn_cancel')}</Button>
                    <Button
                        onClick={handleSaveSchedule}
                        variant="contained"
                        className="bg-blue-600 hover:bg-blue-700 rounded-lg shadow-none"
                    >
                        {t('btn_save') || 'حفظ الموعد'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
};