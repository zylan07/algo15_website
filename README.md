# Algo15 — Software Edition

Official web application for **Algo15 — Software Edition**, a 24-hour SDG-based inter-college software hackathon hosted by the Department of Computer Science and Engineering at KPR Institute of Engineering and Technology (KPRIET), Coimbatore (February 2027).

## Project Structure

- `public/images/` — Compressed WebP artwork, hero backdrops, prize vault assets, and partner logo.
- `public/_headers` — Security and cache headers deployed with Cloudflare Workers Static Assets.
- `src/config/siteConfig.js` — Centralized event URLs, schedule timelines, SDG tracks, Round 1/Round 2 details, FAQs, sponsors, and coordinator contacts.
- `src/components/` — Modular section components, Three.js scenes, interactive canvas widgets, navigation, and footer.
- `src/utils/` — Device performance tiering, canvas visibility gating, resize helpers, and reduced-motion utilities.
- `wrangler.jsonc` — Cloudflare Workers Static Assets deployment configuration.

## Updating Live Event Links

All external event links and partner metadata live in `src/config/siteConfig.js`:

- `SITE_CONFIG.unstopUrl` — Unstop registration and competition page URL
- `SITE_CONFIG.whatsappUrl` — Official participant WhatsApp community invite link
- `SITE_CONFIG.instagramUrl` — Official Instagram profile URL
- `SITE_CONFIG.contactEmail` / `mailtoUrl` — Organizing desk email (`algo15@kpriet.ac.in`)
- `SITE_CONFIG.pptTemplateUrl` — Official Round 1 presentation template download URL
- `SPONSORS_DATA` — Partner tiers, logos, and outbound links

## Local Development

```bash
npm install
npm run dev
```

Build the production bundle and preview locally:

```bash
npm run build
npm run preview
```

## Cloudflare Workers Deployment

This repository deploys the Vite build output (`./dist`) directly via Cloudflare Workers Static Assets with SPA fallback routing (`not_found_handling: "single-page-application"`).

### CLI Deployment

```bash
npx wrangler login
npm run deploy
```

To test the production bundle locally in Wrangler before deploying:

```bash
npm run cf:dev
```

### Cloudflare Git Integration

When connecting this repository in the Cloudflare dashboard (Workers & Pages):

- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`
