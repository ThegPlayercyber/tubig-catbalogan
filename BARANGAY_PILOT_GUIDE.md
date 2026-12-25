# Tubig Catbalogan Tracker — Barangay & LGU Field-Pilot Guide

> **Deployment URL:** `https://tubig-catbalogan.netlify.app`  
> **Supabase Project:** `pdcycaxhseqddavhtwph` (`ap-southeast-1`, Singapore)  
> **Pilot Scope:** 5 priority barangays first — **Mercedes, Bunuanan, Guinsorngan, Casantolan, and Brgy. 13** (expandable to all 57 Catbalogan barangays).

---

## 1. Roles & Responsibilities

| Role | Device Needed | Access / PIN | Key Daily Actions |
| --- | --- | --- | --- |
| **Residents** | Any smartphone (or keypad phone via SMS) | **Zero login** | Check schedules (WAR/EN), request water, vote "Yes/No" on deliveries, report pipe leaks |
| **Barangay Official / Tanod** | 1 smartphone per barangay | Barangay PIN *(configured per brgy; override via env var)* | Verify priority requests (+20 pts), scan Tank QR sticker (`Full / Half / Empty`), co-sign completed drops |
| **CDRRMO Dispatcher** | 1 phone / tablet / laptop | Dispatcher PIN (`VITE_DISPATCHER_PIN`) | Assign LGU/BFP/FilChi trucks, post delay alerts, update household tallies, import 1-line SMS, export SitRep CSV |
| **TCC Utility Engineer** | 1 phone / laptop | Same Dispatcher Board (`Tickets` + `Impact` tabs) | Toggle DMA-01..DMA-09 piped-water status, resolve geotagged pipe leaks, track NRW L/day savings |

---

## 2. Production Security Setup (Before Sharing Live URL)

1. **Keep Demo Mode OFF for citizens:** Default URL `https://tubig-catbalogan.netlify.app` starts with `demoMode = false` so PIN hints, sample SMS chips, `(Placeholder)` labels, and `Reset Demo Data` are hidden.
2. **Override default PINs** in Netlify → **Site Configuration → Environment Variables** (then trigger a redeploy):
   - `VITE_DISPATCHER_PIN` — unique 4-digit PIN shared only with CDRRMO dispatchers
   - `VITE_UNIVERSAL_BRGY_PIN` — optional supervisor override PIN (or distribute per-barangay PINs)
3. **Replace placeholder hotlines** in `src/data/catbaloganData.js` (`SMS_HOTLINE_NUMBER` and `OFFICIAL_EMERGENCY_CONTACTS`) with the verified CDRRMO, BFP, and TCC numbers before printing posters.
4. **Database & Realtime setup** (when moving from offline local mode to live cloud sync):
   - Create free-tier Supabase project in **`ap-southeast-1` (Singapore)**.
   - Run `supabase/schema.sql` once in Supabase **SQL Editor** (creates `public.water_app_state`, sets `replica identity full`, and adds the table to `supabase_realtime`).
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Netlify Environment Variables and redeploy.

---

## 3. Deploying Physical Tank QR Stickers (Zero Hardware)

1. Open `https://tubig-catbalogan.netlify.app` → **Report → Tank QR**.
2. Select each barangay tank (e.g., `BRGY-MERCEDES-T1`, `BRGY-BUNUANAN-T1`, `BRGY-GUINSORNGAN-T1`, `BRGY-CASANTOLAN-T1`, `BRGY-13-T1`).
3. Tap **View / Print Tank QR** → **Print Poster**.
4. **Laminate** each poster in clear plastic (weatherproof against rain & direct sunlight) and mount it at eye level beside the communal tank faucet.
5. **Tanod 3-second workflow:** Scan QR with phone camera → tap **Full (100%)**, **Half (50%)**, or **Empty (0%)** → enter Barangay PIN → tap **Confirm Tank Status**.
   - Marking **Empty (0%)** immediately flags the barangay with **`Tank Empty (QR)` (+25 pts)** and **Official Verified (+20 pts)** in the public Fairness Queue—without fabricating dry hours or ping counts.

---

## 4. Offline & 2G / Brownout SMS Fallback Protocol

During power outages or weak mobile signal, residents and tanods can text a single structured line (always under 160 characters) to the CDRRMO SMS hotline:

| Use Case | 1-Line SMS Format | Example |
| --- | --- | --- |
| **Water Request** | `TUBIG REQ <BRGY_CODE> <PUROK> <ROADSIDE\|INTERIOR> <LOW\|DRY24H\|DRY3D>` | `TUBIG REQ SALUG P4 INTERIOR DRY3D` |
| **Tank QR Update** | `TUBIG TANK <TANK_ID> <FULL\|HALF\|EMPTY> PIN<4DIGITS>` | `TUBIG TANK BRGY-MAULONG-T1 EMPTY PIN0000` |
| **Pipe Leak Report** | `TUBIG LEAK <BRGY_CODE> <MINOR\|BURST\|BOOSTER> <LANDMARK>` | `TUBIG LEAK BRGY9 BURST Del Rosario St` |

**Dispatcher ingestion:** Copy incoming SMS → **Dispatcher → Import Incoming SMS** → **Parse & Apply SMS**. All queues, map leak pins, and tank statuses update live.

---

## 5. Daily Operating Cadence (2-Week Pilot)

- **7:00 AM (Morning Briefing):** CDRRMO dispatcher checks **Dispatcher → Queue** (top-ranked Fairness Score puroks) and **Report → Tank QR** (`Empty` tanks), assigns LGU/BFP/FilChi units.
- **Throughout the Day:**
  - If a truck is delayed or pulled for fire response, post a **Delay / Reschedule Alert** immediately so residents do not wait hours at the drop-off point.
  - Use **+1 Household Served** to track remaining 20L containers live.
  - Use **Copy FB Advisory (WAR + EN)** to cross-post clean bilingual updates to the official barangay/CDRRMO Facebook page.
- **5:00 PM (End-of-Day Report):** Open **Dispatcher → Impact** → tap **Export CSV** (`tubig-catbalogan-sitrep-YYYY-MM-DD.csv`) or **Print SitRep** for the City Administrator and TCC liaison.

---

## 6. Two-Week Pilot Success Metrics

Track these numbers directly from the **Impact** tab CSV export:
- **Zero wasted-wait incidents** (target: delay alerts posted ≥2 hours before scheduled window).
- **Verified delivery rate** (`tanodVerified` drops / total drops, target: ≥80%).
- **Resident confirmation ratio** (`Yes` vs `No` arrival votes, disputes investigated within 24h).
- **NRW Leak response time** (time from `Open` → `In Review` → `Resolved`, and total estimated **L/day saved**).
- **SMS adoption count** (requests/tank updates successfully parsed during weak-signal windows).
