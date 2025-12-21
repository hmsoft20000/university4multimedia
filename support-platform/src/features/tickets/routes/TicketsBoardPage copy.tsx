import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button, TextField, InputAdornment, IconButton, Badge, ToggleButton, ToggleButtonGroup,
  Box, Typography, Avatar, Chip, CircularProgress
} from '@mui/material';
import {
  Add, Search, FilterList, ViewKanban, ViewList, Business
} from '@mui/icons-material';

// --- Imports ---
import { useTickets, useUpdateTicket, useTicketStatuses } from '../api/ticketsApi';
import type { Ticket, TicketFilters, TicketStatusObj } from '../types';
import { BoardColumn } from '../components/BoardColumn';
import { TicketDetailsDrawer } from '../components/TicketDetailsDrawer';
import { TicketSearchDialog } from '../components/TicketSearchDialog';
import { TicketCard } from '../components/TicketCard';
import { AppTable } from '@/components/ui/AppTable';
import { useAuthStore } from '@/stores/authStore';

// --- DnD & Table ---
import type { MRT_ColumnDef } from 'material-react-table';
import {
  DndContext, type DragEndEvent, type DragStartEvent, DragOverlay,
  useSensor, useSensors, PointerSensor
} from '@dnd-kit/core';

export const TicketsBoardPage = () => {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);

  // هل المستخدم عميل؟
  const isClient = user?.type === 'client' || user?.type === 'admin_client';

  // --- States ---
  const [viewMode, setViewMode] = useState<'board' | 'list'>(isClient ? 'list' : 'board');
  const [filters, setFilters] = useState<TicketFilters>({ search: '' });

  // Pagination للجدول فقط
  const [tablePagination, setTablePagination] = useState({ pageIndex: 0, pageSize: 10 });

  // Dialogs
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  // DnD State
  const [activeDragTicket, setActiveDragTicket] = useState<Ticket | null>(null);

  // --- API ---

  // 1. جلب الحالات (Statuses) من السيرفر
  const { data: statusesData, isLoading: isLoadingStatuses } = useTicketStatuses();

  // ترتيب الحالات حسب sort_number
  const columns = useMemo(() => {
    if (!statusesData?.data) return [];
    return [...statusesData.data].sort((a, b) => a.sort_number - b.sort_number);
  }, [statusesData]);

  // خريطة سريعة للوصول لبيانات الحالة (للاستخدام داخل الجدول)
  const statusMap = useMemo(() => {
    const map: Record<string, TicketStatusObj> = {};
    statusesData?.data.forEach(s => { map[s.id] = s; });
    return map;
  }, [statusesData]);

  // 2. استعلام الجدول (يعمل فقط في وضع القائمة)
  const isListView = viewMode === 'list';

  const {
    data: tableData,
    isLoading: isTableLoading,
    isError: isTableError,
    refetch: refetchTable
  } = useTickets(
    filters,
    tablePagination.pageIndex + 1,
    tablePagination.pageSize,
  );

  const updateMutation = useUpdateTicket();

  // --- Effects ---
  useEffect(() => {
    if (isClient) setViewMode('list');
  }, [isClient]);

  // --- Handlers ---
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragStart = (event: DragStartEvent) => {
    if (event.active.data.current) {
      setActiveDragTicket(event.active.data.current as Ticket);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragTicket(null);

    if (!over) return;

    const ticketId = active.id as number;
    const newStatusKey = over.id as string; // الـ Droppable ID هو الـ key للحالة (new, open...)

    // إذا تغيرت الحالة
    if (activeDragTicket?.status_id !== newStatusKey) {
      // نرسل المفتاح (Key) للسيرفر
      updateMutation.mutate({ id: ticketId, status_id: newStatusKey });
    }
  };

  const handleOpenCreate = () => { setSelectedTicket(null); setDrawerOpen(true); };
  const handleOpenEdit = (ticket: Ticket) => { setSelectedTicket(ticket); setDrawerOpen(true); };

  // --- Table Columns ---
  const tableColumns = useMemo<MRT_ColumnDef<Ticket>[]>(
    () => [
      {
        accessorKey: 'remote_id',
        header: t('table_header_ticket_id'),
        size: 100,
        Cell: ({ row }) => <span className="font-mono text-text-secondary font-bold">#{row.original.remote_id}</span>
      },
      {
        accessorKey: 'message',
        header: t('table_header_title'),
        size: 300,
        Cell: ({ row }) => (
          <Typography variant="body2" className="font-medium text-text-main line-clamp-1">
            {row.original.message}
          </Typography>
        )
      },
      ...(!isClient ? [{
        accessorKey: 'company.name',
        header: t('table_header_requester'),
        size: 150,
        Cell: ({ row }: any) => (
          <Box display="flex" alignItems="center" gap={1}>
            <Business fontSize="small" className="text-text-secondary" />
            <Typography variant="body2">{row.original.company?.name || '-'}</Typography>
          </Box>
        )
      }] : []),
      {
        accessorFn: (row) => row.assignee ? `${row.assignee.first_name}` : t('label_unassigned'),
        id: 'assignee',
        header: t('table_header_assignee'),
        size: 150,
        Cell: ({ row }) => (
          <Box display="flex" alignItems="center" gap={1}>
            {row.original.assignee ? (
              <Chip
                avatar={<Avatar sx={{ width: 24, height: 24, fontSize: '0.7rem' }}>{row.original.assignee.first_name[0]}</Avatar>}
                label={`${row.original.assignee.first_name}`}
                size="small"
                variant="outlined"
                sx={{ borderColor: 'transparent', bgcolor: 'var(--color-bg-main)' }}
              />
            ) : (
              <Chip label="-" size="small" variant="outlined" />
            )}
          </Box>
        )
      },
      {
        id: 'status_id',
        header: t('table_header_status'),
        size: 120,
        Cell: ({ row }) => {
          const statusInfo = statusMap[row.original.status_id]; // جلب المعلومات من الـ API Map
          return (
            <Chip
              // إذا وجدنا الاسم في الـ API نعرضه، وإلا نعرض المفتاح
              label={statusInfo?.name ?? "-"}
              size="small"
              variant="filled"
              sx={{
                fontWeight: 'bold',
                bgcolor: statusInfo ? `${statusInfo.color}20` : undefined, // لون خلفية شفاف
                color: statusInfo ? statusInfo.color : undefined, // لون النص
                border: statusInfo ? `1px solid ${statusInfo.color}40` : undefined
              }}
            />
          );
        }
      },
      {
        accessorKey: 'created_at',
        header: t('table_header_request_date'),
        size: 140,
        Cell: ({ cell }) => new Date(cell.getValue<string>()).toLocaleDateString('en-GB')
      }
    ],
    [t, isClient, statusMap] // إعادة الحساب عند تحديث statusMap
  );

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] animate-fade-in">

      {/* Header */}
      <div className="flex flex-col gap-4 mb-4 shrink-0">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-text-main">{t('tickets_page_title')}</h1>
            <p className="text-text-secondary text-sm">{t('tickets_page_subtitle')}</p>
          </div>

          <div className="flex items-center gap-3">
            {!isClient && (
              <ToggleButtonGroup
                value={viewMode}
                exclusive
                onChange={(e, newView) => newView && setViewMode(newView)}
                size="small"
                className="bg-background-paper border border-border rounded-xl hidden md:flex"
              >
                <ToggleButton value="board"><ViewKanban fontSize="small" className="mr-1" /> Board</ToggleButton>
                <ToggleButton value="list"><ViewList fontSize="small" className="mr-1" /> List</ToggleButton>
              </ToggleButtonGroup>
            )}
            <Button variant="contained" startIcon={<Add />} onClick={handleOpenCreate} className="bg-primary hover:bg-primary-hover font-bold rounded-xl px-6">
              {t('btn_create_ticket')}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <TextField
            placeholder={t('search_placeholder')}
            size="small"
            value={filters.search}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            InputProps={{
              startAdornment: <InputAdornment position="start"><Search /></InputAdornment>,
              className: "bg-background-paper rounded-xl w-full md:w-80"
            }}
          />
          <IconButton onClick={() => setSearchDialogOpen(true)} className="border border-border rounded-xl bg-background-paper">
            <Badge badgeContent={0} color="primary"><FilterList /></Badge>
          </IconButton>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden relative">

        {viewMode === 'board' ? (

          isLoadingStatuses ? (
            <div className="flex h-full justify-center items-center">
              <CircularProgress />
            </div>
          ) : (
            <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
              <div className="flex h-full overflow-x-auto pb-4 px-1 gap-4 items-start">
                {/* رسم الأعمدة ديناميكياً بناءً على بيانات الـ API */}
                {columns.map((statusObj) => (
                  <BoardColumn
                    key={statusObj.id}
                    statusObj={statusObj} // نمرر الكائن كاملاً ليأخذ الاسم واللون
                    globalFilters={filters}
                    onTicketClick={handleOpenEdit}
                  />
                ))}
              </div>

              <DragOverlay>
                {activeDragTicket ? (
                  <div style={{ transform: 'rotate(3deg)', width: '300px' }}>
                    {/* يمكن تلوين البطاقة الطائرة أيضاً إذا أردت */}
                    <TicketCard
                      ticket={activeDragTicket}
                      onClick={() => { }}
                      statusColor={statusMap[activeDragTicket.status_id]?.color}
                    />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )

        ) : (
          // List View
          <div className="h-full border border-border rounded-xl bg-background-paper shadow-sm overflow-hidden">
            <AppTable
              columns={tableColumns}
              data={tableData?.data || []}
              state={{
                isLoading: isTableLoading,
                pagination: tablePagination,
                showAlertBanner: isTableError,
                showProgressBars: isTableLoading,
              }}
              manualPagination
              rowCount={tableData?.pagination?.total || 0}
              onPaginationChange={setTablePagination}
              enablePagination
              enableBottomToolbar
              muiPaginationProps={{
                rowsPerPageOptions: [10, 20, 50],
                showFirstButton: true,
                showLastButton: true,
              }}
              enableRowActions
              positionActionsColumn="last"
              renderRowActions={({ row }) => (
                <Button size="small" onClick={() => handleOpenEdit(row.original)} className="min-w-0">
                  <span className="text-primary font-bold text-xs">{t('action_details')}</span>
                </Button>
              )}
              muiTablePaperProps={{ elevation: 0, sx: { height: '100%', borderRadius: 0, display: 'flex', flexDirection: 'column' } }}
              muiTableContainerProps={{ sx: { flexGrow: 1 } }}
            />
          </div>
        )}
      </div>

      {/* Dialogs */}
      <TicketDetailsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        ticket={selectedTicket}
        onSave={() => {
          setDrawerOpen(false);
          if (isListView) refetchTable();
        }}
      />

      <TicketSearchDialog
        open={searchDialogOpen}
        onClose={() => setSearchDialogOpen(false)}
        currentFilters={filters}
        onSearch={(newFilters) => setFilters({ ...filters, ...newFilters })}
      />
    </div>
  );
};