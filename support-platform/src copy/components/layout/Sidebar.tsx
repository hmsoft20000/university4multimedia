import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    ChevronLeft, ChevronRight, GridView,
    Logout, Person, Settings, ExpandLess, ExpandMore,
    Business, Assignment, SupportAgent, Group
} from '@mui/icons-material';
import { Avatar, List, ListItemButton, ListItemIcon, ListItemText, useTheme } from '@mui/material';
import { useAuthStore } from '@/stores/authStore';
import type { UserType } from '@/features/auth/types';
import clsx from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
    collapsed: boolean;
    onToggle: () => void;
}

export const Sidebar = ({ collapsed, onToggle }: SidebarProps) => {
    const { t } = useTranslation();
    const { user, logout } = useAuthStore();
    const location = useLocation();
    const theme = useTheme();
    const isRtl = theme.direction === 'rtl';

    const [isHovered, setIsHovered] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);

    // السايدبار يعتبر مفتوحاً إذا لم يكن مصغراً، أو إذا كان مصغراً ولكن الماوس فوقه
    const isExpanded = !collapsed || (collapsed && isHovered);

    const menuItems = [
        {
            text: t('dashboard'),
            icon: <GridView />,
            path: '/',
            types: ['admin', 'agent', 'admin_client', 'client']
        },
        {
            text: t('tickets_board'), // لوحة التذاكر
            icon: <Assignment />,
            path: '/tickets',
            types: ['admin', 'agent', 'admin_client', 'client']
        },
        {
            text: t('settings_page_title') || 'Settings', // أو 'الإعدادات'
            icon: <Settings />, // تأكد من استيراد Settings من @mui/icons-material
            path: '/settings',
            types: ['admin'] // للأدمن فقط
        },
        {
            text: t('companies_mgmt'),
            icon: <Business />,
            path: '/companies',
            types: ['admin'] // فقط الأدمن
        },
        {
            text: t('agents_mgmt'), // موظفي النظام
            icon: <SupportAgent />,
            path: '/agents',
            types: ['admin'] // فقط الأدمن
        },
        {
            text: t('employees_mgmt'), // موظفي الشركة (للعميل)
            icon: <Group />,
            path: '/company-users',
            types: ['admin_client'] // فقط مدير الشركة
        },
    ];

    return (
        <motion.aside
            initial={false}
            animate={{ width: isExpanded ? 280 : 80 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => {
                setIsHovered(false);
                setUserMenuOpen(false);
            }}
            className={clsx(
                "fixed top-0 h-screen bg-background-paper z-50 flex flex-col shadow-sm transition-all duration-300",
                isRtl ? "right-0 border-l border-border" : "left-0 border-r border-border",
                collapsed && isExpanded && "shadow-2xl"
            )}
        >
            {/* 1. Logo Section */}
            <div className="h-20 flex items-center justify-center border-b border-border relative shrink-0">

                <div className="flex items-center justify-center w-full overflow-hidden px-2">
                    {isExpanded ? (
                        <motion.h1
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.1 }}
                            className="text-2xl font-black text-text-main tracking-tighter whitespace-nowrap"
                        >
                            Support<span className="text-primary">App</span>
                        </motion.h1>
                    ) : (
                        <div className="w-10 h-10 bg-primary/10 rounded-xl grid place-items-center text-primary font-bold text-xl">
                            S
                        </div>
                    )}
                </div>

                {/* Toggle Button */}
                <button
                    onClick={onToggle}
                    className={clsx(
                        "absolute top-1/2 transform -translate-y-1/2 bg-background-paper border border-border text-text-secondary rounded-full p-1.5 shadow-md hover:bg-background hover:text-primary transition-colors z-50 flex items-center justify-center",
                        isRtl ? "-left-3" : "-right-3"
                    )}
                    title={collapsed ? "تثبيت القائمة" : "تصغير القائمة"}
                >
                    {collapsed
                        ? (isRtl ? <ChevronLeft fontSize="small" /> : <ChevronRight fontSize="small" />)
                        : (isRtl ? <ChevronRight fontSize="small" /> : <ChevronLeft fontSize="small" />)
                    }
                </button>
            </div>

            {/* 2. Menu Items */}
            <div className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-2 no-scrollbar overflow-x-hidden">
                {menuItems.map((item) => {
                    if (!user || !item.types.includes(user.type as UserType)) return null;
                    const isActive = location.pathname === item.path;
                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) => clsx(
                                "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group relative",
                                isActive
                                    ? "bg-primary/10 text-primary font-bold"
                                    : "text-text-secondary hover:bg-background hover:text-text-main"
                            )}
                        >
                            {isActive && (
                                <span className={clsx(
                                    "absolute top-1/2 -translate-y-1/2 h-6 w-1 bg-primary",
                                    isRtl ? "right-0 rounded-l-full" : "left-0 rounded-r-full"
                                )} />
                            )}

                            <div className={clsx("transition-colors min-w-[24px]", isActive ? "text-primary" : "text-text-secondary group-hover:text-text-main")}>
                                {item.icon}
                            </div>

                            {isExpanded && (
                                <motion.span
                                    initial={{ opacity: 0, x: isRtl ? -10 : 10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="text-sm whitespace-nowrap overflow-hidden"
                                >
                                    {item.text}
                                </motion.span>
                            )}
                        </NavLink>
                    );
                })}
            </div>

            {/* 3. Footer */}
            <div className="p-3 border-t border-border bg-background-paper shrink-0 flex flex-col gap-2">
                <AnimatePresence>
                    {userMenuOpen && isExpanded && (
                        <motion.div
                            initial={{ height: 0, opacity: 0, marginBottom: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginBottom: 8 }}
                            exit={{ height: 0, opacity: 0, marginBottom: 0 }}
                            className="overflow-hidden bg-background rounded-xl border border-border"
                        >
                            <List disablePadding dense>
                                <ListItemButton component={NavLink} to="/profile" sx={{ py: 1.5 }}>
                                    <ListItemIcon sx={{ minWidth: 32 }}><Person fontSize="small" className="text-text-secondary" /></ListItemIcon>
                                    <ListItemText primary="الملف الشخصي" primaryTypographyProps={{ fontSize: 13, textAlign: 'start', color: 'text.secondary' }} />
                                </ListItemButton>
                                <ListItemButton sx={{ py: 1.5 }}>
                                    <ListItemIcon sx={{ minWidth: 32 }}><Settings fontSize="small" className="text-text-secondary" /></ListItemIcon>
                                    <ListItemText primary="الإعدادات" primaryTypographyProps={{ fontSize: 13, textAlign: 'start', color: 'text.secondary' }} />
                                </ListItemButton>
                                <ListItemButton onClick={logout} sx={{ py: 1.5 }}>
                                    <ListItemIcon sx={{ minWidth: 32 }}><Logout fontSize="small" color="error" /></ListItemIcon>
                                    <ListItemText primary="تسجيل الخروج" primaryTypographyProps={{ fontSize: 13, color: 'error.main', textAlign: 'start' }} />
                                </ListItemButton>
                            </List>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div
                    onClick={() => isExpanded && setUserMenuOpen(!userMenuOpen)}
                    className={clsx(
                        "flex items-center gap-3 p-2 rounded-xl transition-colors select-none",
                        isExpanded ? "cursor-pointer hover:bg-background" : "justify-center cursor-default",
                        userMenuOpen && isExpanded ? "bg-background" : ""
                    )}
                >
                    <Avatar
                        src={user?.first_name}
                        alt={user?.first_name}
                        sx={{ width: 40, height: 40, bgcolor: 'var(--color-primary)', fontSize: '1rem', borderRadius: 3 }}
                        variant="rounded"
                    >
                        {user?.first_name?.[0]?.toUpperCase()}
                    </Avatar>

                    {isExpanded && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex-1 overflow-hidden text-start"
                        >
                            <div className="flex items-center justify-between w-full">
                                <div className="overflow-hidden">
                                    <h4 className="text-sm font-bold text-text-main truncate capitalize">
                                        {user?.first_name} {user?.last_name}
                                    </h4>
                                    <p className="text-[11px] text-text-secondary truncate font-sans">{user?.email}</p>
                                </div>
                                {userMenuOpen ? <ExpandMore className="text-text-secondary" fontSize="small" /> : <ExpandLess className="text-text-secondary" fontSize="small" />}
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </motion.aside>
    );
};