import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios'; // تأكد من استيراد الانستانس الذي يحتوي على التوكن
import type { Company, CompanyFilters, CompaniesResponse } from '../types';
import { buildQueryParams, type FilterOption, type AdvancedFilter, type SortOption } from '@/utils/apiHelpers';

// --- API Functions ---

// 1. دالة الجلب مع الفلترة والتقسيم
export const fetchCompanies = async (
    filters: CompanyFilters,
    page = 1,
    perPage = 10
): Promise<CompaniesResponse> => {

    // أ) تجهيز الفلاتر البسيطة (Base64 Filters)
    const apiFilters: FilterOption[] = [];

    // فلتر الحالة (Active / Inactive)
    if (filters.is_active !== undefined) {
        apiFilters.push({
            id: 'is_active',
            value: filters.is_active ? 1 : 0, // تحويل true/false إلى 1/0 إذا كان الباك اند يطلب ذلك
            filterFns: 'equals'
        });
    }

    // ب) البحث المتقدم (Advanced Filter)
    let advancedFilter: AdvancedFilter | undefined;

    if (filters.search) {
        advancedFilter = {
            condition: 'OR', // البحث في الاسم أو الكود
            rules: [
                {
                    id: 'name',
                    filterFns: 'contains', // استخدام contains للبحث الجزئي
                    value: filters.search
                },
                {
                    id: 'code',
                    filterFns: 'contains',
                    value: filters.search
                }
            ]
        };
    }

    // ج) الترتيب (Sorting)
    const sorting: SortOption[] = [
        { id: 'created_at', desc: true } // الأحدث أولاً
    ];

    // د) الحقول المطلوبة (Fields) - لتحسين الأداء
    const fields = ['id', 'name', 'code', 'logo', 'is_active', 'created_at', 'admin.first_name', 'admin.last_name'];

    // هـ) بناء الرابط باستخدام الـ Helper الخاص بنا
    const queryParams = buildQueryParams({
        page,
        perPage,
        filters: apiFilters,
        advanceFilter: advancedFilter,
        sorting,
        fields
    });

    // و) الطلب الفعلي
    // النتيجة ستكون: /company?page=1&perPage=10&filters=...&sorting=...
    const response = await api.get(`/company?${queryParams.toString()}`);
    return response.data;
};

// 2. إنشاء شركة
export const createCompany = async (data: Partial<Company>): Promise<Company> => {
    const response = await api.post('/company', data);
    return response.data;
};

// 3. تحديث شركة
export const updateCompany = async (data: Partial<Company>): Promise<Company> => {
    if (!data.id) throw new Error("Company ID is required for update");
    const response = await api.put(`/company/${data.id}`, data);
    return response.data;
};

// 4. حذف شركة
export const deleteCompany = async (id: number): Promise<void> => {
    await api.delete(`/company/${id}`);
};


export const getCompany = async (id: number | string): Promise<Company> => {
    const response = await api.get(`/company/${id}`);
    return response.data.data;
};


// --- Hooks ---

export const useCompany = (id: number | string | null) => {
    return useQuery({
        queryKey: ['company', id],
        queryFn: () => getCompany(id!),
        enabled: !!id,
        staleTime: 0,
    });
};

export const useCompanies = (filters: CompanyFilters, page: number = 1, perPage: number = 10) => {
    return useQuery({
        // نضع الـ page و perPage في مفتاح الكاش ليعيد التحميل عند تغيير الصفحة
        queryKey: ['companies', filters, page, perPage],
        queryFn: () => fetchCompanies(filters, page, perPage),
        // خيارات إضافية مفيدة
        placeholderData: (previousData) => previousData, // يحافظ على البيانات القديمة أثناء تحميل الصفحة الجديدة (UX أفضل)
    });
};

export const useCreateCompany = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCompany,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['companies'] });
        },
    });
};

export const useUpdateCompany = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateCompany,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['companies'] });
        },
    });
};

export const useDeleteCompany = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteCompany,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['companies'] });
        },
    });
};