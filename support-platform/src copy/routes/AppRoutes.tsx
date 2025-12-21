import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { RequireAuth } from '@/components/auth/RequireAuth';

// Pages
import { DashboardPage } from '@/features/dashboard/routes/DashboardPage';
import { CompaniesPage } from '@/features/companies/routes/CompaniesPage';
import { AgentsPage } from '@/features/agents/routes/AgentsPage'; // موظفي النظام
import { ClientsPage } from '@/features/companyUsers/routes/ClientsPage'; // الصفحة الجديدة
import { TicketsBoardPage } from '@/features/tickets/routes/TicketsBoardPage';
import { LoginPage } from '@/features/auth/routes/LoginPage';
import { ProfilePage } from '@/features/profile/routes/ProfilePage';
import { CompanyRegisterPage } from '@/features/auth/routes/CompanyRegisterPage';
import { SettingsPage } from '@/features/settings/routes/SettingsPage';


export const AppRoutes = () => {
    return (
        <Routes>

            <Route path="/login" element={<LoginPage />} />
            <Route path="register-company" element={<CompanyRegisterPage />} />

            {/* المسارات المحمية داخل الـ Layout */}
            <Route element={<MainLayout />}>


                {/* 1. الكل يرى الـ Dashboard والـ Tickets (لكن المحتوى يختلف داخلياً) */}
                <Route element={<RequireAuth allowedTypes={['admin', 'agent', 'admin_client', 'client']} />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/tickets" element={<TicketsBoardPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                </Route>

                {/* 2. الـ Admin فقط يرى الشركات وموظفي النظام */}
                <Route element={<RequireAuth allowedTypes={['admin']} />}>
                    <Route path="/companies" element={<CompaniesPage />} />
                    <Route path="/agents" element={<AgentsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                </Route>

                {/* 3. الـ Admin Client فقط يرى موظفي شركته */}
                <Route element={<RequireAuth allowedTypes={['admin_client']} />}>
                    <Route path="/company-users" element={<ClientsPage />} />
                </Route>

            </Route>

            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};