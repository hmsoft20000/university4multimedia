import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dialog, DialogTitle, DialogContent, TextField, InputAdornment,
    List, ListItemButton, ListItemAvatar, ListItemText, Avatar, IconButton, Typography, CircularProgress
} from '@mui/material';
import { Search, Close, Person } from '@mui/icons-material';
import { useAgents } from '@/features/agents/api/agentsApi';
import type { Agent } from '@/features/agents/types';

interface AgentSelectionDialogProps {
    open: boolean;
    onClose: () => void;
    onSelect: (agent: Agent) => void;
}

export const AgentSelectionDialog = ({ open, onClose, onSelect }: AgentSelectionDialogProps) => {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');

    // نستخدم الـ Hook الموجود مسبقاً لجلب الموظفين مع البحث
    const { data: agents, isLoading } = useAgents({ search });

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="xs" // حجم مناسب للقائمة
            PaperProps={{
                sx: { borderRadius: '16px', bgcolor: 'var(--color-bg-paper)', maxHeight: '80vh' }
            }}
        >
            {/* Header */}
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', pb: 2 }}>
                <Typography variant="h6" className="font-bold text-text-main">
                    اختيار موظف
                </Typography>
                <IconButton onClick={onClose} size="small"><Close /></IconButton>
            </DialogTitle>

            <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column', height: '500px' }}>

                {/* Search Bar */}
                <div className="p-4 bg-background sticky top-0 z-10 border-b border-border">
                    <TextField
                        placeholder="بحث بالاسم أو البريد..."
                        fullWidth
                        size="small"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        InputProps={{
                            startAdornment: <InputAdornment position="start"><Search className="text-text-secondary" /></InputAdornment>,
                            className: "bg-background-paper rounded-xl text-text-main font-sans"
                        }}
                        sx={{ '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--color-border)' } }}
                        autoFocus
                    />
                </div>

                {/* Agents List */}
                <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-40">
                            <CircularProgress size={24} />
                        </div>
                    ) : agents && agents.length > 0 ? (
                        <List>
                            {agents.map((agent) => (
                                <ListItemButton
                                    key={agent.id}
                                    onClick={() => onSelect(agent)}
                                    sx={{ borderRadius: '12px', mb: 1, '&:hover': { bgcolor: 'var(--color-bg-main)' } }}
                                >
                                    <ListItemAvatar>
                                        <Avatar
                                            src={agent.avatar}
                                            alt={agent.first_name}
                                            sx={{ bgcolor: 'var(--color-primary)', color: '#fff' }}
                                        >
                                            {agent.first_name?.[0]?.toUpperCase() || <Person />}
                                        </Avatar>
                                    </ListItemAvatar>
                                    <ListItemText
                                        primary={
                                            <span className="font-bold text-text-main">{agent.first_name} {agent.last_name}</span>
                                        }
                                        secondary={
                                            <span className="text-xs text-text-secondary">{agent.email}</span>
                                        }
                                    />
                                </ListItemButton>
                            ))}
                        </List>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-40 text-text-secondary opacity-70">
                            <Person fontSize="large" className="mb-2" />
                            <Typography variant="body2">لا يوجد موظفين بهذا الاسم</Typography>
                        </div>
                    )}
                </div>

            </DialogContent>
        </Dialog>
    );
};