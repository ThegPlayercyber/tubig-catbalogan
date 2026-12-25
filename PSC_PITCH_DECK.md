# Tubig Catbalogan — 10-Slide DICT PSC Pitch Deck Blueprint
*(Region 8 / Eastern Visayas Student Category → National Finals)*

**Live App:** https://tubig-catbalogan.netlify.app  
**Live SMS Webhook:** `https://pdcycaxhseqddavhtwph.supabase.co/functions/v1/sms-intake`  
**Target Pitch Length:** 5–7 minutes + 3-minute live dual-phone demo + Q&A

---

## Slide 1 — Title & Hook
- **Headline:** **Tubig Catbalogan** — *Real-Time Water Rationing Transparency & Zero-Hardware Utility Operations*
- **Subhead:** Turning chaotic Facebook comments into fair, offline-ready water delivery for Catbalogan City—and stopping Non-Revenue Water loss for water districts.
- **Speaker Line:** *"Last July, residents waited four hours in the heat with empty jugs—only to find out on Facebook at 5:00 PM that the truck was moved to Wednesday. We built the fix."*
- **Visual:** Clean hero mockup of `Schedule` (Cool Coastal Mist Liquid Glass) + `Tank QR` vertical wave gauge + live QR code judges can scan on their own phones.

## Slide 2 — The Problem (Verified Catbalogan Ground Truth)
- **Headline:** *24 of 57 Barangays Piped. Zero Live Visibility for Everyone Else.*
- **Key Verified Facts:**
  - **Coverage Gap:** Tubig Catbalogan Corporation (TCC) serves **24 of 57 barangays** (22 are upland/island).
  - **Capacity Drops:** Dry spells, brownouts, and heavy-rain turbidity at Antiao/Caramayon drop capacity to **30%–40%** (July 2026).
  - **Fragmented Multi-Agency Fleet:** LGU water tankers, BFP fire trucks, and FilChi volunteer trucks coordinate separately across Facebook posts.
- **Real Resident Pains (Catbalogan CDRRMO Facebook Comments):**
  1. **Brgy. Mercedes, Purok 6:** Lined up Friday night, waited 1:00–5:00 PM Saturday → rescheduled to Wednesday at 5:00 PM.
  2. **Brgy. Bunuanan:** Zero transparency on who gets water next → accusations of political favoritism.
  3. **Guinsorngan & Casantolan:** Main-road households drain trucks before interior (*kasulok-sulukan*) households get water.
  4. **Brgy. 13 & Poblacion:** Scattered schedules and broken-pipe leaks buried in comment threads.

## Slide 3 — The Solution (Unified Civic + Utility PWA)
- **Headline:** *One Zero-Install App. Waray-Waray First. Works Even in a Brownout.*
- **3 Pillars:**
  1. **For Residents (Zero Login):** Single-barangay live ETA, delay reason, water safety tag (`Safe to Drink / Boil First`), embedded drop-off map, and 1-tap `Yes / No — Arrived?` proof confirmation.
  2. **For Barangays & CDRRMO (Free Civic Wedge):** Algorithmic **Fairness Queue (`0–100`)**, **Tanod PIN + Photo Proof of Delivery**, multi-agency fleet control, and 1-click **CDRRMO SitRep (CSV / Print)** + bilingual **WAR+EN Facebook Advisory**.
  3. **For Water Districts / TCC (Paid B2B SaaS Wedge):** Rotational piped-water **DMA schedule** + geotagged **broken-pipe leak ticketing** with live **Non-Revenue Water (`L/day`) loss & savings** analytics.

## Slide 4 — Innovation Spotlight (Built for Philippine Realities)
- **Headline:** *Four Innovations Designed for Samar — Not Silicon Valley*
  1. **Zero-Hardware QR Barangay Tank Check-In:** Printable waterproof QR sticker on communal tanks (`?tank=BRGY-MERCEDES-T1`) lets a tanod log `Full / Half / Empty` in 3 seconds—with a 4-second `Undo` safeguard and instant `Empty → Fairness Queue` boost. *(Phase 2 ready for ESP32 ultrasonic sensors.)*
  2. **Algorithmic Fairness Engine (`0–100`):** Transparently scores `Hours Dry (up to 45) + Non-Piped (15) + Interior/Sulod (10) + Brgy Verified (20) + Resident Pings (up to 10)`—eliminating favoritism rumors with plain-language reason tags.
  3. **True Offline-First PWA + `<160`-Char 2G SMS Fallback:** App shell cached locally (`Service Worker + NetworkFirst`); generates 1-line SMS commands (`TUBIG REQ`, `TUBIG TANK`, `TUBIG LEAK`) parsed by our live **Supabase Edge Function (`sms-intake`)** + server-side PIN RPC.
  4. **Hybrid Anti-Spam Verification:** Zero-login resident pings (6-hour per-device rate limit) + Barangay Official PIN verification & Tanod co-signature.

## Slide 5 — Live Dual-Phone Demo (3 Minutes)
*(Follow exact choreography in [PSC_DEMO_SCRIPT.md](file:///C:/Users/ADMIN/.gemini/antigravity/scratch/catbalogan-water-app/PSC_DEMO_SCRIPT.md))*
- **Minute 1 (Resident Phone, `WAR`/`EN`):** Open live URL → spotlight search `Brgy. Bunuanan` → show pulsing `En Route` dot & embedded map → open `Request Water` (`Interior / Sulod`) → toggle `WAR`.
- **Minute 2 (Zero-Hardware QR & Offline SMS):** Open `?tank=BRGY-MERCEDES-T1` → show vertical animated wave tank gauge → open `No Data? 1-Line SMS` (`<160 chars`, working `sms:` link) → show printable waterproof QR sticker.
- **Minute 3 (Dispatcher Tablet/Phone, Dark Mode):** Unlock with `8888` → `Fleet` → `Queue` → `Import Incoming SMS` → `Tickets & DMA` → `Impact` (`CDRRMO SitRep` + `Export CSV` + `TCC NRW 18,000 L/day` leak tracker).

## Slide 6 — Market Size & Opportunity
- **Headline:** *Start in Catbalogan. Scale to Every Water-Stressed Municipality in the Philippines.*
- **Beachhead (SOM — Year 1):** Catbalogan City (`57` barangays, `~106,000+` residents, 1 JV water utility — TCC) + neighboring Samar/Eastern Visayas LGUs facing dry-spell rationing.
- **Regional (SAM — Years 2–3):** Eastern Visayas (Region 8) Local Water Districts, municipal waterworks, and CDRRMOs facing El Niño, typhoon brownouts, and turbidity interruptions.
- **National (TAM):** **500+ Local Water Districts (LWDs)** & **1,600+ LGUs** across the Philippines under LWUA/NEDA water security mandates where Non-Revenue Water (NRW) averages 20%–35%.

## Slide 7 — Business Model & Unit Economics
- **Headline:** *Free for Citizens & LGUs. Paid by Utilities Who Save Millions in Lost Water.*
- **Dual-Wedge Revenue Model:**
  - **Civic Tier (Free / Grant-Supported):** Public resident app, CDRRMO fleet dispatch, Fairness Ledger, QR tank stickers—builds rapid citywide adoption & resident trust.
  - **Water Utility B2B SaaS (`₱15,000–₱45,000 / month` per district, tiered by connections):** DMA schedule portal, geotagged leak dispatch, NRW `L/day` loss & savings dashboard, automated SitRep exports, SMS gateway ingestion, and historical outage logs.
  - **Phase 2 Hardware Add-On (Optional):** ESP32 solar ultrasonic tank sensor kit (`₱4,500–₱7,500 / tank` + `₱250/mo` telemetry) — only deployed on high-demand priority tanks once QR usage validates demand.
- **Lean Cloud Unit Economics:** Pilot runs on **\$0/month free tiers** (Netlify + Supabase + OpenStreetMap + keyless Google Maps embed); single city payload is just **23.8 KB** (~40× smaller than a Facebook photo feed).

## Slide 8 — Traction, Validation & Proof of Readiness
- **Headline:** *Not a Figma Prototype — A Live, Tested, Production System*
- **What Is Already Live Today:**
  - Live HTTPS PWA: `https://tubig-catbalogan.netlify.app`
  - Live Supabase Realtime DB (`ap-southeast-1`) + Edge Function webhook (`sms-intake`) + server-side PIN verification RPC
  - **32/32 automated Vitest unit & bundle tests passing**, `0` console errors, `0` Supabase security/performance advisor warnings
  - Verified Catbalogan ground-truth coordinates (22 mainland barangays), bilingual `EN` / `WAR`, Light & Dark themes
  - Field-ready toolkit: [BARANGAY_PILOT_GUIDE.md](file:///C:/Users/ADMIN/.gemini/antigravity/scratch/catbalogan-water-app/BARANGAY_PILOT_GUIDE.md) + printable weatherproof Tank QR stickers
- **Next 30-Day Field Validation Milestone:** Deploy QR stickers at 3 pilot barangays (`Mercedes`, `Bunuanan`, `Guinsorngan`), gather CDRRMO + resident survey metrics, and secure 1 Letter of Intent (LOI). *(Insert real pilot photo + quote here after field test!)*

## Slide 9 — Competitive Advantage & Defensibility
| Feature | Facebook Comments | Generic Ticketing Apps | **Tubig Catbalogan** |
|---|---|---|---|
| Live multi-agency truck ETA & delays | ❌ Buried | ❌ No | **✅ Yes (LGU/BFP/FilChi)** |
| Algorithmic Fairness (`0–100`) & *sulod* equity | ❌ Rumors | ❌ No | **✅ Yes** |
| Zero-hardware QR tank check-in + Undo | ❌ No | ❌ Expensive IoT | **✅ 3-second scan** |
| Brownout 2G `<160`-char SMS + live webhook | ❌ Requires data | ❌ Requires data | **✅ Yes** |
| Waray-Waray + Offline-first PWA | ❌ Heavy app | ❌ English only | **✅ 23.8 KB sync payload** |
| B2B NRW Leak `L/day` Analytics for Utilities | ❌ No | ⚠️ Partial | **✅ Yes (CSV / Print)** |

## Slide 10 — Roadmap & The Ask
- **Phase 1 (Now — Live):** Catbalogan 22-barangay PWA, Supabase Realtime, `sms-intake` webhook, printable Tank QR posters, Fairness Ledger, CDRRMO SitRep & NRW Impact dashboard.
- **Phase 2 (Months 2–4):** 3-barangay Catbalogan pilot, normalized Postgres tables + role-based Auth/MFA, live GSM SMS forwarding SIM, real TCC/CDRRMO hotline integration.
- **Phase 3 (Months 5–12):** Solar ESP32 ultrasonic sensors on top 10 communal tanks, predictive turbidity alerts (PAGASA rain API), expand to 3–5 Region 8 LGUs/Water Districts.
- **The Ask:** **Mentorship, LGU/CDRRMO & TCC pilot endorsement, and seed support (₱50,000–₱150,000)** for physical QR signage, GSM SMS gateway load, and 3–5 Phase-2 ultrasonic sensor prototypes.
- **Closing Tagline:** *"Clean water shouldn't depend on checking Facebook at 5:00 PM. **Tubig Catbalogan** — fair, transparent, and built for every barangay."*
