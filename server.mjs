import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProxyMiddleware } from 'http-proxy-middleware';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 3000;

const AUTH_TARGET = (process.env.VITE_AUTH_BASE_URL || 'https://auth.dhi-edu.com').replace(/\/$/, '');
const DHI_TARGET = (
  process.env.DHI_ORIGIN ||
  (process.env.VITE_DHI_API_URL
    ? new URL(process.env.VITE_DHI_API_URL).origin
    : 'https://svyasauniversity.dhi-edu.com')
).replace(/\/$/, '');
const MCQ_TARGET = (
  process.env.MCQ_ORIGIN ||
  (process.env.VITE_MCQ_API_URL
    ? new URL(process.env.VITE_MCQ_API_URL).origin
    : 'https://mcq.dhi-edu.com')
).replace(/\/$/, '');

function makeProxy(target) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    secure: true,
    cookieDomainRewrite: '',
    on: {
      proxyReq(proxyReq) {
        proxyReq.setHeader('origin', target);
        proxyReq.setHeader('referer', `${target}/`);
      },
    },
  });
}

const app = express();

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'vyasa-pulse',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use('/proxy-auth', makeProxy(AUTH_TARGET));
app.use('/proxy-dhi', makeProxy(DHI_TARGET));
app.use('/proxy-mcq', makeProxy(MCQ_TARGET));

app.use(express.static(distDir));

// Express 5 SPA fallback for client-side routes (/attendance, /timetable, /login, etc.)
app.use((_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`VyasaPulse server listening on http://0.0.0.0:${PORT}`);
});
