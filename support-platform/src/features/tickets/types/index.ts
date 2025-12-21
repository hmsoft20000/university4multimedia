import type { Company } from "@/features/companies/types";
import type { Agent } from "@/features/agents/types"; // أو User
import type { Client } from "@/features/companyUsers/types";

export type TicketPriorityKey = 'low' | 'medium' | 'high' | 'urgent';

export interface TicketPriorityObj {
    key: TicketPriorityKey;
    name: string;
    color: string;
    sort_number: number;
}

export interface Ticket {
    id: number;
    code: string;
    remote_id: string;
    message: string;
    status: TicketStatusObj;
    status_id: string;
    priority_id: string; // The key from priority object
    priority?: TicketPriorityObj; // Optional if included

    company_id: number;
    company?: Company;

    assignee_id?: number | null;
    assignee?: Agent | null;

    assignee_user_id?: number | null;
    assignee_user?: Agent | null;
    scheduled_at?: string | null;
    started_at?: string | null;
    ended_at?: string | null;
    resolution_note?: string;
    request_date: string;

    requester: Client;

    created_at: string;
    updated_at: string;

    // Action specific fields (transient)
    action?: 'close' | 'reject' | 'resolve';
    rating?: number;
    feedback?: string;
    rejection_reason?: string;
}

export interface TicketFilters {
    search?: string;
    status_id?: string;
    priority_id?: string;
    company_id?: number | string | null;
    assignee_id?: number | string | null;

    request_user_id?: number | string | null;
    
    request_date_from?: string;
    request_date_to?: string;
    
    scheduled_at_from?: string;
    scheduled_at_to?: string;

    session_started_from?: string;
    session_started_to?: string;

    session_ended_from?: string;
    session_ended_to?: string;
}

export interface TicketsResponse {
    data: Ticket[];
    pagination: {
        total: number;
        last_page: number;
        current_page: number;
        per_page: number;
        next_page_url: string;
    };
}

export interface TicketStatusObj {
    id: string;
    name: string;
    color: string;
    sort_number: number;
    ticket_count: number;
}

export interface TicketStatusesResponse {
    data: TicketStatusObj[];
}

export interface TicketPrioritiesResponse {
    data: TicketPriorityObj[];
}
