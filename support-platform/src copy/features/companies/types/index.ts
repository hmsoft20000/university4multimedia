export type CompanyStatus = 'active' | 'inactive' | 'suspended' | 'pending' | 'rejected'
    ;
export interface CompanyAdmin {
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    password?: string;
    password_confirmation?: string;
}

export interface Company {
    id: string;
    name: string;
    code: string;
    notes?: string;
    expired_at: string;
    admin: CompanyAdmin|null;
    logo?: string;

    // حقول للعرض في الجدول فقط (Read-only)
    usersCount?: number;
    joinedAt?: string;
    status?: CompanyStatus;
}

export interface CompanyFilters {
    search: string;
    is_active?: boolean;
}

export interface CompaniesResponse {
    data: Company[];
    pagination: {
        total: number;
        last_page: number;
        current_page: number;
        next_page_url: string;
        per_page: number;
    };
}