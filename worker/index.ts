// Cloudflare Worker: serves the built site (dist/) as static assets and handles POST /api/booking.
// Only /api/* runs this code (assets.run_worker_first in wrangler.jsonc); everything else is served
// straight from the asset store, with headers from public/_headers.
import { handleBooking, type BookingEnv } from '../server/booking';
import { ipKey } from '../server/ip';

interface Env extends BookingEnv {
  ASSETS: Fetcher;
  /** Burst limit per visitor (Cloudflare rate limiting binding, per location). */
  BOOKING_BURST: RateLimit;
}

// Shows up in the dashboard under Workers → schuwe-website → Logs.
const log = (message: string, detail?: unknown, level: 'info' | 'error' = 'error'): void => {
  const write = level === 'info' ? console.info : console.error;
  write(message, detail === undefined ? '' : JSON.stringify(detail));
};

function withApiHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'no-store');
  return new Response(response.body, { status: response.status, headers });
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname !== '/api/booking') {
      return new Response('Not found', { status: 404, headers: { 'X-Content-Type-Options': 'nosniff' } });
    }

    // Set by Cloudflare itself; a visitor cannot fake it.
    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';

    if (request.method === 'POST') {
      const { success } = await env.BOOKING_BURST.limit({ key: ipKey(clientIp) });
      if (!success) {
        return withApiHeaders(
          Response.json({ success: false, error: 'Te veel aanvragen. Probeer het later nog eens.' }, { status: 429 }),
        );
      }
    }

    return withApiHeaders(await handleBooking(request, { env, clientIp, log }));
  },
} satisfies ExportedHandler<Env>;
