import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const BACKEND_URL =
  process.env.VITE_BACKEND_URL ||
  process.env.BACKEND_URL ||
  'https://troki-production.up.railway.app';

const proxyConfig = {
  '/api': {
    target: BACKEND_URL,
    changeOrigin: true,
    secure: false,
    headers: {
      origin: BACKEND_URL,
    },
    cookieDomainRewrite: '',
    configure: (proxy: any) => {
      proxy.on('proxyReq', (proxyReq: any) => {
        proxyReq.setHeader('origin', BACKEND_URL);
      });
      proxy.on('proxyRes', (proxyRes: any, req: any) => {
        const setCookie = proxyRes.headers['set-cookie'];
        if (Array.isArray(setCookie)) {
          const isHttps =
            req.headers['x-forwarded-proto'] === 'https' ||
            (req.headers.referer && String(req.headers.referer).startsWith('https://'));
          proxyRes.headers['set-cookie'] = setCookie.map((cookie: string) => {
            let updated = cookie.replace(/;\s*Domain=[^;]+/gi, '');
            if (!isHttps) {
              updated = updated.replace(/;\s*Secure/gi, '');
            }
            return updated;
          });
        }
      });
    },
  },
  '/health': {
    target: BACKEND_URL,
    changeOrigin: true,
    secure: false,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
    proxy: proxyConfig,
  },
  preview: {
    port: 5173,
    host: true,
    allowedHosts: true,
    proxy: proxyConfig,
  },
});
