import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import glob from 'fast-glob';

function getInputFiles() {
    return [
        'resources/css/app.css',
        ...glob.sync('resources/css/app/*.css'),

        'resources/js/app.js',
        ...glob.sync('resources/js/**/main.js'),
    ];
}

export default defineConfig({
    plugins: [
        laravel({
            input: getInputFiles(),
            refresh: true,
        }),
        tailwindcss(),
    ],
});
