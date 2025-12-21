import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import type { Client, ClientFilters, ClientsResponse } from '../types';
import { buildQueryParams, type FilterOption, type AdvancedFilter, type SortOption } from '@/utils/apiHelpers';


export const fetchClients = async (
    filters: ClientFilters,
    page = 1,
    perPage = 10
): Promise<ClientsResponse> => {

    const apiFilters: FilterOption[] = [];

    apiFilters.push({
        id: 'type',
        value: 'client',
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

    if (filters.company_id) {
        apiFilters.push({ id: 'company_id', value: filters.company_id, filterFns: 'equals' });
    }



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

export const getClient = async (id: number | string): Promise<Client> => {
    const response = await api.get(`/user/${id}`);
    return response.data.data || response.data;
};

export const createClient = async (data: Partial<Client>): Promise<Client> => {
    const payload = { ...data, type: 'client' };
    const response = await api.post('/user', payload);
    return response.data;
};

export const updateClient = async (data: Partial<Client>): Promise<Client> => {
    if (!data.id) throw new Error("ID required");
    const response = await api.post(`/user/${data.id}`, data);
    return response.data;
};

export const deleteClient = async (id: number): Promise<void> => {
    await api.delete(`/user/${id}`);
};

// --- Hooks ---

export const useClients = (filters: ClientFilters, page: number = 1, perPage: number = 10) => {
    return useQuery({
        queryKey: ['clients', filters, page, perPage],
        queryFn: () => fetchClients(filters, page, perPage),
        placeholderData: (prev) => prev,

    });
};

export const useClient = (id: number | string | null) => {
    return useQuery({
        queryKey: ['client', id],
        queryFn: () => getClient(id!),
        enabled: !!id,
        staleTime: 0,
    });
};

export const useCreateClient = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createClient,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients',] }),
    });
};

export const useUpdateClient = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateClient,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
    });
};

export const useDeleteClient = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteClient,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
    });
};