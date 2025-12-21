import type { ReactNode } from 'react';
import { AppThemeProvider } from './theme/AppThemeProvider';
import { QueryProvider } from './api/QueryProvider';
import { AppLanguageProvider } from './i18n/AppLanguageProvider'; // Import
import { BrowserRouter } from 'react-router-dom';

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const basename = import.meta.env.VITE_BASE_FOLDER || "/";
    return (
        <QueryProvider>
            <AppLanguageProvider> {/* اللغة أولاً */}
                <AppThemeProvider>  {/* الثيم يعتمد على اللغة */}
                    <BrowserRouter basename={basename}>
                        {children}
                    </BrowserRouter>
                </AppThemeProvider>
            </AppLanguageProvider>
        </QueryProvider>
    );
};