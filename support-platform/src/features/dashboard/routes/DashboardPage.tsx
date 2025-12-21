import { useTranslation } from 'react-i18next';
import { useDashboardStats } from '../api/getStats';
import { StatsCard } from '../components/StatsCard'; // افترض وجوده
import { Business, ConfirmationNumber, CheckCircle, RocketLaunch, HourglassEmpty, People } from '@mui/icons-material';
import { Avatar, Chip, List, ListItem, ListItemAvatar, ListItemText, Paper, Typography } from '@mui/material';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { useAuthStore } from '@/stores/authStore';
import { useMemo } from 'react';
import type { UserType } from '@/features/auth/types';

export const DashboardPage = () => {
    const { t } = useTranslation();

    const { user } = useAuthStore();

    const useType: UserType = useMemo(() => user?.type, [user]);

    const { data: stats, isLoading } = useDashboardStats();

    const chartData = stats?.ticketDistribution.map(item => ({
        ...item,
        name: t(item.key)
    })) || [];


    if (isLoading) return <div>Loading...</div>;

    return (
        <div className="space-y-6 animate-fade-in">

            {/* 1. Header Section */}
            <div className="flex justify-between items-end">
                <div>
                    <Typography variant="h5" className="font-bold text-text-main mb-1 flex items-center gap-2 font-sans">
                        {t('dashboard_welcome_title')}
                        <RocketLaunch className="text-primary text-2xl animate-bounce" />
                    </Typography>
                    <Typography variant="body2" className="text-text-secondary font-sans">
                        {t('dashboard_welcome_subtitle')}
                    </Typography>
                </div>
            </div>
            {/* <h1 classNam.e="text-2xl font-bold text-text-main">{t('dashboard')}</h1> */}


            {/* 2. Stats Grid */}

            {/* --- عرض خاص بالموظف (Agent View) --- */}
            {useType === 'agent' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <StatsCard
                        title="مهامي النشطة"
                        value={stats.myActiveTickets}
                        icon={<ConfirmationNumber />}
                        bgColorClass="bg-blue-50" iconColorClass="text-blue-600"
                    />
                    <StatsCard
                        title="تم حلها بواسطتي"
                        value={stats.mySolvedTickets}
                        icon={<CheckCircle />}
                        bgColorClass="bg-green-50" iconColorClass="text-green-600"
                    />
                    {/* يمكن إضافة جدول بآخر التذاكر المسندة لي هنا */}
                </div>
            )}

            {/* --- عرض خاص بالأدمن (Admin View) --- */}
            {useType === 'admin' && (
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                    <StatsCard
                        title={t('stat_total_companies')}
                        value={stats?.totalCompanies || 0}
                        icon={<Business fontSize="medium" />}
                        bgColorClass="bg-soft-blue"
                        iconColorClass="text-status-blue"
                        loading={isLoading}
                    />
                    <StatsCard
                        title={t('stat_total_companies')}
                        value={stats?.totalCompanies || 0}
                        icon={<Business fontSize="medium" />}
                        bgColorClass="bg-soft-blue"
                        iconColorClass="text-status-red"
                        loading={isLoading}
                    />
                    <StatsCard
                        title={t('stat_active_tickets')}
                        value={stats?.activeTickets || 0}
                        icon={<HourglassEmpty fontSize="medium" />}
                        bgColorClass="bg-soft-orange"
                        iconColorClass="text-status-orange"
                        loading={isLoading}
                    />
                    <StatsCard
                        title={t('stat_pending_tickets')}
                        value={stats?.pendingTickets || 0}
                        icon={<ConfirmationNumber fontSize="medium" />}
                        bgColorClass="bg-soft-red"
                        iconColorClass="text-status-red"
                        loading={isLoading}
                    />
                    <StatsCard
                        title={t('stat_total_users')}
                        value={stats?.totalUsers || 0}
                        icon={<People fontSize="medium" />}
                        bgColorClass="bg-soft-green"
                        iconColorClass="text-status-green"
                        loading={isLoading}
                    />
                </div>
            )}


            {/* 3. Charts & Lists Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Agents Performance List */}
                <Paper elevation={0} className="p-6 rounded-2xl border border-border bg-background-paper lg:col-span-1 h-full flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <Typography variant="h6" className="font-bold text-text-main font-sans">
                            {t('employees_stats_title')}
                        </Typography>
                        <Chip label={stats?.agentsPerformance.length || 0} size="small" color="primary" className="font-bold" />
                    </div>

                    <List className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
                        {isLoading ? (
                            <Typography className="text-text-secondary text-center py-4">Loading...</Typography>
                        ) : (
                            stats?.agentsPerformance.map((agent) => (
                                <ListItem key={agent.id} className="px-0 py-3 border-b border-border last:border-0 flex-col items-start gap-3">
                                    <div className="flex items-center w-full gap-3">
                                        <ListItemAvatar>
                                            <Avatar
                                                src={agent.avatar}
                                                alt={agent.name}
                                                className="bg-primary/10 text-primary font-bold"
                                                variant="rounded"
                                            >
                                                {agent.name[0].toUpperCase()}
                                            </Avatar>
                                        </ListItemAvatar>
                                        <ListItemText
                                            primary={<span className="font-bold text-text-main font-sans text-sm">{agent.name}</span>}
                                            secondary={<span className="text-xs text-text-secondary font-sans">{agent.type}</span>}
                                        />
                                        <div className="text-center bg-background px-2 py-1 rounded-lg">
                                            <span className="block text-xs text-text-secondary font-sans">{t('employee_tasks_total')}</span>
                                            <span className="font-bold text-primary text-sm">{agent.stats.total}</span>
                                        </div>
                                    </div>

                                    <div className="w-full pl-[56px]">
                                        <div className="flex justify-between text-[10px] text-text-secondary mb-1 font-sans">
                                            <span>{t('employee_tasks_active')}: <span className="text-status-orange font-bold">{agent.stats.active}</span></span>
                                            <span>{t('employee_tasks_completed')}: <span className="text-status-green font-bold">{agent.stats.completed}</span></span>
                                        </div>
                                        <div className="flex h-1.5 w-full rounded-full overflow-hidden bg-background">
                                            <div
                                                className="bg-status-green h-full"
                                                style={{ width: `${(agent.stats.completed / agent.stats.total) * 100}%` }}
                                            />
                                            <div
                                                className="bg-status-orange h-full"
                                                style={{ width: `${(agent.stats.active / agent.stats.total) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                </ListItem>
                            ))
                        )}
                    </List>
                </Paper>

                {/* Donut Chart */}
                <Paper elevation={0} className="p-6 rounded-2xl border border-border bg-background-paper lg:col-span-2 h-full flex flex-col min-h-[400px]">
                    <div className="mb-6">
                        <Typography variant="h6" className="font-bold text-text-main font-sans">
                            {t('chart_tickets_status')}
                        </Typography>
                        <Typography variant="body2" className="text-text-secondary font-sans">
                            {t('chart_tickets_subtitle')}
                        </Typography>
                    </div>

                    <div className="flex-1 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={120}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                    ))}
                                </Pie>
                                <RechartsTooltip
                                    contentStyle={{ borderRadius: '12px', border: '1px solid var(--color-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', backgroundColor: 'var(--color-bg-paper)' }}
                                    itemStyle={{ fontFamily: 'Cairo, sans-serif', color: 'var(--color-text-main)' }}
                                />
                                <Legend
                                    verticalAlign="bottom"
                                    height={36}
                                    iconType="circle"
                                    formatter={(value) => <span className="text-text-secondary font-sans mx-2">{value}</span>}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </Paper>

            </div>
        </div>
    );
};