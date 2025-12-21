import { useState, useMemo, useEffect } from 'react'; // أضفنا useEffect
import { useTranslation } from 'react-i18next';
import {
    Typography, IconButton, CircularProgress, Menu, MenuItem, ListItemIcon,
    ListItemText, Divider, Avatar, ListSubheader, Tooltip, Popover, TextField, InputAdornment, Box
} from '@mui/material';
import {
    MoreHoriz, ArrowForwardIos, FilterList,
    KeyboardArrowDown, KeyboardArrowUp,
    Check, Flag, Group, ArrowBack, ClearAll, Person
} from '@mui/icons-material';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

import { useTickets } from '../api/ticketsApi';
import { useAgents } from '@/features/agents/api/agentsApi';
import type { Ticket, TicketStatusObj, TicketFilters } from '../types';
import { TicketCard } from './TicketCard';
import { useAuthStore } from '@/stores/authStore';

const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

interface BoardColumnProps {
    statusObj: TicketStatusObj;
    globalFilters: TicketFilters;
    onTicketClick: (ticket: Ticket) => void;
}

export const BoardColumn = ({ statusObj, globalFilters, onTicketClick }: BoardColumnProps) => {
    const { t } = useTranslation();
    const user = useAuthStore((state) => state.user);

    // --- States ---
    const [page, setPage] = useState(1);
    const pageSize = 10;
    const [sortDesc, setSortDesc] = useState(true);

    const [localFilters, setLocalFilters] = useState<{
        priority_id?: string | null;
        assignee_id?: number | null;
        isMyTickets?: boolean;
    }>({});

    // Navigation States
    const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
    const [activeView, setActiveView] = useState<'main' | 'agents' | null>(null);

    // Search States
    const [agentSearch, setAgentSearch] = useState(''); // ما يكتبه المستخدم لحظياً
    const [debouncedSearch, setDebouncedSearch] = useState(''); // ما يرسل للـ API

    // --- 1. Debounce Logic ---
    // ننتظر 300 ملي ثانية بعد توقف الكتابة لتحديث debouncedSearch
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(agentSearch);
        }, 300);

        return () => {
            clearTimeout(handler);
        };
    }, [agentSearch]);

    // --- 2. API Call (Server-Side Search) ---
    // نمرر debouncedSearch للـ Hook بدلاً من جلب الكل
    const { data: agentsData, isLoading: isLoadingAgents } = useAgents(
        {
            is_active: true,
            search: debouncedSearch // البحث يتم في السيرفر
        },
        1,
        20 // نجلب أول 20 نتيجة فقط (Pagination داخل البحث اختياري)
    );

    const agents = agentsData?.data || [];

    // --- Filters Logic ---
    const columnFilters = useMemo(() => {
        const filters = { ...globalFilters, status_id: statusObj.id };
        if (localFilters.priority_id) filters.priority_id = localFilters.priority_id as any;

        if (localFilters.isMyTickets && user) {
            filters.assignee_id = user.id;
        } else if (localFilters.assignee_id) {
            filters.assignee_id = localFilters.assignee_id;
        }
        return filters;
    }, [globalFilters, statusObj.id, localFilters, user]);

    const columnSorting = useMemo(() => ([{ id: 'created_at', desc: sortDesc }]), [sortDesc]);

    const { data, isLoading, isFetching } = useTickets(columnFilters, page, pageSize, true, columnSorting);

    const tickets = data?.data || [];
    const total = data?.pagination?.total || 0;
    const totalPages = data?.pagination?.last_page || 1;

    const { setNodeRef } = useDroppable({ id: statusObj.id });

    // Styles
    const mainColor = statusObj.color || '#cccccc';
    const bgColor = hexToRgba(mainColor, 0.08);
    const borderColor = hexToRgba(mainColor, 0.3);
    const headerBg = hexToRgba(mainColor, 0.15);

    // --- Handlers ---
    const handleSortToggle = () => setSortDesc(!sortDesc);

    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setMenuAnchor(event.currentTarget);
        setActiveView('main');
    };

    const handleCloseAll = () => {
        setMenuAnchor(null);
        setActiveView(null);
        // setAgentSearch(''); // يمكن الاحتفاظ بنص البحث أو مسحه حسب التفضيل
    };

    const navigateToAgents = () => setActiveView('agents');

    const navigateBackToMain = () => {
        setActiveView('main');
        setAgentSearch(''); // تصفير البحث عند الرجوع
    };

    const updateFilter = (newFilters: Partial<typeof localFilters>) => {
        setLocalFilters(prev => ({ ...prev, ...newFilters }));
        setPage(1);
    };

    const selectAgent = (agentId: number) => {
        updateFilter({ assignee_id: agentId, isMyTickets: false });
        handleCloseAll();
    };

    const clearFilters = () => {
        setLocalFilters({});
        setPage(1);
        handleCloseAll();
    };

    const hasActiveFilters = Object.values(localFilters).some(v => v !== undefined && v !== null && v !== false);

    const selectedAgentName = useMemo(() => {
        if (localFilters.isMyTickets) return t('my_tickets');
        // ملاحظة: إذا كان الوكيل المختار غير موجود في القائمة الحالية (بسبب البحث)، 
        // قد تحتاج لجلب اسمه بشكل منفصل أو الاعتماد على البيانات الموجودة.
        // للتبسيط، سنعرضه إذا كان موجوداً في نتائج البحث الحالية.
        if (localFilters.assignee_id) {
            const agent = agents.find(a => a.id === localFilters.assignee_id);
            return agent ? `${agent.first_name} ${agent.last_name}` : t('agent_selected');
        }
        return null;
    }, [localFilters, agents, t]);

    return (
        <div
            className="flex flex-col h-full min-w-[320px] max-w-[320px] rounded-2xl overflow-hidden transition-all hover:shadow-md border"
            style={{ backgroundColor: bgColor, borderColor: borderColor }}
        >

            {/* Header */}
            <div className="p-3 border-b flex justify-between items-center backdrop-blur-sm" style={{ backgroundColor: headerBg, borderColor: borderColor, color: mainColor }}>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: mainColor }}></div>
                    <Typography variant="subtitle2" className="font-bold uppercase tracking-wide" style={{ color: '#333' }}>
                        {statusObj.name}
                    </Typography>
                    <span className="bg-white/80 px-2 py-0.5 rounded-full text-xs font-bold shadow-sm text-gray-700">{total}</span>
                </div>

                <div className="flex items-center">
                    <Tooltip title="ترتيب">
                        <IconButton size="small" onClick={handleSortToggle} className="opacity-60 hover:opacity-100">
                            {sortDesc ? <KeyboardArrowDown fontSize="small" /> : <KeyboardArrowUp fontSize="small" />}
                        </IconButton>
                    </Tooltip>

                    <IconButton size="small" className={`hover:opacity-100 ${hasActiveFilters ? 'text-primary opacity-100' : 'opacity-60'}`} onClick={handleMenuOpen}>
                        {hasActiveFilters ? <FilterList fontSize="small" /> : <MoreHoriz fontSize="small" />}
                    </IconButton>
                </div>
            </div>

            {/* === Main Menu === */}
            <Menu
                anchorEl={menuAnchor}
                open={Boolean(menuAnchor) && activeView === 'main'}
                onClose={handleCloseAll}
                PaperProps={{ sx: { minWidth: 220, borderRadius: '12px' } }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            >
                <MenuItem onClick={clearFilters} disabled={!hasActiveFilters}>
                    <ListItemIcon><ClearAll fontSize="small" className="text-red-500" /></ListItemIcon>
                    <ListItemText primary={t('clear_all_filters') || 'مسح الفلاتر'} />
                </MenuItem>

                {selectedAgentName && (
                    <Box className="px-4 py-2 bg-blue-50 text-xs text-blue-800 border-y border-blue-100">
                        فلتر مفعل: <b>{selectedAgentName}</b>
                    </Box>
                )}

                <Divider />
                <ListSubheader className="text-xs uppercase font-bold leading-8">{t('priority')}</ListSubheader>
                {['urgent', 'high', 'medium', 'low'].map((prio) => (
                    <MenuItem key={prio} onClick={() => updateFilter({ priority_id: localFilters.priority_id === prio ? null : prio })} dense>
                        <ListItemIcon>{localFilters.priority_id === prio ? <Check fontSize="small" color="primary" /> : <Flag fontSize="small" sx={{ opacity: 0.3 }} />}</ListItemIcon>
                        <ListItemText primary={t(`priority_${prio}`)} />
                    </MenuItem>
                ))}

                <Divider />
                <ListSubheader className="text-xs uppercase font-bold leading-8">{t('assignee')}</ListSubheader>

                <MenuItem onClick={() => updateFilter({ isMyTickets: !localFilters.isMyTickets, assignee_id: null })} dense>
                    <ListItemIcon>{localFilters.isMyTickets ? <Check fontSize="small" color="primary" /> : <Person fontSize="small" sx={{ opacity: 0.3 }} />}</ListItemIcon>
                    <ListItemText primary={t('my_tickets_only') || 'تذاكري فقط'} />
                </MenuItem>

                <MenuItem onClick={navigateToAgents} dense>
                    <ListItemIcon><Group fontSize="small" sx={{ opacity: 0.6 }} /></ListItemIcon>
                    <ListItemText primary={t('select_specific_agent') || 'اختر موظفاً محدداً...'} />
                    <ArrowForwardIos fontSize="inherit" sx={{ fontSize: 10, opacity: 0.5 }} />
                </MenuItem>
            </Menu>

            {/* === Agents View (Server-Side Search) === */}
            <Popover
                open={Boolean(menuAnchor) && activeView === 'agents'}
                anchorEl={menuAnchor}
                onClose={handleCloseAll}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                PaperProps={{ sx: { width: 250, borderRadius: '12px', overflow: 'hidden' } }}
            >
                {/* Header */}
                <Box className="flex items-center gap-1 p-2 bg-gray-50 border-b border-gray-200">
                    <IconButton size="small" onClick={navigateBackToMain}>
                        <ArrowBack fontSize="small" />
                    </IconButton>
                    <TextField
                        size="small"
                        fullWidth
                        placeholder={t('search') || "بحث..."}
                        value={agentSearch}
                        onChange={(e) => setAgentSearch(e.target.value)}
                        autoFocus
                        variant="standard"
                        InputProps={{
                            disableUnderline: true,
                            className: "text-sm px-1",
                            // إظهار مؤشر تحميل صغير داخل مربع البحث
                            endAdornment: isLoadingAgents && activeView === 'agents' ? (
                                <InputAdornment position="end"><CircularProgress size={16} /></InputAdornment>
                            ) : null
                        }}
                    />
                </Box>

                {/* Results List */}
                <Box className="max-h-[300px] overflow-y-auto min-h-[100px]">
                    {isLoadingAgents ? (
                        // Spinner أثناء تحميل القائمة لأول مرة
                        <Box className="flex justify-center items-center h-24 text-gray-400">
                            <CircularProgress size={20} />
                        </Box>
                    ) : agents.length > 0 ? (
                        agents.map((agent) => (
                            <MenuItem
                                key={agent.id}
                                onClick={() => selectAgent(agent.id)}
                                selected={localFilters.assignee_id === agent.id}
                                dense
                                className="border-b border-gray-50 last:border-0"
                            >
                                <ListItemIcon>
                                    <Avatar sx={{ width: 24, height: 24, fontSize: 12, bgcolor: localFilters.assignee_id === agent.id ? 'primary.main' : 'grey.300' }}>
                                        {agent.first_name[0]}
                                    </Avatar>
                                </ListItemIcon>
                                <ListItemText
                                    primary={`${agent.first_name} ${agent.last_name}`}
                                    primaryTypographyProps={{ fontSize: '0.85rem' }}
                                />
                                {localFilters.assignee_id === agent.id && <Check fontSize="small" color="primary" />}
                            </MenuItem>
                        ))
                    ) : (
                        <Box className="p-4 text-center text-gray-400 text-xs">
                            {agentSearch ? t('no_results') : t('type_to_search')}
                        </Box>
                    )}
                </Box>
            </Popover>

            {/* Body & Pagination (لم يتغير) */}
            <div ref={setNodeRef} className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                {isLoading && page === 1 ? (
                    <div className="flex justify-center items-center h-40"><CircularProgress size={24} style={{ color: mainColor }} /></div>
                ) : (
                    <SortableContext id={statusObj.id} items={tickets.map(t => t.id)} strategy={verticalListSortingStrategy}>
                        {tickets.map((ticket) => (
                            <TicketCard key={ticket.id} ticket={ticket} onClick={() => onTicketClick(ticket)} statusColor={mainColor} />
                        ))}
                    </SortableContext>
                )}
                {!isLoading && tickets.length === 0 && (
                    <div className="text-center py-8 border-2 border-dashed rounded-xl" style={{ borderColor: borderColor }}>
                        <Typography variant="caption" className="text-gray-400">{hasActiveFilters ? 'لا توجد نتائج' : 'لا توجد بطاقات'}</Typography>
                    </div>
                )}
            </div>

            <div className="p-2 border-t bg-white/40 backdrop-blur flex justify-between items-center text-xs" style={{ borderColor: borderColor }}>
                <IconButton size="small" disabled={page === 1 || isLoading} onClick={() => setPage(p => Math.max(1, p - 1))} className="hover:bg-white">
                    <ArrowForwardIos fontSize="inherit" className="rotate-180" />
                </IconButton>
                <span className="text-gray-600 font-medium">{isFetching ? <CircularProgress size={10} color="inherit" /> : `${page} / ${totalPages}`}</span>
                <IconButton size="small" disabled={page >= totalPages || isLoading} onClick={() => setPage(p => p + 1)} className="hover:bg-white">
                    <ArrowForwardIos fontSize="inherit" />
                </IconButton>
            </div>
        </div>
    );
};