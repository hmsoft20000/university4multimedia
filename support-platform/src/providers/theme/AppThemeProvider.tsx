import { createTheme, ThemeProvider } from '@mui/material/styles';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import rtlPlugin from 'stylis-plugin-rtl';
import { prefixer } from 'stylis';
import type { ReactNode } from 'react';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { getConfig } from '@/lib/config';
import { useThemeStore } from '@/stores/themeStore'; // استيراد الستور الجديد

export const AppThemeProvider = ({ children }: { children: ReactNode }) => {
    const { i18n } = useTranslation();
    const dir = i18n.dir(i18n.language);
    const config = getConfig();

    // 1. قراءة الوضع الحالي من الستور
    const { mode } = useThemeStore();

    // دالة مساعدة لجلب قيمة اللون (Hex) من الكونفيج بناءً على الثيم الحالي
    // هذا يحل المشكلة لأننا نعطي MUI كود اللون وليس اسم المتغير
    const getHexColor = (variableName: string, fallback: string) => {
        return config.theme?.themes?.[mode]?.[variableName] || fallback;
    };

    // 2. حقن متغيرات الألوان بناءً على الـ mode الحالي
    useEffect(() => {
        // جلب متغيرات الثيم (light أو dark) من الكونفيج
        const themeVars = config.theme?.themes?.[mode];

        if (themeVars) {
            const root = document.documentElement;
            Object.entries(themeVars).forEach(([key, value]) => {
                root.style.setProperty(key, value);
            });
            // إضافة كلاس dark للـ html tag لدعم Tailwind dark mode أيضاً
            if (mode === 'dark') {
                root.classList.add('dark');
            } else {
                root.classList.remove('dark');
            }
        }
    }, [mode]); // إعادة التنفيذ عند تغير الـ mode

    // 4. إعداد الكاش (RTL/LTR)
    const cache = useMemo(() => {
        return dir === 'rtl'
            ? createCache({ key: 'muirtl', stylisPlugins: [prefixer, rtlPlugin] })
            : createCache({ key: 'muiltr' });
    }, [dir]);

    // 5. إعداد ثيم MUI وتصحيح الألوان
    const theme = useMemo(() => createTheme({
        direction: dir,
        palette: {
            mode: mode, // <--- هذا السطر هو الحل السحري لمشكلة الـ Labels

            // ربط ألوان MUI بمتغيرات CSS لضمان التطابق
            primary: {
                main: getHexColor('--color-primary', '#2563eb')
            },
            secondary: { main: getHexColor('--color-secondary', '#f59e0b') },
            background: {
                default: getHexColor('--color-background', '#ffffff'),
                paper: getHexColor('--color-surface', '#f3f4f6'),
            },
            text: {
                primary: getHexColor('--color-text-main', '#111827'),
                secondary: getHexColor('--color-text-secondary', '#6b7280'),
            },
        },
        typography: {
            fontFamily: i18n.language === 'ar' ? 'Cairo, sans-serif' : 'Instrument Sans, sans-serif',
        },
        components: {
            MuiPaper: {
                styleOverrides: {
                    root: {
                        // ضمان أن الخلفية تأخذ اللون الصحيح وتتبع لون البوردر
                        backgroundColor: getHexColor('--color-bg-paper', '#ffffff'),
                        backgroundImage: 'none', // إلغاء تفتيح اللون الافتراضي في MUI Dark Mode
                        color: getHexColor('--color-text-main', '#111827'),
                    }
                }
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: {
                        // لون البوردر الافتراضي
                        '& .MuiOutlinedInput-notchedOutline': {
                            borderColor: getHexColor('--color-text-secondary', '#6b7280'),
                            opacity: 0.2
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: getHexColor('--color-text-secondary', '#6b7280'),
                            opacity: 0.5
                        },
                    }
                }
            },
            MuiInputLabel: {
                styleOverrides: {
                    root: {
                        color: getHexColor('--color-text-secondary', '#6b7280'),
                    }
                }
            },
            MuiMenu: {
                styleOverrides: {
                    paper: {
                        backgroundColor: getHexColor('--color-bg-paper', '#ffffff'),
                        border: '1px solid ' + getHexColor('--color-border', '#e5e7eb'),
                    }
                }
            }
        }
    }), [dir, i18n.language, mode, getHexColor]);

    return (
        <CacheProvider value={cache}>
            <ThemeProvider theme={theme}>
                {children}
            </ThemeProvider>
        </CacheProvider>
    );
};