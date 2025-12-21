export type AuthMethod = 'token' | 'cookie';

export type ThemeConfig = {
    [key: string]: string; // مثل "--color-primary": "#..."
};

export type AppConfig = {
    baseUrl: string;
    defaultLanguage: string;
    supportedLanguages: string[];
    authMethod: AuthMethod;
    theme: {
        default: string;
        themes: {
            [key: string]: ThemeConfig;
        };
    };
};

// كائن لتخزين الإعدادات في الذاكرة
let config: AppConfig = {
    baseUrl: "",
    defaultLanguage: "ar",
    supportedLanguages: ["ar"],
    authMethod: 'token',
    theme: {
        default: "light",
        themes: {}
    }
};

// ... باقي الكود كما هو (loadConfig, getConfig)
export const loadConfig = async (): Promise<void> => {
    try {
        const basename = import.meta.env.VITE_BASE_FOLDER || "/";
        const response = await fetch(basename + "config.json?v=" + new Date().getTime());
        if (!response.ok) throw new Error("Failed to load config");
        const loadedConfig = await response.json();
        config = { ...config, ...loadedConfig };
    } catch (error) {
        console.error("Could not load runtime configuration:", error);
    }
};

export const getConfig = (): AppConfig => config;