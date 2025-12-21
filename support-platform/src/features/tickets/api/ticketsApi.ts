import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import type { Ticket, TicketFilters, TicketsResponse, TicketStatusesResponse, TicketPrioritiesResponse } from '../types';
import { buildQueryParams, type FilterOption, type AdvancedFilter, type SortOption } from '@/utils/apiHelpers';

// 1. جلب التذاكر
export const fetchTickets = async (
    filters: TicketFilters,
    page = 1,
    perPage = 10,
    customSorting?: SortOption[]
): Promise<TicketsResponse> => {

    const apiFilters: FilterOption[] = [];

    // فلتر الحالة
    if (filters.status_id && filters.status_id !== 'all') {
        apiFilters.push({ id: 'status_id', value: filters.status_id, filterFns: 'equals' });
    }

    // فلتر الأولوية
    if (filters.priority_id && filters.priority_id !== 'all') {
        apiFilters.push({ id: 'priority_id', value: filters.priority_id, filterFns: 'equals' });
    }

    // فلتر الشركة (إذا تم اختياره)
    if (filters.company_id && filters.company_id !== 'all') {
        apiFilters.push({ id: 'company_id', value: filters.company_id, filterFns: 'equals' });
    }

    // فلتر المسؤول
    if (filters.assignee_id) {
        apiFilters.push({ id: 'assignee_id', value: filters.assignee_id, filterFns: 'equals' });
    }
    
    if (filters.request_user_id) {
        apiFilters.push({ id: 'request_user_id', value: filters.request_user_id, filterFns: 'equals' });
    }

    if (filters.scheduled_at_from) {
        apiFilters.push({ id: 'scheduled_at', value: filters.scheduled_at_from, filterFns: 'greaterThanOrEqualTo' });
    }
    if (filters.scheduled_at_to) {
        apiFilters.push({ id: 'scheduled_at', value: filters.scheduled_at_to, filterFns: 'lessThanOrEqualTo' });
    }

    if (filters.request_date_from) {
        apiFilters.push({ id: 'request_date', value: filters.request_date_from, filterFns: 'greaterThanOrEqualTo' });
    }
    if (filters.request_date_to) {
        apiFilters.push({ id: 'request_date', value: filters.request_date_to, filterFns: 'lessThanOrEqualTo' });
    }

    if (filters.session_started_from) {
        apiFilters.push({ id: 'started_at', value: filters.session_started_from, filterFns: 'greaterThanOrEqualTo' });
    }
    if (filters.session_started_to) {
        apiFilters.push({ id: 'started_at', value: filters.session_started_to, filterFns: 'lessThanOrEqualTo' });
    }

    if (filters.session_ended_from) {
        apiFilters.push({ id: 'finished_at', value: filters.session_ended_from, filterFns: 'greaterThanOrEqualTo' });
    }
    if (filters.session_ended_to) {
        apiFilters.push({ id: 'finished_at', value: filters.session_ended_to, filterFns: 'lessThanOrEqualTo' });
    }


    // البحث المتقدم (في نص الرسالة أو رقم التذكرة)
    let advancedFilter: AdvancedFilter | undefined;
    if (filters.search) {
        advancedFilter = {
            condition: 'OR',
            rules: [
                { id: 'message', filterFns: 'contains', value: filters.search },
                { id: 'remote_id', filterFns: 'contains', value: filters.search },
                { id: 'code', filterFns: 'contains', value: filters.search },
            ]
        };
    }

    // الترتيب: الأحدث أولاً
    // Default sorting if not provided
    const sorting: SortOption[] = customSorting || [
        { id: 'created_at', desc: true }
    ];

    // الحقول المطلوبة (لتحسين الأداء)
    const fields = [
        'id',
        'code',
        'remote_id',
        'message',
        'status',
        'status_id',
        'requester',
        'assignee',
        'priority_id',
        'priority',
        'company_id',
        'assignee_id',
        'remote_id',
        'scheduled_at',
        'created_at',
        'company',
    ];

    const queryParams = buildQueryParams({
        page, perPage, filters: apiFilters, advanceFilter: advancedFilter, sorting, fields: fields
    });

    const response = await api.get(`/support-tickets?${queryParams.toString()}`);
    return response.data;
};

// 2. إنشاء تذكرة
export const createTicket = async (data: Partial<Ticket>): Promise<Ticket> => {
    const response = await api.post('/support-tickets', data);
    return response.data;
};

// 3. تحديث تذكرة (تغيير حالة، إسناد، إلخ)
export const updateTicket = async (data: Partial<Ticket>): Promise<Ticket> => {
    if (!data.id) throw new Error("Ticket ID required");
    const response = await api.post(`/support-tickets/${data.id}`, data);
    return response.data;
};

// 4. حذف تذكرة
export const deleteTicket = async (id: number | string): Promise<void> => {
    await api.delete(`/support-tickets/${id}`);
};

export const getTicket = async (id: number | string): Promise<Ticket> => {
    const response = await api.get(`/support-tickets/${id}`);
    return response.data.data;
};

export const getTicketStatuses = async (): Promise<TicketStatusesResponse> => {
    const sorting: SortOption[] = [{ id: 'sort_number', desc: false }];

    const queryParams = buildQueryParams({
        sorting: sorting,
        fields: ['id', 'name', 'color', 'sort_number', 'tickets_count'],
    });
    const response = await api.get(`/support-ticket-status?${queryParams.toString()}`);
    return response.data;
};

export const getTicketPriorities = async (): Promise<TicketPrioritiesResponse> => {
    const response = await api.get('/priority');
    return response.data;
};

// --- Hooks ---

export const useTickets = (
    filters: TicketFilters,
    page: number = 1,
    perPage: number = 50,
    enabled: boolean = true,
    sorting?: SortOption[]
) => {
    return useQuery({
        queryKey: ['support-tickets', filters, page, perPage, sorting],
        queryFn: () => fetchTickets(filters, page, perPage, sorting),
        enabled: enabled,
        placeholderData: (prev) => prev,
    });
};

export const useCreateTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createTicket,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['support-tickets'] }),
    });
};

export const useUpdateTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateTicket,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['support-tickets'] }),
    });
};

export const useDeleteTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteTicket,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['support-tickets'] }),
    });
};

export const useTicket = (id: number | string | undefined | null) => {
    return useQuery({
        queryKey: ['support-ticket', id],
        queryFn: () => getTicket(id!),
        enabled: !!id,
        staleTime: 0,
        gcTime: 0,
        retry: 1,
    });
};

export const useTicketStatuses = () => {
    return useQuery({
        queryKey: ['ticket-statuses'],
        queryFn: getTicketStatuses,
        staleTime: 1000 * 60 * 60, // ساعة كاملة (البيانات لا تتغير كثيراً)
    });
};

export const useTicketPriorities = () => {
    return useQuery({
        queryKey: ['ticket-priorities'],
        queryFn: getTicketPriorities,
        staleTime: 1000 * 60 * 60,
    });
};
