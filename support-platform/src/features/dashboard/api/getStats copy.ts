import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import type { UserType } from '@/features/auth/types';

// واجهة بيانات الأدمن (شاملة)
interface AdminStats {
    type: 'admin';
    totalCompanies: number;
    activeTickets: number;
    totalRevenue: number;
    agentsPerformance: {
        id: number;
        name: string;
        type: UserType;
        avatar?: string;
        stats: {
            total: number;
            active: number;
            completed: number;
        };
    }[]; // <--- القائمة الجديدة
    // agentsPerformance: { name: string; solved: number }[];
}

// واجهة بيانات الموظف (شخصية)
interface AgentStats {
    id: number,
    name: string,
    type: UserType;
    myActiveTickets: number;
    mySolvedTickets: number;
    myPendingTickets: number;
    recentAssigned: any[];
}

// export interface DashboardStats {
//     totalCompanies: number;
//     totalUsers: number;
//     activeTickets: number;
//     pendingTickets: number;
//     ticketDistribution: { name: string; value: number; color: string; key: string }[];
//     agentsPerformance: AgentStats[]; // <--- القائمة الجديدة
// }

// دالة الجلب
const fetchDashboardStats = async (): Promise<AdminStats | AgentStats> => {
    await new Promise(resolve => setTimeout(resolve, 1000));

    const user = useAuthStore.getState().user;

    if (user?.type === 'agent') {
        return {
            type: 'agent',
            myActiveTickets: 12,
            mySolvedTickets: 45,
            myPendingTickets: 3,
            recentAssigned: []
        };
    }

    // الافتراضي للأدمن
    return {
        type: 'admin',
        totalCompanies: 25,
        activeTickets: 150,
        totalRevenue: 50000,
        // agentsPerformance: [
        //     { name: 'Sarah', solved: 20 },
        //     { name: 'Ahmed', solved: 15 }
        // ],
        // بيانات تجريبية للموظفين ومهامهم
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