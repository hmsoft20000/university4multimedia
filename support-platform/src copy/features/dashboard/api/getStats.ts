import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import type { UserType } from '@/features/auth/types';

export interface AgentStat {
    id: number;
    name: string;
    type: UserType;
    avatar?: string;
    stats: {
        total: number;
        active: number;
        completed: number;
    };
}

export interface DashboardStats {
    totalCompanies: number;
    totalUsers: number;
    activeTickets: number;
    myActiveTickets: number;
    myPendingTickets: number;
    pendingTickets: number;
    mySolvedTickets: number;
    ticketDistribution: { name: string; value: number; color: string; key: string }[];
    agentsPerformance: AgentStat[]; // <--- القائمة الجديدة
}


// دالة الجلب
const fetchDashboardStats = async (): Promise<DashboardStats> => {
    await new Promise(resolve => setTimeout(resolve, 1000));

    const user = useAuthStore.getState().user;

    if (user?.type === 'agent') {
        return {
            myActiveTickets: 12,
            mySolvedTickets: 45,
            myPendingTickets: 3,


            totalCompanies: 12,
            totalUsers: 45,
            activeTickets: 8,
            pendingTickets: 3,
            ticketDistribution: [],
            agentsPerformance: []
        };
    }

    // الافتراضي للأدمن
    return {
        totalCompanies: 12,
        totalUsers: 45,
        activeTickets: 8,
        pendingTickets: 3,
        myActiveTickets: 0,
        myPendingTickets: 0,
        mySolvedTickets: 0,
        ticketDistribution: [
            { name: 'New', value: 3, color: '#10B981', key: 'ticket_status_new' },
            { name: 'In Progress', value: 8, color: '#F59E0B', key: 'ticket_status_in_progress' },
            { name: 'Resolved', value: 15, color: '#3B82F6', key: 'ticket_status_resolved' },
            { name: 'Closed', value: 10, color: '#6B7280', key: 'ticket_status_closed' },
        ],
        agentsPerformance: [
            {
                id: 1, name: 'سارة أحمد', type: 'agent',
                stats: { total: 45, active: 5, completed: 40 }
            },
            {
                id: 2, name: 'محمد علي', type: 'admin',
                stats: { total: 32, active: 8, completed: 24 }
            },
            {
                id: 3, name: 'Khaled Omar', type: 'client',
                stats: { total: 28, active: 12, completed: 16 }
            },
            {
                id: 4, name: 'Noura B.', type: 'admin_client',
                stats: { total: 15, active: 2, completed: 13 }
            },
        ]
    };
};

export const useDashboardStats = () => {
    return useQuery({
        queryKey: ['dashboard-stats'],
        queryFn: fetchDashboardStats
    });
};