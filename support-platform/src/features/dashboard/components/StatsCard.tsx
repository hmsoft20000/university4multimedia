import type { ReactNode } from 'react';
import { Paper, Typography, Skeleton } from '@mui/material';

interface StatsCardProps {
    title: string;
    value: number | string;
    icon: ReactNode;
    iconColorClass: string; // e.g. 'text-status-blue'
    bgColorClass: string;   // e.g. 'bg-soft-blue'
    loading?: boolean;
}

export const StatsCard = ({ title, value, icon, iconColorClass, bgColorClass, loading }: StatsCardProps) => {
    if (loading) {
        return <Skeleton variant="rounded" height={100} className="w-full rounded-2xl bg-background-paper" />;
    }

    return (
        <Paper
            elevation={0}
            className="p-6 rounded-2xl border border-border bg-background-paper flex items-center justify-between hover:shadow-md transition-all duration-300"
        >
            <div className="flex flex-col gap-2">
                <Typography variant="body2" className="text-text-secondary font-medium font-sans">
                    {title}
                </Typography>
                <Typography variant="h4" className="font-bold text-text-main font-sans">
                    {value}
                </Typography>
            </div>

            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${bgColorClass} ${iconColorClass}`}>
                {icon}
            </div>
        </Paper>
    );
};