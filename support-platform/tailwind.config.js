/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class', // تفعيل الدارك مود بالكلاس
    theme: {
        extend: {
            fontFamily: {
                sans: ['Cairo', 'sans-serif'],
            },
            colors: {
                primary: {
                    DEFAULT: 'var(--color-primary)',
                    hover: 'var(--color-primary-hover)',
                },
                // ألوان الهيكل
                background: {
                    DEFAULT: 'var(--color-bg-main)', // خلفية الموقع
                    paper: 'var(--color-bg-paper)',  // خلفية البطاقات والسايدبار
                },
                text: {
                    main: 'var(--color-text-main)',
                    secondary: 'var(--color-text-secondary)',
                },
                border: 'var(--color-border)',

                // ألوان الحالات (ديناميكية)
                soft: {
                    blue: 'var(--color-blue-soft)',
                    orange: 'var(--color-orange-soft)',
                    red: 'var(--color-red-soft)',
                    green: 'var(--color-green-soft)',
                },
                status: {
                    blue: 'var(--color-blue-text)',
                    orange: 'var(--color-orange-text)',
                    red: 'var(--color-red-text)',
                    green: 'var(--color-green-text)',
                }
            }
        },
    },
    plugins: [],
}