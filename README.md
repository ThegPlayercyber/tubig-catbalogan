# Tubig Catbalogan Tracker

A mobile-first civic & utility Progressive Web App (PWA) built for **Catbalogan City, Samar** to bring real-time transparency to emergency water rationing, rotational piped-water (DMA) schedules, zero-hardware QR communal tank check-ins, and broken-pipe Non-Revenue Water (NRW) leak reporting.

**Live Production App:** [https://tubig-catbalogan.netlify.app](https://tubig-catbalogan.netlify.app)  
**Target Competition:** DICT Philippine Startup Challenge (PSC) — Region 8 / Eastern Visayas → National Finals

---

## Core Capabilities

- **Single-Barangay Focus View (`Schedule`)** — Shows one barangay at a time with live status, ETA/delay reason, water safety tag (`Safe to Drink` / `Boil First` / `Washing Only`), household container cap, remaining containers, embedded Google Map drop-off pin, and A–Z fuzzy Spotlight search across **22 Catbalogan barangays**.
- **Public Fairness Ledger (`Fairness`)** — Deterministic `0–100` priority scoring (`Hours Dry` + `Non-Piped` + `Interior/Sulod` + `Brgy Official PIN` + capped `Resident Pings`) with plain-language reason pills, Tanod co-signed proof of delivery, and 1-tap resident `Yes / No — Arrived?` confirmation.
- **Zero-Hardware QR Tank Check-In & Reporting (`Report`)** — Printable weatherproof QR stickers (`?tank=BRGY-MERCEDES-T1`), animated vertical liquid wave tank gauge (`Full / Half / Empty`), de-emphasized active button, 4-second `Undo` toast, `Empty → Fairness Queue` auto-boost, plus resident complaint & geotagged broken-pipe leak ticketing (`CAT-XXXX`).
- **LGU / CDRRMO Dispatcher Board (`Dispatcher`)** — PIN-protected (`8888` demo PIN) multi-agency fleet control (`LGU Tanker`, `BFP Fire Truck`, `FilChi Volunteer`), 1-tap `Import Incoming SMS` parser, `Tickets & DMA` management, bilingual Waray-Waray + English Facebook Advisory formatter, **CDRRMO SitRep (`Export CSV` / `Print SitRep`)**, and **TCC NRW `L/day` leak analytics**.
- **Offline-First PWA & `<160`-Char 2G SMS Fallback** — Workbox `skipWaiting` + `clientsClaim` + `NetworkFirst` caching for instant offline access during brownouts, paired with 1-line SMS commands (`TUBIG REQ`, `TUBIG TANK`, `TUBIG LEAK`) and a live **Supabase Edge Function (`sms-intake`)** webhook.
- **Bilingual & Outdoor-Readable** — Instant **Waray-Waray / English (`WAR` / `EN`)** toggle, **Cool Coastal Mist** Light Mode + **Smoky Obsidian** Dark Mode (Apple iOS 26 Liquid Glass styling & motion), optional synthesized Web Audio droplet sounds (default OFF), and explicit `Reduce Motion` toggle.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 6, Tailwind CSS 4, Lucide Icons |
| Maps | Lazy-loaded Leaflet + OpenStreetMap + keyless Google Maps embed |
| PWA & Offline | `vite-plugin-pwa` (Workbox `NetworkFirst` navigation + precached app shell) |
| Cloud & Realtime | Supabase Postgres + Realtime (`public.water_app_state`, `ap-southeast-1`) |
| Serverless SMS Webhook | Supabase Edge Function (`supabase/functions/sms-intake`) + `verify_official_pin` RPC |
| Testing | Vitest 5 (`7` suites, `32+` tests incl. real Vite static env build check) |
| Hosting | Netlify HTTPS (`netlify.toml` SPA redirects) |

---

## Standardized 1-Line SMS Protocol (`<160` chars)

```text
TUBIG REQ <BRGY_CODE> <PUROK> <ROADSIDE|INTERIOR> <LOW|DRY24H|DRY3D>
TUBIG TANK <TANK_ID> <FULL|HALF|EMPTY> PIN<4DIGITS>
TUBIG LEAK <BRGY_CODE> <MINOR|BURST|BOOSTER> <SHORT_LANDMARK>
```

**Live Webhook Endpoint:**  
`POST https://pdcycaxhseqddavhtwph.supabase.co/functions/v1/sms-intake`  
Supports JSON `{ "body": "...", "from": "+639...", "dry_run": true }` and Twilio-style `application/x-www-form-urlencoded` (`Body` / `From`).

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Copy env template (optional — app runs seamlessly in localStorage fallback mode without keys)
cp .env.example .env

# Run dev server
npm run dev

# Run unit + Vite static env build tests
npm test

# Production build (outputs dist/ with sw.js & lazy MapView chunk)
npm run build
```

---

## Project Documentation

- [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) — Mission, verified Catbalogan ground truth, and architectural guardrails
- [PSC_PITCH_DECK.md](./PSC_PITCH_DECK.md) — 10-slide DICT PSC pitch deck blueprint
- [PSC_JUDGE_QA.md](./PSC_JUDGE_QA.md) — 15 crisp answers for tough judge Q&A
- [PSC_DEMO_SCRIPT.md](./PSC_DEMO_SCRIPT.md) — Live dual-phone demo choreography
- [BARANGAY_PILOT_GUIDE.md](./BARANGAY_PILOT_GUIDE.md) — 14-day Catbalogan barangay pilot checklist
- [supabase/schema.sql](./supabase/schema.sql) — Database schema, RLS policies, Realtime publication, and `verify_official_pin` RPC
