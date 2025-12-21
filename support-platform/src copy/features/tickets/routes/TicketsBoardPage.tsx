import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button, TextField, InputAdornment, IconButton, Badge, ToggleButton, ToggleButtonGroup,
  Box, Typography, Avatar, Chip, CircularProgress, MenuItem, Select, Tooltip, Alert,
  LinearProgress
} from '@mui/material';
import {
  Add, Search, FilterList, ViewKanban, ViewList, CheckCircle, Sort, Flag, Edit, Delete, ThumbUp, ThumbDown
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
import type { SortOption } from '@/utils/apiHelpers';
import { useIsFetching } from '@tanstack/react-query';


// --- DnD & Table ---
import type { MRT_ColumnDef } from 'material-react-table';
import {
  DndContext, type DragEndEvent, type DragStartEvent, DragOverlay,
  useSensor, useSensors, PointerSensor
} from '@dnd-kit/core';
import { ResolutionDialog } from '../components/ResolutionDialog';

export const TicketsBoardPage = () => {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);

  // هل المستخدم عميل؟
  const isClient = user?.type === 'client' || user?.type === 'admin_client';

  // --- States ---
  const [viewMode, setViewMode] = useState<'board' | 'list'>(isClient ? 'list' : 'board');
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<TicketFilters>({ search: '' });
  const [sortValue, setSortValue] = useState('newest');

  // Calculate active filters count (excluding search)
  const activeFiltersCount = Object.keys(filters).filter(key => key !== 'search' && filters[key as keyof TicketFilters]).length;
  const isFilterActive = activeFiltersCount > 0;

  // Pagination للجدول فقط
  const [tablePagination, setTablePagination] = useState({ pageIndex: 0, pageSize: 10 });

  // Dialogs
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  // DnD State
  const [activeDragTicket, setActiveDragTicket] = useState<Ticket | null>(null);

  // Resolution Dialog State
  const [resolutionDialogOpen, setResolutionDialogOpen] = useState(false);
  const [pendingDragOver, setPendingDragOver] = useState<{ id: number, status: string } | null>(null);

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

  const activeQueries = useIsFetching({ queryKey: ['support-tickets'] });
  const isGlobalLoading = activeQueries > 0;

  // Sorting Logic
  const tableSorting: SortOption[] = useMemo(() => {
    switch (sortValue) {
      case 'oldest': return [{ id: 'created_at', desc: false }];
      case 'priority_high': return [{ id: 'priority_sort_number', desc: true }];
      case 'priority_low': return [{ id: 'priority_sort_number', desc: false }];
      case 'newest':
      default: return [{ id: 'created_at', desc: true }];
    }
  }, [sortValue]);

  const {
    data: tableData,
    isLoading: isTableLoading,
    isError: isTableError,
    refetch: refetchTable
  } = useTickets(
    filters,
    tablePagination.pageIndex + 1,
    tablePagination.pageSize,
    true, // enabled
    tableSorting
  );

  const updateMutation = useUpdateTicket();

  // --- Effects ---
  useEffect(() => {
    if (isClient) setViewMode('list');
  }, [isClient]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchTerm }));
    }, 500); // زمن التأخير

    return () => clearTimeout(timer); // تنظيف المؤقت عند كل ضغطة زر
  }, [searchTerm]);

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
    const newStatusKey = over.id as string; // Droppable ID is the status key (new, open...)
    const currentTicket = active.data.current as Ticket;

    // If status changed
    if (activeDragTicket?.status_id !== newStatusKey) {

      // Restriction: Agents cannot close tickets
      if (newStatusKey === 'closed' || newStatusKey === 'resolved') { // Assuming 'resolved' also might need check, but prompt said "closed" specifically or implied finalization
        // Prompt: "منع سحب البطاقة إلى مغلقة لل agent" (Prevent dragging to closed for agent)
        if (newStatusKey === 'closed' && user?.type === 'agent') {
          alert(t('msg_agent_cannot_close') || "عذراً، لا يمكن للموظف إغلاق التذكرة مباشرة. يرجى حلها وطلب التأكيد من العميل.");
          return;
        }

        // Prompt: "وفي حال كان admin نعطي تحذير" (If admin, give warning)
        if (newStatusKey === 'closed' && user?.type === 'admin') {
          const confirmed = window.confirm(t('msg_admin_close_warning') || "تنبيه: الأفضل أن يقوم العميل بتأكيد الحل وإغلاق التذكرة بنفسه. هل أنت متأكد أنك تريد إغلاقها؟");
          if (!confirmed) return;
        }
      }

      // Check if moving to resolved/closed status (Dialog Flow)
      if (newStatusKey === 'resolved' || newStatusKey === 'closed') {
        setPendingDragOver({ id: ticketId, status: newStatusKey });
        setResolutionDialogOpen(true);
        return;
      }

      // Update directly for other statuses
      updateMutation.mutate({ id: ticketId, status_id: newStatusKey });
    }
  };

  const handleConfirmResolution = (note: string) => {
    if (pendingDragOver) {
      updateMutation.mutate(
        {
          id: pendingDragOver.id,
          status_id: pendingDragOver.status,
          resolution_note: note
        },
        {
          onSuccess: () => {
            setResolutionDialogOpen(false);
            setPendingDragOver(null);
          }
        }
      );
    }
  };

  const handleCancelResolution = () => {
    setResolutionDialogOpen(false);
    setPendingDragOver(null);
  };

  const handleOpenCreate = () => { setSelectedTicket(null); setDrawerOpen(true); };
  const handleOpenEdit = (ticket: Ticket) => { setSelectedTicket(ticket); setDrawerOpen(true); };

  // --- Table Columns ---
  const tableColumns = useMemo<MRT_ColumnDef<Ticket>[]>(
    () => [
      {
        accessorKey: 'code',
        header: t('table_header_code'),
        size: 100,
        Cell: ({ row }) => <span className="font-mono text-text-secondary font-bold">{row.original.code}</span>
      },
      {
        accessorKey: 'remote_id',
        header: t('table_header_ticket_id'),
        size: 100,
        Cell: ({ row }) => <span className="font-mono text-text-secondary font-bold">{row.original.remote_id}</span>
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
      // Employee who sent the ticket (Requester)
      {
        id: 'requester',
        header: t('table_header_requester') || 'Employee',
        size: 150,
        accessorFn: (row) => row.requester ? `${row.requester.first_name} ${row.requester.last_name}` : '-',
        Cell: ({ row }) => (
          <Tooltip title={row.original.requester ? `${row.original.requester.first_name} ${row.original.requester.last_name}` : ''}>
            <Box display="flex" alignItems="center" gap={1}>
              {row.original.requester ? (
                <Chip
                  avatar={<Avatar sx={{ width: 24, height: 24, fontSize: '0.7rem' }}>{row.original.requester.first_name[0]}</Avatar>}
                  label={`${row.original.requester.first_name}`}
                  size="small"
                  variant="outlined"
                  sx={{ borderColor: 'transparent', bgcolor: 'var(--color-bg-main)' }}
                />
              ) : (
                <Chip label="-" size="small" variant="outlined" />
              )}
            </Box>
          </Tooltip>
        )
      },
      {
        accessorFn: (row) => row.assignee ? `${row.assignee.first_name}` : t('label_unassigned'),
        id: 'assignee',
        header: t('table_header_assignee'),
        size: 150,
        Cell: ({ row }) => (
          <Tooltip title={row.original.assignee ? `${row.original.assignee.first_name} ${row.original.assignee.last_name}` : t('label_unassigned')}>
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
          </Tooltip>
        )
      },
      {
        id: 'priority',
        header: t('table_header_priority') || 'Priority',
        size: 120,
        Cell: ({ row }) => {
          const p = row.original.priority_id;
          let color = 'default';
          if (p === 'urgent') color = 'error';
          else if (p === 'high') color = 'warning';
          else if (p === 'medium') color = 'info';

          return (
            <Chip
              label={t(`priority_${p}`) || p}
              size="small"
              color={color as any}
              variant="outlined"
              icon={<Flag fontSize="small" />}
            />
          );
        }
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
    [t, statusMap] // إعادة الحساب عند تحديث statusMap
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
                onChange={(_, newView) => newView && setViewMode(newView)}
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


          {isGlobalLoading && (
            <Box sx={{ width: '100%', position: 'absolute', top: '80px', left: 0, zIndex: 10 }}>
              <LinearProgress
                color="primary"
                sx={{ height: 3, borderRadius: 1 }}
              />
            </Box>
          )}

        </div>

        <div className="flex items-center gap-2">
          {/* Status Filter for Table View */}
          {isListView && (
            <>
              {/* Sorting Select */}
              <Select
                value={sortValue}
                onChange={(e) => setSortValue(e.target.value)}
                size="small"
                displayEmpty
                className="bg-background-paper rounded-xl"
                sx={{
                  minWidth: 140,
                  '& .MuiSelect-select': { py: 1, display: 'flex', alignItems: 'center', gap: 1 }
                }}
              >
                <MenuItem value="newest"><Sort fontSize="small" /> {t('sort_newest') || 'Newest'}</MenuItem>
                <MenuItem value="oldest"><Sort fontSize="small" className="transform rotate-180" /> {t('sort_oldest') || 'Oldest'}</MenuItem>
                <MenuItem value="priority_high"><Flag fontSize="small" color="error" /> {t('sort_priority_high') || 'Highest Priority'}</MenuItem>
                <MenuItem value="priority_low"><Flag fontSize="small" color="action" /> {t('sort_priority_low') || 'Lowest Priority'}</MenuItem>
              </Select>

              <Select
                value={filters.status_id || 'all'}
                onChange={(e) => setFilters({ ...filters, status_id: e.target.value === 'all' ? undefined : e.target.value })}
                size="small"
                displayEmpty
                className="bg-background-paper rounded-xl"
                sx={{
                  minWidth: 150,
                  '& .MuiSelect-select': { py: 1 }
                }}
              >
                <MenuItem value="all">{t('all_statuses') || 'All Statuses'}</MenuItem>
                {statusesData?.data.map((status) => (
                  <MenuItem key={status.id} value={status.id}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: status.color }} />
                      {status.name}
                    </div>
                  </MenuItem>
                ))}
              </Select>
            </>
          )}

          <TextField
            placeholder={t('search_placeholder')}
            size="small"
            // نربط الحقل بـ searchTerm بدلاً من filters.search مباشرة
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><Search /></InputAdornment>,
              // إضافة مؤشر تحميل صغير إذا كان هناك تغيير معلق
              endAdornment: (
                <>
                  {(searchTerm !== filters.search || isTableLoading) ? <CircularProgress size={16} /> : null}
                </>
              ),
              className: "bg-background-paper rounded-xl w-full md:w-80"
            }}
          />
          <IconButton
            onClick={() => setSearchDialogOpen(true)}
            className="border border-border rounded-xl bg-background-paper"
            sx={{
              bgcolor: isFilterActive ? 'primary.main' : 'background.paper',
              color: isFilterActive ? 'white' : 'inherit',
              '&:hover': {
                bgcolor: isFilterActive ? 'primary.dark' : 'rgba(0,0,0,0.04)'
              }
            }}
          >
            <Badge badgeContent={activeFiltersCount} color="error" invisible={!isFilterActive}
              sx={{ '& .MuiBadge-badge': { border: '2px solid white' } }}
            >
              <FilterList />
            </Badge>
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
              enableGlobalFilter={false} // Hide search icon (magnifying glass)
              enableColumnFilters={false} // Hide column filters
              enableDensityToggle={false} // Hide density toggle
              enableFullScreenToggle={false} // Hide fullscreen
              enableHiding={false} // Hide column hiding
              enableColumnActions={false} // Hide column actions (sort/filter in header)
              renderTopToolbarCustomActions={() => (
                <Typography variant="body2" className="text-text-secondary font-bold mx-2">
                  {t('total_results')}: {tableData?.pagination?.total || 0}
                </Typography>
              )}
              renderRowActions={({ row }) => {
                const status = row.original.status_id;
                return (
                  <div className="flex items-center gap-1">
                    <Button size="small" onClick={() => handleOpenEdit(row.original)} className="min-w-0">
                      <span className="text-primary font-bold text-xs">{t('action_details')}</span>
                    </Button>

                    {/* Actions based on Status (Example for staff) */}
                    {!isClient && (
                      <>
                        {/* If New -> Open (Start Progress) */}
                        {status === 'new' && (
                          <Tooltip title="Start Progress">
                            <IconButton size="small" color="primary" onClick={() => updateMutation.mutate({ id: row.original.id, status_id: 'open' })}>
                              <CheckCircle fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {/* If Open -> Resolve */}
                        {(status === 'open' || status === 'in_progress') && (
                          <Tooltip title="Mark Resolved">
                            <IconButton size="small" color="success" onClick={() => {
                              setPendingDragOver({ id: row.original.id, status: 'resolved' });
                              setResolutionDialogOpen(true);
                            }}>
                              <CheckCircle fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </>
                    )}

                    {/* Close Ticket Action for Clients */}
                    {(isClient && status === 'resolved') && (
                      <Button
                        size="small"
                        color="success"
                        onClick={() => {
                          // Client accepting resolution -> Close
                          setPendingDragOver({ id: row.original.id, status: 'closed' });
                          setResolutionDialogOpen(true); // Or open rating dialog directly if we had it here
                        }}
                        className="min-w-0"
                        startIcon={<ThumbUp fontSize="small" />}
                      >
                        <span className="font-bold text-xs">{t('btn_accept') || 'Accept'}</span>
                      </Button>
                    )}

                    {(isClient && status !== 'closed' && status !== 'resolved') && (
                      // Optional: Client can close anytime? Or just resolve? 
                      // Prompt said "Close ticket action for Client" was added before.
                      // Let's keep the generic close for client if not resolved yet (maybe cancelling?)
                      <IconButton
                        size="small"
                        color="default"
                        onClick={() => {
                          setPendingDragOver({ id: row.original.id, status: 'closed' });
                          setResolutionDialogOpen(true);
                        }}
                      >
                        <CheckCircle fontSize="small" />
                      </IconButton>
                    )}
                  </div>
                )
              }}
              muiTablePaperProps={{ elevation: 0, sx: { height: '100%', borderRadius: 0, display: 'flex', flexDirection: 'column' } }}
              muiTableContainerProps={{ sx: { flexGrow: 1 } }}
              // Disable sorting icons in header (since we use custom sorting via API)
              enableSorting={false}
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

      <ResolutionDialog
        open={resolutionDialogOpen}
        onClose={handleCancelResolution}
        onSubmit={handleConfirmResolution}
        isLoading={updateMutation.isPending}
      />
    </div>
  );
};