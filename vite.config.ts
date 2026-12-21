import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'capture-html-shell-for-server',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const builtIndexPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(builtIndexPath)) return;

          const html = fs.readFileSync(builtIndexPath, 'utf8');
          const generatedDir = path.resolve(
            import.meta.dirname,
            'server',
            'generated',
          );
          fs.mkdirSync(generatedDir, {recursive: true});

          // Emit TS module so Vercel serverless functions always bundle the exact HTML shell
          const tsModule = `// Auto-generated during vite build — do not edit manually.\nexport const INDEX_HTML_TEMPLATE = ${JSON.stringify(html)};\n`;
          fs.writeFileSync(
            path.resolve(generatedDir, 'index-html.ts'),
            tsModule,
            'utf8',
          );

          // Also keep plain HTML copy for local inspection/fallback
          fs.writeFileSync(
            path.resolve(generatedDir, 'index.html'),
            html,
            'utf8',
          );

          // Remove dist/index.html so Vercel NEVER bypasses /api/page to serve static HTML
          fs.rmSync(builtIndexPath, {force: true});
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': 'http://127.0.0.1:3001',
        '/robots.txt': 'http://127.0.0.1:3001',
        '/lacuna/catalog.xml': 'http://127.0.0.1:3001',
      },
    },
  };
});
