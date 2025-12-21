import { defineConfig, loadEnv } from "vite";
// import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import mkcert from "vite-plugin-mkcert";
import fs from "fs";
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const basePath = env.VITE_BASE_FOLDER || "/";
  return {
    base: basePath,
    server: {
      // This allows you to access the app via IP (e.g., 192.168.10.153)
      // host: "192.168.10.153",
      // proxy: {
      //   // Any request starting with /api or /sanctum will be forwarded to Laravel
      //   "/api": {
      //     target: "http://192.168.10.99:88/pma_project/public",
      //     changeOrigin: true,
      //     secure: true,
      //   },
      //   "/sanctum": {
      //     target: "http://192.168.10.99:88/pma_project/public",
      //     changeOrigin: true,
      //     secure: true,
      //   },
      // },
    },
    plugins: [
      react(),
      mkcert(),
      tailwindcss(),
      {
        name: "generate-htaccess",
        closeBundle() {
          const htaccessContent = `
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase ${basePath}
    
    Options -Indexes

    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteCond %{REQUEST_URI} (.+)/$
    RewriteRule ^ %1 [L,R=301]

    RewriteRule ^api/ - [L]

    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteRule ^ index.html [L]
</IfModule>

<IfModule mod_headers.c>
    <FilesMatch "\\.(html)$">
        Header set Cache-Control "no-cache, no-store, must-revalidate"
    </FilesMatch>
    <FilesMatch "\\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$">
        Header set Cache-Control "public, max-age=31536000, immutable"
    </FilesMatch>
</IfModule>
`;
          const distPath = path.resolve(__dirname, "dist/.htaccess");
          fs.writeFileSync(distPath, htaccessContent);
          console.log(`\n✅ Generated .htaccess with RewriteBase ${basePath}`);
        },
      },
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
