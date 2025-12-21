import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import type { Agent, AgentFilters, AgentsResponse } from '../types';
import { buildQueryParams, type FilterOption, type AdvancedFilter, type SortOption } from '@/utils/apiHelpers';

// 1. جلب الوكلاء (Users with type='agent')
export const fetchAgents = async (
    filters: AgentFilters,
    page = 1,
    perPage = 10
): Promise<AgentsResponse> => {

    const apiFilters: FilterOption[] = [];

    // === هام جداً: إجبار النوع ليكون agent ===
    apiFilters.push({
        id: 'type',
        value: 'agent',
        filterFns: 'equals'
    });

    // فلتر الحالة
    if (filters.is_active !== undefined && filters.is_active !== 'all') {
        apiFilters.push({
            id: 'is_active',
            value: filters.is_active ? 1 : 0,
            filterFns: 'equals'
        });
    }

    // البحث المتقدم
    let advancedFilter: AdvancedFilter | undefined;
    if (filters.search) {
        advancedFilter = {
            condition: 'OR',
            rules: [
                { id: 'first_name', filterFns: 'contains', value: filters.search },
                { id: 'last_name', filterFns: 'contains', value: filters.search },
                { id: 'email', filterFns: 'contains', value: filters.search },
                { id: 'mobile', filterFns: 'contains', value: filters.search }
            ]
        };
    }

    const sorting: SortOption[] = [{ id: 'created_at', desc: true }];
    const fields = ['id', 'first_name', 'last_name', 'email', 'mobile', 'avatar', 'is_active', 'created_at', 'type'];

    const queryParams = buildQueryParams({
        page, perPage, filters: apiFilters, advanceFilter: advancedFilter, sorting, fields
    });

    const response = await api.get(`/user?${queryParams.toString()}`);
    return response.data;
};

// 2. جلب وكيل واحد
export const getAgent = async (id: number | string): Promise<Agent> => {
    const response = await api.get(`/user/${id}`);
    return response.data.data || response.data;
};

// 3. إنشاء وكيل (Create User with type agent)
export const createAgent = async (data: Partial<Agent>): Promise<Agent> => {
    // نضمن إرسال النوع
    const payload = { ...data, type: 'agent', is_active: true };
    const response = await api.post('/user', payload);
    return response.data;
};

// 4. تحديث
export const updateAgent = async (data: Partial<Agent>): Promise<Agent> => {
    if (!data.id) throw new Error("ID required");
    const response = await api.post(`/user/${data.id}`, data);
    return response.data;
};

// 5. حذف
export const deleteAgent = async (id: number): Promise<void> => {
    await api.delete(`/user/${id}`);
};

// --- Hooks ---

export const useAgents = (filters: AgentFilters, page: number = 1, perPage: number = 10) => {
    return useQuery({
        queryKey: ['agents', filters, page, perPage],
        queryFn: () => fetchAgents(filters, page, perPage),
        placeholderData: (prev) => prev,
    });
};

export const useAgent = (id: number | string | null) => {
    return useQuery({
        queryKey: ['agent', id],
        queryFn: () => getAgent(id!),
        enabled: !!id,
        staleTime: 0,
    });
};

export const useCreateAgent = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createAgent,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['agents'] }),
    });
};

export const useUpdateAgent = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateAgent,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['agents'] }),
    });
};

export const useDeleteAgent = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteAgent,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['agents'] }),
    });
};