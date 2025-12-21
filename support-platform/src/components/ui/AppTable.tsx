import { useTranslation } from 'react-i18next';
import {
    MaterialReactTable,
    useMaterialReactTable,
    type MRT_RowData,
    type MRT_TableOptions,
} from 'material-react-table';
import { MRT_Localization_AR } from 'material-react-table/locales/ar';
import { MRT_Localization_EN } from 'material-react-table/locales/en';
import { useTheme } from '@mui/material'; // تأكد من استيراد LinearProgress

interface AppTableProps<TData extends MRT_RowData> extends MRT_TableOptions<TData> {
    // يمكننا إضافة خصائص خاصة بنا هنا
}

export const AppTable = <TData extends MRT_RowData>(props: AppTableProps<TData>) => {
    const { i18n } = useTranslation();
    const theme = useTheme();

    const defaultOptions: Partial<MRT_TableOptions<TData>> = {
        // 1. Localization
        localization: i18n.language === 'ar' ? MRT_Localization_AR : MRT_Localization_EN,

        // 2. Styling
        muiTablePaperProps: {
            elevation: 0,
            sx: {
                borderRadius: '16px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-paper)',
                color: 'var(--color-text-main)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
            },
        },
        muiTableContainerProps: {
            sx: { backgroundColor: 'var(--color-bg-paper)', flexGrow: 1 },
        },
        muiTopToolbarProps: {
            sx: {
                backgroundColor: 'var(--color-bg-paper)',
                borderBottom: '1px solid var(--color-border)',
                minHeight: '3.5rem',
            },
        },
        muiBottomToolbarProps: {
            sx: {
                backgroundColor: 'var(--color-bg-paper)',
                borderTop: '1px solid var(--color-border)',
                '& .MuiTypography-root': { color: 'var(--color-text-secondary)' },
                '& .MuiSelect-select': { color: 'var(--color-text-main)' },
                '& .MuiSvgIcon-root': { color: 'var(--color-text-secondary)' },
            },
        },
        muiTableHeadCellProps: {
            sx: {
                justifyContent: 'flex-start',
                backgroundColor: 'var(--color-bg-main)',
                color: 'var(--color-text-secondary)',
                fontWeight: 'bold',
                fontFamily: 'Cairo, sans-serif',
                borderBottom: '1px solid var(--color-border)',
            },
        },
        muiTableBodyCellProps: {
            sx: {
                justifyContent: 'flex-start',
                textAlign: 'start',
                borderBottom: '1px solid var(--color-border)',
                color: 'var(--color-text-main)',
                fontFamily: 'Cairo, sans-serif',
            },
        },
        muiTableBodyRowProps: {
            sx: {
                backgroundColor: 'var(--color-bg-paper)',
                '&:hover': {
                    backgroundColor: 'var(--color-bg-main) !important',
                    transition: 'background-color 0.2s',
                },
            },
        },

        // 3. Default Behaviors & Loading
        enableGlobalFilter: true,
        enableDensityToggle: false,
        positionActionsColumn: 'last',
        initialState: {
            density: 'comfortable',
            showProgressBars: true, // تفعيل هذا افتراضياً
        },

        // --- التعديل هنا: تخصيص شريط التحميل ---
        muiLinearProgressProps: ({ isTopToolbar }) => ({
            color: 'primary', // استخدام لون الثيم الأساسي
            sx: {
                display: isTopToolbar ? 'block' : 'none',
                width: '100%',
                height: '3px', // جعل الشريط أنحف وأكثر أناقة
                position: 'absolute',
                bottom: 0, // وضعه أسفل التولبار مباشرة
                zIndex: 2,
            },
        }),
    };

    const table = useMaterialReactTable({
        ...defaultOptions,
        ...props,
        initialState: { ...defaultOptions.initialState, ...props.initialState },
        muiTablePaperProps: { ...defaultOptions.muiTablePaperProps, ...props.muiTablePaperProps },
    });

    return <MaterialReactTable table={table} />;
};