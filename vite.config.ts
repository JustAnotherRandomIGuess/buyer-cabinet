import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// GitHub Pages не умеет перенаправлять все адреса на index.html.
// Кладём копию страницы по каждому внутреннему адресу, чтобы прямая ссылка
// отвечала кодом 200, а 404.html показывал наш экран «Страница не найдена».
const PAGES = ['orders/853933/index.html', 'orders/853933/invoice/index.html', '404.html'];

function staticRoutes(): Plugin {
  return {
    name: 'static-routes',
    apply: 'build',
    closeBundle() {
      for (const page of PAGES) {
        const target = join('dist', page);
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync('dist/index.html', target);
      }
    },
  };
}

export default defineConfig({
  base: '/buyer-cabinet/',
  plugins: [react(), tailwindcss(), staticRoutes()],
});
