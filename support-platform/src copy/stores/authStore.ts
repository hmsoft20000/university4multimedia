import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/features/auth/types';
import { getConfig } from '@/lib/config';
import { logout as logoutApi } from '@/features/auth/api/authApi';

// interface AuthState {
//     user: User | null;
//     token: string | null;
//     isAuthenticated: boolean;

//     // Actions
//     setAuth: (user: User, token: string) => void;
//     logout: () => void;
// }

interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;

    // Actions
    setAuth: (user: User, token: string) => void;
    setUser: (user: User) => void; // <--- 1. إضافة التعريف هنا
    logout: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            isAuthenticated: false,

            setAuth: (user, token) => {
                const config = getConfig();

                // التخزين فقط إذا كان النظام يعتمد على التوكن
                if (config.authMethod === 'token' && token) {
                    localStorage.setItem('token', token);
                }

                set({ user, token: token || null, isAuthenticated: true });
            },

            setUser: (user) => {
                set({ user }); 
            },

            logout: async () => {
                try {
                    // 1. محاولة إخبار السيرفر بتسجيل الخروج
                    await logoutApi();
                } catch (error) {
                    // حتى لو فشل السيرفر (مثلاً التوكن منتهي)، نكمل عملية التنظيف محلياً
                    console.warn("Logout API failed, clearing local state anyway.", error);
                } finally {
                    // 2. تنظيف البيانات محلياً في كل الأحوال
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    set({ user: null, token: null, isAuthenticated: false });

                    // اختياري: إعادة توجيه كاملة لضمان تنظيف الذاكرة
                    // window.location.href = '/login'; 
                }
            },
            // logout: () => {
            //     localStorage.removeItem('token');
            //     set({ user: null, token: null, isAuthenticated: false });
            // },
        }),
        {
            name: 'auth-storage', // اسم المفتاح في localStorage
            partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
            // ملاحظة: لا نحفظ التوكن هنا لأننا حفظناه يدوياً و zustand persist قد يتعارض أحياناً مع الاستدعاء المباشر في axios
            // لكن للتسهيل سنعتمد على localStorage المباشر في الـ axios interceptor
        }
    )
);