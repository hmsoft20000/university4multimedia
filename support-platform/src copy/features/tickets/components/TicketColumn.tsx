import { useTranslation } from 'react-i18next';
import type { Ticket, TicketStatus } from '../types';
import { TicketCard } from './TicketCard';
import { Typography, Chip } from '@mui/material';
import { useDroppable } from '@dnd-kit/core'; // Import

interface TicketColumnProps {
    status: TicketStatus;
    tickets: Ticket[];
    onCardClick: (ticket: Ticket) => void; // إضافة
}

export const TicketColumn = ({ status, tickets, onCardClick }: TicketColumnProps) => {
    const { t } = useTranslation();

    // 1. إعداد الإفلات
    const { setNodeRef, isOver } = useDroppable({
        id: status, // الـ ID هو حالة العمود (new, open, ...)
    });

    const getStatusColor = (s: TicketStatus) => {
        switch (s) {
            case 'new': return 'border-blue-200 bg-blue-50 dark:bg-blue-900/10';
            case 'open': return 'border-purple-200 bg-purple-50 dark:bg-purple-900/10';
            case 'in_progress': return 'border-orange-200 bg-orange-50 dark:bg-orange-900/10';
            case 'resolved': return 'border-green-200 bg-green-50 dark:bg-green-900/10';
            case 'closed': return 'border-gray-200 bg-gray-50 dark:bg-gray-800/20';
            default: return '';
        }
    };

    return (
        <div className="flex flex-col min-w-[300px] w-[300px] h-full">
            <div className={`p-3 rounded-xl border mb-3 flex items-center justify-between ${getStatusColor(status)}`}>
                <Typography variant="subtitle2" className="font-bold text-text-main capitalize">
                    {t(`status_${status}`)}
                </Typography>
                <Chip
                    label={tickets.length}
                    size="small"
                    sx={{ height: 20, fontSize: '0.7rem', bgcolor: 'var(--color-bg-paper)', color: 'var(--color-text-main)', fontWeight: 'bold' }}
                />
            </div>

            {/* منطقة الإفلات */}
            <div
                ref={setNodeRef}
                className={`flex-1 overflow-y-auto pr-1 custom-scrollbar flex flex-col gap-3 pb-4 rounded-xl transition-colors ${isOver ? 'bg-primary/5 border-2 border-dashed border-primary' : ''}`}
            >
                {tickets.map((ticket) => (
                    <TicketCard key={ticket.id} ticket={ticket} onClick={() => onCardClick(ticket)} />
                ))}

                {tickets.length === 0 && !isOver && (
                    <div className="h-24 border-2 border-dashed border-border rounded-xl flex items-center justify-center text-text-secondary opacity-50 text-sm">
                        Drop here
                    </div>
                )}
            </div>
        </div>
    );
};