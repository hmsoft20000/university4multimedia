import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import type { UserType } from '@/features/auth/types'; // تأكد من المسار

interface RequireAuthProps {
    allowedTypes: UserType[];
}

export const RequireAuth = ({ allowedTypes }: RequireAuthProps) => {
    const { user } = useAuthStore();

    // 1. إذا لم يسجل الدخول، وجهه لصفحة الدخول
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // 2. إذا كان دوره غير مسموح به، وجهه لصفحة "غير مصرح" أو الرئيسية
    if (!allowedTypes.includes(user.type)) {
        // يمكن توجيهه لصفحة 403 مخصصة، أو إعادته للوحة التحكم الخاصة به
        return <Navigate to="/" replace />;
    }

    // 3. السماح بالمرور
    return <Outlet />;
};