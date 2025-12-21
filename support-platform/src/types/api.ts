export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface ApiResponse<T = any> {
    message: string;
    data: T;
    errors: any[];
    state: number;
    success: boolean;
    pagination?: PaginationMeta | null;
}