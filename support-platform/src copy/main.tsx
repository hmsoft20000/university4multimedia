import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AppProvider } from './providers/AppProvider';
import { getConfig, loadConfig } from '@/lib/config'; // استيراد getConfig
import { setupAxios } from '@/lib/axios';
import { initI18n } from '@/lib/i18n';
import { useThemeStore } from '@/stores/themeStore'; // استيراد الستور

const initApp = async () => {
  // 1. تحميل الإعدادات من السيرفر
  await loadConfig();
  const config = getConfig();

  // 2. تحديث Axios
  setupAxios();

  // 3. تهيئة الترجمة
  await initI18n();

  // 4. (الخطوة الجديدة) ضبط الثيم الافتراضي من الكونفيج
  // نتحقق أولاً: هل يوجد ثيم محفوظ مسبقاً في localStorage؟
  const savedTheme = localStorage.getItem('theme-storage');

  if (!savedTheme) {
    // إذا لم يكن هناك تفضيل محفوظ للمستخدم، نطبق القيمة الافتراضية من الكونفيج
    const defaultTheme = config.theme?.default as 'light' | 'dark';
    if (defaultTheme) {
      useThemeStore.getState().setTheme(defaultTheme);
    }
  }

  // 5. تشغيل التطبيق
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <AppProvider>
        <App />
      </AppProvider>
    </React.StrictMode>,
  );
};

initApp();