# Algo15 — Software Edition

Official web application for **Algo15 — Software Edition**, a 24-hour inter-college software hackathon hosted by the Department of Computer Science and Engineering at KPR Institute of Engineering and Technology (KPRIET), Coimbatore (February 2027).

## Project Structure

- `public/images/` — Compressed WebP artwork, hero backdrops, prize vault assets, partner logo, and `og-card.jpg` social preview.
- `public/_headers` — Security and cache headers deployed with Cloudflare Workers Static Assets.
- `public/robots.txt` & `public/sitemap.xml` — Search engine crawl and canonical URL configuration.
- `404.html` — Dedicated Vite multi-page entry generating `dist/404.html` for HTTP 404 responses.
- `src/config/siteConfig.js` — Centralized canonical domain, registration links, problem reveal config, timelines, Round 1/Round 2 details, rules, FAQs, sponsors, and coordinator contacts.
- `src/components/` — Modular section components, Three.js scenes, interactive canvas widgets, navigation, and footer.
- `src/utils/` — Device performance tiering, canvas visibility gating, resize helpers, and reduced-motion utilities.
- `wrangler.jsonc` — Cloudflare Workers Static Assets deployment configuration.

## Updating Live Event Links & Domain

All external event links and domain settings live in `src/config/siteConfig.js`:

- `CANONICAL_BASE_URL` — Primary deployed base URL (also update `<link rel="canonical">`, `og:*`/`twitter:*` URLs in `index.html`, `public/robots.txt`, and `public/sitemap.xml` when switching to the official college domain).
- `SITE_CONFIG.unstopUrl` — Unstop registration URL. Leaving this as `''` keeps `RegisterButton` CTAs displaying a clean `"Unstop registration link will be live shortly."` notice until pasted.
- `SITE_CONFIG.whatsappUrl` — Official participant WhatsApp community invite link
- `SITE_CONFIG.instagramUrl` — Official Instagram profile URL
- `SITE_CONFIG.contactEmail` / `mailtoUrl` — Organizing desk email (`algo15@kpriet.ac.in`)
- `PROBLEM_STATEMENT_CONFIG` — Round 1 challenge reveal toggle (`isRevealed`), title/summary/highlights, Problem PDF URL, and Report Guidelines PDF URL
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

This repository deploys the Vite build output (`./dist`) via Cloudflare Workers Static Assets configured with `"not_found_handling": "404-page"`, serving `dist/404.html` with a true HTTP `404` status on unmatched routes.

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
