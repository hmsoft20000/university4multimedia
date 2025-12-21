import type { Company } from "@/features/companies/types";

export interface Client {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    company?: Company;
    company_id?: number;
    type: 'client';
    avatar?: string;
    assigned_tickets?: number;
    last_active?: string;
}

export interface ClientFilters {
    search: string;
    is_active?: boolean | 'all';
    company_id?: number;
}

export interface ClientsResponse {
    data: Client[];
    pagination: {
        total: number;
        last_page: number;
        current_page: number;
        next_page_url: string;
        per_page: number;
    };
}