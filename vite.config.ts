import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
