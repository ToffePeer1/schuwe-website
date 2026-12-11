# schuwelichtoplossingen.nl

Website for Schuwe Lichtoplossingen: Vite + React + TypeScript, hosted as a Cloudflare Worker with static assets.
The Worker only handles the booking form (`/api/booking`); everything else is served as static files.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173, booking form runs dry (validates and logs, sends nothing)
npm test           # booking validation + API handler tests
npm run typecheck  # site and Worker
npm run preview    # build, then run the real Worker locally in Cloudflare's runtime (wrangler dev)
```

## Structure

| Path | What |
| --- | --- |
| `src/App.tsx` | The page: logo, the sections in order, footer. |
| `src/sections/` | One component (and CSS module) per section: Hero, Footage, Equipment, Controller, Steps, Booking, Footer. |
| `src/components/` | Reusable parts: Logo, Video, StrobeClip (click to play), Picture, Heading. |
| `src/content.ts` | All copy and facts (equipment, controller, steps, contact). |
| `src/media.ts` | The clips and photos in `public/media/`. |
| `src/booking/` | The form schema (shared with the server) and the `useBooking` hook. |
| `server/booking.ts` | The booking handler: validation, spam checks, hourly/daily caps, mail via Resend. |
| `worker/index.ts` | The Cloudflare Worker: routes `/api/booking` to the handler, with a burst rate limit. |
| `wrangler.jsonc` | Worker config: assets, domain, rate limit, variables. |
| `public/_headers` | Security and cache headers for the static files. |
| `scripts/` | `build-media.sh` (clips and photos), `strobe/` (face-blurred strobe clip), `make-logo.cjs` (logo outlines, `npm run logo`). |

## Deploy (Cloudflare)

One-time:

```bash
npx wrangler login
```

Then every deploy:

```bash
npm run deploy     # type check, build, wrangler deploy
```

The Worker is called `schuwe-website`. `wrangler.jsonc` attaches it to `schuwe.toffepeer.net` for now; once
`schuwelichtoplossingen.nl` is on Cloudflare, swap the `routes` entry for the two lines in the comment there and deploy again.

### Booking mail (Resend)

1. Create an account at [resend.com](https://resend.com) and add the domain. Its DNS records go in Cloudflare DNS.
2. Set the secrets (each command asks for the value; they are stored encrypted at Cloudflare, never in the repo):

```bash
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put BOOKING_TO_EMAILS     # e.g. info@schuwelichtoplossingen.nl, or both addresses comma-separated
npx wrangler secret put BOOKING_FROM_EMAIL    # e.g. Schuwe Lichtoplossingen <website@schuwelichtoplossingen.nl>
```

3. Remove `"BOOKING_DRY_RUN": "1"` from `vars` in `wrangler.jsonc` and deploy.

Until then the form runs dry: it validates and logs, and sends nothing. Without dry-run mode and without
the secrets, the form answers with an error, so a visitor is never told a request arrived when it didn't.

Customers leave an email address, a phone number, or both (at least one is required). With an email address,
replying to the notification goes straight to them.

Spam protection: a hidden honeypot field, a minimum fill time, Cloudflare's rate limiter (3 per minute per visitor),
and caps in the handler (5 per hour per visitor, 30 per hour and 100 per day for the whole site; best effort per Worker instance).

## Analytics

- **Page views:** Cloudflare Web Analytics (dashboard → Analytics & Logs → Web Analytics). Cookie-free, so no cookie banner.
  Enable it for the site's hostname; `public/_headers` already allows its script in the Content-Security-Policy.
- **Booking API logs:** dashboard → Workers & Pages → `schuwe-website` → Logs (errors and dry-run lines).

## WhatsApp

Set `VITE_WHATSAPP_URL` in `.env` before building to show a WhatsApp button, for example a WhatsApp username link once
usernames are available in the Netherlands. Leave it empty and the button stays hidden. No phone number is published.

## Media

All clips are cut so that no face is recognizable: empty rooms, beams above the crowd, and backlit silhouettes from behind.
The strobe clip has its faces blurred (see `scripts/strobe/README.md`); it flashes, so the site only plays it on request.
To rebuild the other media after changing a cut (needs ffmpeg):

```bash
npm run media -- path/to/SchuweLichtenMedia path/to/dmx-controller
```
