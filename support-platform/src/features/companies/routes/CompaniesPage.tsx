import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Button, TextField, InputAdornment, IconButton, Box, Typography, Chip, Avatar, Tooltip
} from '@mui/material';
import {
    Add, Search, Edit, Delete, Business, Refresh, Visibility
} from '@mui/icons-material';
import type { MRT_ColumnDef } from 'material-react-table';

// استيراد الجدول المشترك
import { AppTable } from '@/components/ui/AppTable';
import { CompanyDialog } from '../components/CompanyDialog';
import { useCompanies, useDeleteCompany } from '../api/companiesApi';
import type { Company, CompanyFilters } from '../types';

export const CompaniesPage = () => {
    const { t } = useTranslation();

    // --- States ---
    const [filters, setFilters] = useState<CompanyFilters>({ search: '' });

    // Pagination State for AppTable
    const [pagination, setPagination] = useState({
        pageIndex: 0,
        pageSize: 10,
    });

    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);

    // --- API ---
    const { data, isLoading, isError, refetch } = useCompanies(
        filters,
        pagination.pageIndex + 1,
        pagination.pageSize
    );

    const deleteMutation = useDeleteCompany();

    const companies = data?.data || [];
    const totalRowCount = data?.pagination?.total || 0;

    // --- Handlers ---
    const handleCreate = () => {
        setSelectedCompanyId(null);
        setDialogOpen(true);
    };

    const handleEdit = (id: number) => {
        setSelectedCompanyId(id);
        setDialogOpen(true);
    };

    const handleDelete = (id: number) => {
        if (window.confirm(t('confirm_delete_company'))) {
            deleteMutation.mutate(id);
        }
    };

    // --- Columns ---
    const columns = useMemo<MRT_ColumnDef<Company>[]>(
        () => [
            {
                accessorKey: 'id',
                header: '#',
                size: 50,
                enableSorting: false,
            },
            {
                accessorKey: 'logo',
                header: '',
                size: 60,
                enableSorting: false,
                Cell: ({ row }) => (
                    <Avatar
                        src={row.original.logo}
                        variant="rounded"
                        sx={{ width: 36, height: 36, bgcolor: 'primary.light', fontSize: '1rem' }}
                    >
                        {row.original.name?.[0]?.toUpperCase()}
                    </Avatar>
                ),
            },
            {
                accessorKey: 'name',
                header: t('table_header_name'),
                size: 220,
                Cell: ({ row }) => (
                    <Box>
                        <Typography variant="subtitle2" fontWeight="bold" color="text.primary">
                            {row.original.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <span className="font-mono bg-gray-100 px-1 rounded">{row.original.code}</span>
                        </Typography>
                    </Box>
                )
            },
            {
                accessorKey: 'email',
                header: t('label_email'),
                size: 200,
            },
            {
                accessorKey: 'is_active',
                header: t('table_header_status'),
                size: 120,
                Cell: ({ cell }) => (
                    <Chip
                        label={cell.getValue() ? t('status_active') : t('status_inactive')}
                        color={cell.getValue() ? 'success' : 'default'}
                        size="small"
                        variant={cell.getValue() ? 'soft' : 'outlined'} // Requires MUI Joy or custom theme, fallback to 'filled'
                        sx={{ fontWeight: 'bold' }}
                    />
                ),
            },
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
                        <Business className="text-primary" /> {t('companies_page_title')}
                    </h1>
                    <p className="text-text-secondary text-sm">{t('companies_page_subtitle')}</p>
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
                        {t('btn_create_company')}
                    </Button>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-background-paper p-4 rounded-xl border border-border shadow-sm flex flex-col md:flex-row items-center gap-4">
                <TextField
                    placeholder={t('search_companies_placeholder')}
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
                {/* يمكن إضافة فلاتر إضافية هنا */}
            </div>

            {/* Shared Table Content */}
            <div className="flex-1 overflow-hidden border border-border rounded-xl bg-background-paper shadow-sm">
                <AppTable
                    columns={columns}
                    data={companies}

                    // 1. ربط الحالة (State)
                    state={{
                        isLoading,
                        pagination,       // الحالة الحالية للصفحة
                        showAlertBanner: isError,
                        showProgressBars: isLoading,
                    }}

                    // 2. تفعيل التصفح اليدوي (Server-Side)
                    manualPagination={true}
                    rowCount={totalRowCount} // العدد الكلي للسجلات القادمة من الباك اند
                    onPaginationChange={setPagination} // دالة التحديث

                    // 3. خصائص التصفح (لضمان ظهور الشريط)
                    enablePagination={true}
                    enableBottomToolbar={true} // ضروري لإظهار الشريط السفلي
                    muiPaginationProps={{
                        rowsPerPageOptions: [5, 10, 20, 50], // خيارات عدد الصفوف
                        showFirstButton: true,
                        showLastButton: true,
                    }}

                    // 4. تخصيص الإجراءات والأعمدة
                    enableRowActions
                    positionActionsColumn="last"
                    displayColumnDefOptions={{
                        'mrt-row-actions': {
                            header: t('table_header_actions'),
                            size: 120,
                        },
                    }}

                    renderRowActions={({ row }) => (
                        <div className="flex gap-1 justify-center">
                            <Tooltip title={t('btn_edit')}>
                                <IconButton
                                    size="small"
                                    onClick={() => handleEdit(row.original.id)}
                                    className="text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-100"
                                >
                                    <Edit fontSize="small" />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title={t('btn_delete')}>
                                <IconButton
                                    size="small"
                                    onClick={() => handleDelete(row.original.id)}
                                    className="text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100"
                                >
                                    <Delete fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </div>
                    )}

                    // 5. التصميم
                    muiTablePaperProps={{
                        elevation: 0,
                        sx: {
                            height: '100%',
                            borderRadius: 0,
                            display: 'flex',
                            flexDirection: 'column', // لضمان أن الجدول يأخذ المساحة ويدفع الباجيشن للأسفل
                        }
                    }}
                    muiTableContainerProps={{
                        sx: { flexGrow: 1 } // السماح لمنطقة الصفوف بالتمدد
                    }}
                />
            </div>

            {/* Dialog */}
            <CompanyDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                companyId={selectedCompanyId}
            />

        </div>
    );
};