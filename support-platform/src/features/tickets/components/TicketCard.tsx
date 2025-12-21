import { useTranslation } from 'react-i18next';
import { Paper, Typography, Avatar, Tooltip } from '@mui/material';
import { Flag, AccessTime, Business } from '@mui/icons-material';
import type { Ticket, TicketPriorityObj } from '../types';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

interface TicketCardProps {
    ticket: Ticket;
    onClick: () => void;
    statusColor?: string;
}

export const TicketCard = ({ ticket, onClick, statusColor }: TicketCardProps) => {
    const { t } = useTranslation();

    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: ticket.id.toString(), // DndKit needs string ID
        data: { ...ticket }
    });

    const style = {
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.5 : 1,
        cursor: 'grab',
        zIndex: isDragging ? 1000 : 1,
    };

    const getPriorityColor = (priority: TicketPriorityObj) => {
        const color = priority.color;
        //  use the  color (hex) for  text  and  opacity for  background
        const opacity = 0.5;
        return `!text-[${color}]`;
        // switch (priority) {
        //     case 'urgent': return 'text-red-600 bg-red-50';
        //     case 'high': return 'text-orange-600 bg-orange-50';
        //     case 'medium': return 'text-yellow-600 bg-yellow-50';
        //     case 'low': return 'text-blue-600 bg-blue-50';
        //     default: return 'text-gray-400 bg-gray-50';
        // }
    };

    // تنسيق التاريخ
    const formattedDate = new Date(ticket.request_date).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    });

    return (
        <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
            <Paper
                onClick={onClick}
                elevation={isDragging ? 10 : 0}
                sx={{
                    p: 2,
                    borderRadius: '12px',
                    border: '1px solid var(--color-border)',
                    bgcolor: 'var(--color-bg-paper)',
                    '&:hover': { borderColor: 'var(--color-primary)' }
                }}
                className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm hover:shadow-md cursor-pointer transition-all relative overflow-hidden group"            >

                <div
                    className="absolute left-0 top-0 bottom-0 w-1"
                    style={{ backgroundColor: statusColor ?? "" }}
                ></div>

                {/* Header: Priority & Remote ID */}
                <div className={`flex justify-between items-start`}>
                    {/* <div className={`flex justify-between items-start text-[#FF9500]`}> */}
                    <Tooltip title={t(`priority_${ticket.priority?.name}`)}>
                        <div className={`flex items-center gap-1 text-[${ticket.priority?.color}] bg-[${ticket.priority?.color}]/10 px-2 py-0.5 rounded-md`}>
                            <Flag fontSize="inherit" className="text-sm" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">{ticket.priority?.name}</span>
                        </div>
                    </Tooltip>
                    <span className="text-xs font-mono text-text-secondary">#{ticket.remote_id}</span>
                </div>

                {/* Body: Message (Truncated) */}
                <div>
                    <Typography variant="subtitle2" className="font-bold text-text-main line-clamp-2 leading-relaxed mb-1">
                        {ticket.message}
                    </Typography>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-border mt-1">
                    <div className="flex items-center gap-1.5 overflow-hidden">
                        <Business fontSize="small" className="text-text-secondary text-[1rem]" />
                        <span className="text-xs text-text-secondary truncate max-w-[100px]">{ticket.company?.name}</span>
                    </div>

                    {ticket.assignee ? (
                        <Tooltip title={`${ticket.assignee.first_name} ${ticket.assignee.last_name}`}>
                            <Avatar
                                sx={{ width: 24, height: 24, fontSize: '0.7rem', bgcolor: 'var(--color-primary)' }}
                            >
                                {ticket.assignee.first_name[0]}
                            </Avatar>
                        </Tooltip>
                    ) : (
                        <Tooltip title="غير مسند">
                            <div className="w-6 h-6 rounded-full border border-dashed border-gray-300 flex items-center justify-center"><span className="text-[10px] text-gray-400">?</span></div>
                        </Tooltip>
                    )}
                </div>

                {/* Request Date */}
                <div className="flex items-center gap-1 text-[10px] text-text-secondary mt-1">
                    <AccessTime fontSize="inherit" />
                    <span dir="ltr">{formattedDate}</span>
                </div>

            </Paper>
        </div>
    );
};