import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom'; // أضفنا useLocation
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { motion } from 'framer-motion';
import { useTheme } from '@mui/material/styles';
import clsx from 'clsx'; // مكتبة مفيدة لدمج الكلاسات (غالباً مثبتة، أو استخدم template literals)

export const MainLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const theme = useTheme();
    const isRtl = theme.direction === 'rtl';

    // 1. معرفة المسار الحالي
    const location = useLocation();

    // 2. قائمة بالمسارات التي نريدها بعرض كامل
    const fullWidthRoutes = ['/tickets'];
    const isFullWidth = fullWidthRoutes.includes(location.pathname);

    return (
        <div className="min-h-screen bg-background flex overflow-hidden transition-colors duration-300">

            <Sidebar
                collapsed={collapsed}
                onToggle={() => setCollapsed(!collapsed)}
            />

            <motion.div
                // الديناميكية هنا: نغير الخاصية التي نطبق عليها الأنيميشن بناءً على اللغة
                animate={{
                    [isRtl ? 'marginRight' : 'marginLeft']: collapsed ? 80 : 280
                }}
                // إضافة transition smooth ليتوافق مع سرعة السايدبار
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="flex-1 flex flex-col min-h-screen w-full transition-all"
            >
                <Navbar />

                <main className="flex-1 p-6 lg:p-8 overflow-y-auto overflow-x-hidden">
                    {/* 3. تطبيق الكلاس شرطياً */}
                    <div className={clsx(
                        "mx-auto transition-all duration-300",
                        isFullWidth ? "w-full max-w-none" : "max-w-7xl"
                    )}>
                        <Outlet />
                    </div>
                </main>
            </motion.div>

        </div>
    );
};