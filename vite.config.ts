import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'local-health-endpoint',
      configureServer(server) {
        server.middlewares.use('/health', (_req, res) => {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              status: 'ok',
              service: 'vyasa-pulse-dev',
              timestamp: new Date().toISOString(),
            })
          );
        });
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      '/proxy-auth': {
        target: 'https://auth.dhi-edu.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/proxy-auth/, ''),
      },
      '/proxy-dhi': {
        target: 'https://svyasauniversity.dhi-edu.com',
        changeOrigin: true,
        secure: true,
        cookieDomainRewrite: '',
        rewrite: (path) => path.replace(/^\/proxy-dhi/, ''),
      },
      '/proxy-mcq': {
        target: 'https://mcq.dhi-edu.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/proxy-mcq/, ''),
      },
    },
  },
});
