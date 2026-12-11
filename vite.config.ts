import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleBooking } from './server/booking.ts';

// Serves POST /api/booking during `npm run dev`, with the same handler as production.
// Without RESEND_API_KEY in .env it runs dry: it validates and logs instead of sending.
// Production runs on Cloudflare (worker/index.ts); this middleware is for `npm run dev` only.
function bookingApi(env: Record<string, string>): Plugin {
  return {
    name: 'schuwe-booking-api',
    configureServer(server) {
      server.middlewares.use('/api/booking', (req, res) => {
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', async () => {
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
          const request = new Request('http://localhost/api/booking', {
            method: req.method,
            headers,
            body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
          });
          const response = await handleBooking(request, {
            env,
            clientIp: req.socket.remoteAddress ?? 'dev',
            log: (m, d) => server.config.logger.info(`${m} ${d ? JSON.stringify(d) : ''}`),
          });
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(await response.text());
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const loaded = loadEnv(mode, process.cwd(), '');
  const env = { ...loaded, BOOKING_DRY_RUN: loaded.BOOKING_DRY_RUN ?? (loaded.RESEND_API_KEY ? '0' : '1') };
  return {
    plugins: [react(), bookingApi(env)],
    server: { port: 5173 },
    build: { target: 'es2022' },
  };
});
