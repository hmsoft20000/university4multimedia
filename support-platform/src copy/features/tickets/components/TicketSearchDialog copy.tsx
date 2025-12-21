import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button,
    TextField, Typography, IconButton, InputAdornment, Autocomplete, CircularProgress
} from '@mui/material';
import { Search, Clear, CalendarToday, Close, Business, Person } from '@mui/icons-material';
import type { TicketFilters } from '../types';

// Hooks
import { useAgents } from '@/features/agents/api/agentsApi';
import { useCompanies } from '@/features/companies/api/companiesApi';
import { useClients } from '@/features/companyUsers/api/clientsApi';

interface TicketSearchDialogProps {
    open: boolean;
    onClose: () => void;
    currentFilters: TicketFilters;
    onSearch: (filters: TicketFilters) => void;
}

export const TicketSearchDialog = ({ open, onClose, currentFilters, onSearch }: TicketSearchDialogProps) => {
    const { t } = useTranslation();

    // --- 1. Local Filter State ---
    const [localFilters, setLocalFilters] = useState<TicketFilters>(currentFilters);

    // --- 2. Search Terms States (ما يكتبه المستخدم) ---
    const [agentSearch, setAgentSearch] = useState('');
    const [companySearch, setCompanySearch] = useState('');
    const [clientSearch, setClientSearch] = useState('');

    // --- 3. Debounce Values (ما يرسل للـ API) ---
    const [debouncedAgentSearch, setDebouncedAgentSearch] = useState('');
    const [debouncedCompanySearch, setDebouncedCompanySearch] = useState('');
    const [debouncedClientSearch, setDebouncedClientSearch] = useState('');

    // Debounce Effect Helper
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedAgentSearch(agentSearch), 500);
        return () => clearTimeout(timer);
    }, [agentSearch]);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedCompanySearch(companySearch), 500);
        return () => clearTimeout(timer);
    }, [companySearch]);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedClientSearch(clientSearch), 500);
        return () => clearTimeout(timer);
    }, [clientSearch]);

    // --- 4. API Hooks with Search ---

    // أ) الموظفين (Agents)
    const { data: agentsData, isLoading: loadingAgents } = useAgents(
        { is_active: true, search: debouncedAgentSearch },
        1, 20 // جلب أول 20 نتيجة مطابقة
    );
    const agents = agentsData?.data || [];

    // ب) الشركات (Companies)
    const { data: companiesData, isLoading: loadingCompanies } = useCompanies(
        { search: debouncedCompanySearch }, // تأكد أن الـ API يدعم search
        1, 20
    );
    const companies = companiesData?.data || [];

    // ج) العملاء (Clients) - يعتمد على الشركة المختارة
    const { data: clientsData, isLoading: loadingClients } = useClients(
        {
            company_id: localFilters.company_id ? Number(localFilters.company_id) : undefined,
            search: debouncedClientSearch
        },
        1, 20,
        // يمكن تفعيل هذا السطر إذا أردت منع البحث حتى يتم اختيار شركة
        // enabled: !!localFilters.company_id 
    );
    const clients = clientsData?.data || [];

    // --- 5. Selected Objects State (للتحكم في عرض الـ Autocomplete) ---
    // نحتاج لتخزين الكائن كاملاً لكي يظهر الاسم في الحقل بدلاً من الـ ID
    const [selectedAgent, setSelectedAgent] = useState<any>(null);
    const [selectedCompany, setSelectedCompany] = useState<any>(null);
    const [selectedClient, setSelectedClient] = useState<any>(null);

    // Sync state when dialog opens
    useEffect(() => {
        if (open) {
            setLocalFilters(currentFilters);
            setAgentSearch('');
            setCompanySearch('');
            setClientSearch('');
        }
    }, [open, currentFilters]);

    // --- Handlers ---
    const handleChange = (key: keyof TicketFilters, value: any) => {
        setLocalFilters(prev => ({ ...prev, [key]: value }));
    };

    const handleCompanyChange = (newValue: any) => {
        setSelectedCompany(newValue);
        handleChange('company_id', newValue?.id || null);

        // عند تغيير الشركة، نصفر العميل
        setSelectedClient(null);
        handleChange('request_user_id', null);
        setClientSearch('');
    };

    const handleApply = () => {
        onSearch(localFilters);
        onClose();
    };

    const handleClear = () => {
        const cleared: TicketFilters = { search: '' };
        setLocalFilters(cleared);

        // تصفير الكائنات المختارة
        setSelectedAgent(null);
        setSelectedCompany(null);
        setSelectedClient(null);

        // تصفير نصوص البحث
        setAgentSearch('');
        setCompanySearch('');
        setClientSearch('');

        onSearch(cleared);
        onClose();
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="md"
            PaperProps={{ sx: { borderRadius: '16px' } }}
        >
            <DialogTitle className="border-b border-border flex justify-between items-center bg-gray-50/50">
                <div className="flex items-center gap-2">
                    <Search className="text-primary" />
                    <span className="font-bold text-text-main">{t('advanced_search')}</span>
                </div>
                <IconButton size="small" onClick={onClose}><Close /></IconButton>
            </DialogTitle>

            <DialogContent className="pt-6">

                {/* Grid Layout */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">

                    {/* === 1. المسؤول (Assignee) - Autocomplete === */}
                    <div className="md:col-span-2">
                        <Typography variant="subtitle2" className="text-gray-500 font-bold mb-2 border-b border-gray-100 pb-1">
                            {t('sec_responsibility') || 'المسؤولية'}
                        </Typography>
                    </div>

                    <div className="md:col-span-2">
                        <Autocomplete
                            options={agents}
                            getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
                            loading={loadingAgents}
                            value={selectedAgent} // للعرض
                            onChange={(_, newValue) => {
                                setSelectedAgent(newValue);
                                handleChange('assignee_id', newValue?.id || null);
                            }}
                            inputValue={agentSearch}
                            onInputChange={(_, newInputValue) => setAgentSearch(newInputValue)}
                            isOptionEqualToValue={(option, value) => option.id === value.id}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label={t('label_assignee')}
                                    size="small"
                                    fullWidth
                                    InputProps={{
                                        ...params.InputProps,
                                        startAdornment: (
                                            <>
                                                <InputAdornment position="start"><Person fontSize="small" className="text-gray-400" /></InputAdornment>
                                                {params.InputProps.startAdornment}
                                            </>
                                        ),
                                        endAdornment: (
                                            <>
                                                {loadingAgents ? <CircularProgress color="inherit" size={20} /> : null}
                                                {params.InputProps.endAdornment}
                                            </>
                                        ),
                                    }}
                                />
                            )}
                        />
                    </div>

                    {/* === 2. الشركة والعميل (Dependent Autocomplete) === */}
                    <div className="md:col-span-2 mt-2">
                        <Typography variant="subtitle2" className="text-gray-500 font-bold mb-2 border-b border-gray-100 pb-1">
                            {t('sec_company_client') || 'الجهة الطالبة'}
                        </Typography>
                    </div>

                    {/* اختيار الشركة */}
                    <Autocomplete
                        options={companies}
                        getOptionLabel={(option) => option.name}
                        loading={loadingCompanies}
                        value={selectedCompany}
                        onChange={(_, newValue) => handleCompanyChange(newValue)}
                        inputValue={companySearch}
                        onInputChange={(_, newInputValue) => setCompanySearch(newInputValue)}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label={t('label_company')}
                                size="small"
                                fullWidth
                                InputProps={{
                                    ...params.InputProps,
                                    startAdornment: (
                                        <>
                                            <InputAdornment position="start"><Business fontSize="small" className="text-gray-400" /></InputAdornment>
                                            {params.InputProps.startAdornment}
                                        </>
                                    ),
                                    endAdornment: (
                                        <>
                                            {loadingCompanies ? <CircularProgress color="inherit" size={20} /> : null}
                                            {params.InputProps.endAdornment}
                                        </>
                                    ),
                                }}
                            />
                        )}
                    />

                    {/* اختيار العميل */}
                    <Autocomplete
                        options={clients}
                        getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
                        loading={loadingClients}
                        value={selectedClient}
                        onChange={(_, newValue) => {
                            setSelectedClient(newValue);
                            handleChange('request_user_id', newValue?.id || null);
                        }}
                        inputValue={clientSearch}
                        onInputChange={(_, newInputValue) => setClientSearch(newInputValue)}
                        disabled={!localFilters.company_id} // معطل حتى يتم اختيار شركة
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label={t('label_requester')}
                                size="small"
                                fullWidth
                                helperText={!localFilters.company_id ? t('hint_select_company_first') || 'يرجى اختيار شركة أولاً' : ''}
                                InputProps={{
                                    ...params.InputProps,
                                    startAdornment: (
                                        <>
                                            <InputAdornment position="start"><Person fontSize="small" className="text-gray-400" /></InputAdornment>
                                            {params.InputProps.startAdornment}
                                        </>
                                    ),
                                    endAdornment: (
                                        <>
                                            {loadingClients ? <CircularProgress color="inherit" size={20} /> : null}
                                            {params.InputProps.endAdornment}
                                        </>
                                    ),
                                }}
                            />
                        )}
                    />

                    {/* === 3. التواريخ === */}
                    <div className="md:col-span-2 mt-2">
                        <Typography variant="subtitle2" className="text-gray-500 font-bold mb-2 border-b border-gray-100 pb-1">
                            {t('sec_dates') || 'التواريخ'}
                        </Typography>
                    </div>

                    <TextField
                        type="date"
                        fullWidth
                        label={t('label_request_date')}
                        InputLabelProps={{ shrink: true }}
                        value={localFilters.request_date || ''}
                        onChange={(e) => handleChange('request_date', e.target.value)}
                        size="small"
                    />

                    <TextField
                        type="date"
                        fullWidth
                        label={t('label_scheduled_at')}
                        InputLabelProps={{ shrink: true }}
                        value={localFilters.scheduled_at || ''}
                        onChange={(e) => handleChange('scheduled_at', e.target.value)}
                        size="small"
                    />

                    {/* === 4. مجال وقت بداية العمل === */}
                    <div className="md:col-span-2 mt-2">
                        <Typography variant="subtitle2" className="text-gray-500 font-bold mb-2 border-b border-gray-100 pb-1 flex items-center gap-2">
                            <CalendarToday fontSize="small" /> {t('sec_session_start_range') || 'وقت بداية العمل (من - إلى)'}
                        </Typography>
                    </div>

                    <TextField
                        type="datetime-local"
                        fullWidth
                        label={t('label_from')}
                        InputLabelProps={{ shrink: true }}
                        value={localFilters.session_started_from || ''}
                        onChange={(e) => handleChange('session_started_from', e.target.value)}
                        size="small"
                    />

                    <TextField
                        type="datetime-local"
                        fullWidth
                        label={t('label_to')}
                        InputLabelProps={{ shrink: true }}
                        value={localFilters.session_started_to || ''}
                        onChange={(e) => handleChange('session_started_to', e.target.value)}
                        size="small"
                    />

                    {/* === 5. مجال وقت نهاية العمل === */}
                    <div className="md:col-span-2 mt-2">
                        <Typography variant="subtitle2" className="text-gray-500 font-bold mb-2 border-b border-gray-100 pb-1 flex items-center gap-2">
                            <CalendarToday fontSize="small" /> {t('sec_session_end_range') || 'وقت نهاية العمل (من - إلى)'}
                        </Typography>
                    </div>

                    <TextField
                        type="datetime-local"
                        fullWidth
                        label={t('label_from')}
                        InputLabelProps={{ shrink: true }}
                        value={localFilters.session_ended_from || ''}
                        onChange={(e) => handleChange('session_ended_from', e.target.value)}
                        size="small"
                    />

                    <TextField
                        type="datetime-local"
                        fullWidth
                        label={t('label_to')}
                        InputLabelProps={{ shrink: true }}
                        value={localFilters.session_ended_to || ''}
                        onChange={(e) => handleChange('session_ended_to', e.target.value)}
                        size="small"
                    />

                </div>
            </DialogContent>

            <DialogActions className="p-4 border-t border-border bg-gray-50/50">
                <Button onClick={handleClear} color="error" startIcon={<Clear />}>
                    {t('btn_clear_filters')}
                </Button>
                <div className="flex-1"></div>
                <Button onClick={onClose} color="inherit" className="mr-2">
                    {t('btn_cancel')}
                </Button>
                <Button onClick={handleApply} variant="contained" startIcon={<Search />} className="bg-primary hover:bg-primary-hover px-6">
                    {t('btn_apply_search')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};