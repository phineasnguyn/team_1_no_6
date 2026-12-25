import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
export default defineConfig({
  optimizeDeps: { include: ['chart.js/auto'] },
  cacheDir: process.env.API_TARGET?.includes('8100') ? 'node_modules/.vite-qa' : 'node_modules/.vite',
  plugins: [vue({ template: { transformAssetUrls: false } })],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: process.env.API_TARGET || 'http://127.0.0.1:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
        configure(proxy) {
          // Vite logs req.url on proxy failure. Drop the secret only after forwarding failed.
          proxy.on('error', (_error, req) => {
            if (req.url?.startsWith('/user/activate.php?')) req.url = '/user/activate.php';
          });
        },
      },
    },
  },
  test: { include: ['src/**/*.test.js'] },
});
