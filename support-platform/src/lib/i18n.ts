import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';
import { getConfig } from './config';

const updateHtmlAttributes = (lng: string) => {
    const dir = i18n.dir(lng);
    document.dir = dir;
    document.documentElement.lang = lng;
};

export const initI18n = async () => {
    const config = getConfig();

    const basename = import.meta.env.VITE_BASE_FOLDER || "/";
    // 1. تحديد اللغة الأولية يدوياً وبدقة
    // المنطق: هل يوجد لغة محفوظة؟ إذا لا، خذ اللغة من الكونفيج. إذا فشل، خذ العربية.
    const savedLang = localStorage.getItem('i18nextLng');
    const initialLang = savedLang || config.defaultLanguage || 'ar';

    await i18n
        .use(HttpBackend)
        .use(LanguageDetector)
        .use(initReactI18next)
        .init({
            // هذا السطر هو الحل: نجبره على البدء بهذه اللغة
            lng: initialLang,

            fallbackLng: config.defaultLanguage,
            supportedLngs: config.supportedLanguages,

            backend: {
                loadPath: basename + 'lang/{{lng}}.json?v=' + new Date().getTime(),
            },

            detection: {
                order: ['localStorage'], // الترتيب: التخزين المحلي فقط
                caches: ['localStorage'], // أين نحفظ اللغة المختارة
                lookupLocalStorage: 'i18nextLng',
            },

            interpolation: {
                escapeValue: false,
            },
        });

    // تحديث الـ HTML
    updateHtmlAttributes(i18n.language);

    // مراقبة التغييرات
    i18n.on('languageChanged', (lng) => {
        updateHtmlAttributes(lng);
    });
};

export default i18n;