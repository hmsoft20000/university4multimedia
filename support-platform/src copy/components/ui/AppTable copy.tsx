import { useTranslation } from 'react-i18next';
import {
    MaterialReactTable,
    useMaterialReactTable,
    type MRT_RowData,
    type MRT_TableOptions,
} from 'material-react-table';
import { MRT_Localization_AR } from 'material-react-table/locales/ar';
import { MRT_Localization_EN } from 'material-react-table/locales/en';
import { useTheme } from '@mui/material';

// تعريف الخصائص: نقبل كل خصائص MRT الأصلية
interface AppTableProps<TData extends MRT_RowData> extends MRT_TableOptions<TData> {
    // يمكننا إضافة خصائص خاصة بنا هنا مستقبلاً إذا احتجنا
}

export const AppTable = <TData extends MRT_RowData>(props: AppTableProps<TData>) => {
    const { i18n } = useTranslation();
    const theme = useTheme();

    // الإعدادات الافتراضية (Styling & Localization)
    const defaultOptions: Partial<MRT_TableOptions<TData>> = {
        // 1. Localization
        localization: i18n.language === 'ar' ? MRT_Localization_AR : MRT_Localization_EN,

        // 2. Styling (Semantic Colors via CSS Vars)
        muiTablePaperProps: {
            elevation: 0,
            sx: {
                borderRadius: '16px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-paper)',
                color: 'var(--color-text-main)',
                overflow: 'hidden',
            },
        },
        muiTableContainerProps: {
            sx: { backgroundColor: 'var(--color-bg-paper)' },
        },
        muiTopToolbarProps: {
            sx: {
                backgroundColor: 'var(--color-bg-paper)',
                borderBottom: '1px solid var(--color-border)',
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

        // 3. Default Behaviors
        enableGlobalFilter: true,
        enableDensityToggle: false, // تبسيط الواجهة
        positionActionsColumn: 'last',
        initialState: {
            density: 'comfortable',
            showProgressBars: true, // Default to true if loading
        },
        muiLinearProgressProps: ({ isTopToolbar }) => ({
            sx: {
                display: isTopToolbar ? 'block' : 'none', // Ensure it shows at the top
                width: '100%',
            },
        }),
    };

    // دمج الإعدادات: الخصائص الممررة (props) تغلب الإفتراضية (defaults)
    const table = useMaterialReactTable({
        ...defaultOptions,
        ...props,
        // دمج الـ State بذكاء لضمان عدم ضياع القيم الافتراضية إذا مرر المستخدم جزء منها
        initialState: { ...defaultOptions.initialState, ...props.initialState },
        muiTablePaperProps: { ...defaultOptions.muiTablePaperProps, ...props.muiTablePaperProps },
        // يمكنك تكرار الدمج اليدوي للخصائص المتداخلة (Nested Objects) الأخرى إذا لزم الأمر،
        // ولكن في الغالب Spread Operator يكفي إلا إذا أراد المستخدم دمج الـ styles وليس استبدالها.
    });

    return <MaterialReactTable table={table} />;
};