import type { ReactNode } from 'react';
import '@/lib/i18n'; // مجرد استيراد الملف لتشغيل الإعدادات

export const AppLanguageProvider = ({ children }: { children: ReactNode }) => {
    return <>{children}</>;
};