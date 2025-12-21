export interface Agent {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    avatar?: string;
    is_active: boolean;
    type: 'agent';
    created_at: string;
}

export interface AgentFilters {
    search?: string;
    is_active?: boolean | 'all';
}

export interface AgentsResponse {
    data: Agent[];
    pagination: {
        total: number;
        last_page: number;
        current_page: number;
        next_page_url: string;
        per_page: number;
    };
}