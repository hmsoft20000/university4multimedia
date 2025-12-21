import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Button, TextField, InputAdornment, IconButton, Box, Typography, Chip, Avatar, Tooltip
} from '@mui/material';
import {
    Add, Search, Edit, Delete, Refresh, SupportAgent
} from '@mui/icons-material';
import type { MRT_ColumnDef } from 'material-react-table';

import { AppTable } from '@/components/ui/AppTable';
import { AgentDialog } from '../components/AgentDialog';
import { useAgents, useDeleteAgent } from '../api/agentsApi';
import type { Agent, AgentFilters } from '../types';

export const AgentsPage = () => {
    const { t } = useTranslation();

    // States
    const [filters, setFilters] = useState<AgentFilters>({ search: '' });
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);

    // API
    const { data, isLoading, isError, refetch } = useAgents(filters, pagination.pageIndex + 1, pagination.pageSize);
    const deleteMutation = useDeleteAgent();

    const agents = data?.data || [];
    const totalRowCount = data?.pagination?.total || 0;

    // Handlers
    const handleCreate = () => {
        setSelectedAgentId(null);
        setDialogOpen(true);
    };

    const handleEdit = (id: number) => {
        setSelectedAgentId(id);
        setDialogOpen(true);
    };

    const handleDelete = (id: number) => {
        if (window.confirm(t('confirm_delete_agent'))) {
            deleteMutation.mutate(id);
        }
    };

    // Columns
    const columns = useMemo<MRT_ColumnDef<Agent>[]>(
        () => [
            { accessorKey: 'id', header: '#', size: 50, enableSorting: false },
            {
                accessorKey: 'avatar',
                header: '',
                size: 60,
                enableSorting: false,
                Cell: ({ row }) => (
                    <Avatar
                        src={row.original.avatar}
                        sx={{ width: 36, height: 36, bgcolor: 'secondary.main', fontSize: '1rem' }}
                    >
                        {row.original.first_name?.[0]}
                    </Avatar>
                ),
            },
            {
                accessorFn: (row) => `${row.first_name} ${row.last_name}`,
                id: 'name',
                header: t('table_header_name'),
                size: 200,
                Cell: ({ row }) => (
                    <Box>
                        <Typography variant="subtitle2" fontWeight="bold">
                            {row.original.first_name} {row.original.last_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {row.original.email}
                        </Typography>
                    </Box>
                )
            },
            { accessorKey: 'mobile', header: t('label_mobile'), size: 150 },
            // {
            //     accessorKey: 'is_active',
            //     header: t('table_header_status'),
            //     size: 100,
            //     Cell: ({ cell }) => (
            //         <Chip
            //             label={cell.getValue() ? t('status_active') : t('status_inactive')}
            //             color={cell.getValue() ? 'success' : 'default'}
            //             size="small"
            //             variant="filled"
            //         />
            //     ),
            // },
            {
                accessorKey: 'created_at',
                header: t('table_header_created_at'),
                size: 150,
                Cell: ({ cell }) => new Date(cell.getValue<string>()).toLocaleDateString('en-GB'),
            },
        ],
        [t]
    );

    return (
        <div className="flex flex-col gap-6 animate-fade-in h-[calc(100vh-100px)]">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
                        <SupportAgent className="text-primary" /> {t('agents_page_title')}
                    </h1>
                    <p className="text-text-secondary text-sm">{t('agents_page_subtitle')}</p>
                </div>

                <div className="flex gap-3 w-full md:w-auto">
                    <Tooltip title={t('btn_refresh')}>
                        <IconButton onClick={() => refetch()} className="bg-background border border-border">
                            <Refresh />
                        </IconButton>
                    </Tooltip>
                    <Button
                        variant="contained"
                        startIcon={<Add />}
                        onClick={handleCreate}
                        className="bg-primary hover:bg-primary-hover font-bold px-6 flex-1 md:flex-none"
                    >
                        {t('btn_create_agent')}
                    </Button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-background-paper p-4 rounded-xl border border-border shadow-sm flex items-center gap-4">
                <TextField
                    placeholder={t('search_agents_placeholder')}
                    size="small"
                    fullWidth
                    value={filters.search}
                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    InputProps={{
                        startAdornment: <InputAdornment position="start"><Search className="text-text-secondary" /></InputAdornment>,
                        className: "bg-background rounded-lg"
                    }}
                    sx={{ maxWidth: { xs: '100%', md: 400 } }}
                />
            </div>

            {/* Table */}
            <div className="flex-1 overflow-hidden border border-border rounded-xl bg-background-paper shadow-sm">
                <AppTable
                    columns={columns}
                    data={agents}
                    state={{ isLoading, pagination, showAlertBanner: isError, showProgressBars: isLoading }}
                    manualPagination
                    rowCount={totalRowCount}
                    onPaginationChange={setPagination}
                    enablePagination={true}
                    enableBottomToolbar={true}
                    enableRowActions
                    positionActionsColumn="last"
                    displayColumnDefOptions={{
                        'mrt-row-actions': { header: t('table_header_actions'), size: 120 },
                    }}
                    renderRowActions={({ row }) => (
                        <div className="flex gap-1 justify-center">
                            <Tooltip title={t('btn_edit')}>
                                <IconButton size="small" onClick={() => handleEdit(row.original.id)} className="text-blue-600 hover:bg-blue-50">
                                    <Edit fontSize="small" />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title={t('btn_delete')}>
                                <IconButton size="small" onClick={() => handleDelete(row.original.id)} className="text-red-600 hover:bg-red-50">
                                    <Delete fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </div>
                    )}
                    muiTablePaperProps={{ elevation: 0, sx: { height: '100%', borderRadius: 0, display: 'flex', flexDirection: 'column' } }}
                    muiTableContainerProps={{ sx: { flexGrow: 1 } }}
                />
            </div>

            <AgentDialog open={dialogOpen} onClose={() => setDialogOpen(false)} agentId={selectedAgentId} />

        </div>
    );
};