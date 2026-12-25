# Tubig Catbalogan Tracker — 5-Minute PSC Judge Demo Script

> **Event:** DICT Philippine Startup Challenge (PSC) — Region 8 / Eastern Visayas Student Category  
> **Live App URL:** `https://tubig-catbalogan.netlify.app`  
> **Demo Mode URL:** `https://tubig-catbalogan.netlify.app/?demo=1` *(reveals PIN hints, sample SMS chips & Reset Demo Data)*  
> **Language Toggle:** `EN` / `WAR` (Waray-Waray) · **Theme:** Light (40°C sunlight) / Dark

---

## Pre-Demo Checklist (2 Minutes Before Pitch)
1. Open `https://tubig-catbalogan.netlify.app/?demo=1` on **Phone A (Resident View)** in `Light` mode.
2. Open `https://tubig-catbalogan.netlify.app/?demo=1` on **Phone B or Laptop (Dispatcher View)** — Settings → **Dispatcher** → PIN `8888`.
3. In Phone B → **Dispatcher → Impact**, verify clean starter data (if you ran rehearsals earlier, tap **Reset Demo Data** twice to restore fresh seed state).
4. Optional: keep a printed **Tank QR Poster** (`BRGY-MERCEDES-T1`) ready on the table for judges to scan.

---

## 0:00 – 0:45 | Hook: The Real Catbalogan Pain
**Talking point:**
> "In Catbalogan City, only 24 of 57 barangays are covered by piped water from Tubig Catbalogan Corporation (TCC). During dry spells and turbidity pauses, residents in barangays like Mercedes, Bunuanan, Guinsorngan, and Casantolan rely on emergency tankers from the LGU, BFP, and FilChi volunteers—yet schedules, delays, and leak reports are scattered across Facebook comments."

**On-screen action (Phone A — Resident):**
- Show `Brgy. Mercedes (Purok 6)` Schedule hero card with the **red delay/reschedule alert** (`Rescheduled to Wednesday 1:00 PM due to pump repair`).
- Tap **WAR** in the top bar to show instant **Waray-Waray** localization, then switch back to `EN` if judges prefer English.
- Tap the barangay header → search `bunuann` (intentional typo) to show **typo-tolerant A–Z search** jumping to **Brgy. Bunuanan** with its land-verified drop-off map pin.

---

## 0:45 – 1:45 | Zero-Login Resident Request & Fairness Ledger
**Talking point:**
> "To kill accusations of favoritism and roadside hoarding, every water request goes into a public, transparent 0–100 **Fairness Ledger**. Interior *kasulok-sulukan* puroks, non-piped barangays, official PIN verifications, and verified empty communal tanks all earn clear, auditable points."

**On-screen action (Phone A):**
- Tap **Request Water** → select `Brgy. Bunuanan`, `Purok 2`, **Interior (Sulod)**, **Dry 3+ Days** → **Submit Water Request**.
- Show the **1-Line SMS Fallback** card (`TUBIG REQ ...` under 160 chars) for brownouts, 2G signal, or keypad phones.
- Open the **Fairness** tab → show live ranking (`Score / 100`) and honest reason tags.
- Tap **Verify (Brgy. Official)** on an unverified row → enter demo PIN `0000` → watch **+20 pts** apply immediately.

---

## 1:45 – 2:45 | Zero-Hardware QR Tank Check-In (Live Multi-Device Sync)
**Talking point:**
> "Before spending money on IoT hardware, a barangay tanod can scan a ₱10 laminated QR sticker on any communal tank and update Full / Half / Empty in 3 seconds—architected for a Phase 2 ESP32 ultrasonic sensor upgrade."

**On-screen action (Phone A → Report → Tank QR):**
- Select `BRGY-GUINSORNGAN-T1` (currently `Half`) → tap **View / Print Tank QR** briefly to show the weatherproof poster (high-contrast pure white even in Dark Mode).
- Close poster → tap **Empty (0%)** → enter PIN `0000` → tap **Confirm Tank Status**.
- Point to the honest fairness toast: adds **`Tank Empty (QR)` (+25 pts)** + **Official Verified (+20 pts)** *without* fabricating fake `72h Dry` or `5 Pings`.
- On **Phone B (Live Sync)**, show the tank status and Fairness Queue update automatically (via Supabase Realtime when configured, or same-device BroadcastChannel in offline mode).

---

## 2:45 – 3:45 | Multi-Agency Map, Leak Ticketing & 1-Line SMS Gateway
**Talking point:**
> "Our civic wedge brings LGU/CDRRMO and barangays on for free. Our B2B utility wedge gives water districts like TCC real-time visibility into DMA schedules and geotagged Non-Revenue Water (NRW) pipe leaks."

**On-screen action:**
- Open the **Map** tab (mention it is **lazy-loaded** to save mobile data) → toggle **Stops & Trucks**, **Barangay Tanks**, and **Pipe Leaks** filter chips.
- Tap a leak diamond pin (`CAT-1042`) or tank circle pin to show accessible popups and Dark Mode contrast.
- On **Phone B → Dispatcher → Import Incoming SMS**, tap **`Sample: TUBIG REQ`** → **Parse & Apply SMS** to demonstrate keypad-phone ingestion straight into the Fairness Queue.

---

## 3:45 – 4:30 | Dispatcher Console & B2B Impact Suite
**On-screen action (Phone B — Dispatcher):**
- Open **Fleet** → expand `BFP Fire Truck 01` → tap **+1 Household Served** (live tank % & container countdown drop) → tap **Copy FB Advisory (WAR + EN)** to show instant bilingual Messenger/Facebook copy.
- Open **Impact** (4th sub-tab):
  - **CDRRMO Rationing Situation Report:** live total liters delivered, containers (20L), verified drops, resident Yes/No confirmations, LGU/BFP/FilChi agency breakdown, top barangays.
  - Tap **Export CSV** (`tubig-catbalogan-sitrep-YYYY-MM-DD.csv`) and **Print SitRep** (print-ready report).
  - **TCC Non-Revenue Water (NRW) Leak Impact:** Open / In-Review / Resolved leak counts, estimated **L/day water loss** vs. **L/day saved**, and top leak-hotspot barangays.

---

## 4:30 – 5:00 | Close: Offline-First & Scalability
**Talking point:**
> "It runs at ₱0 infrastructure cost on free-tier hosting and Supabase Realtime, installs as an offline-first PWA, falls back to 1-line SMS during brownouts, and keeps all Catbalogan barangay data in one modular config file (`src/data/catbaloganData.js`) so any Philippine LGU or water district can deploy it in days."

---

## Q&A Backup Talking Points
- **Demo Mode Guardrail:** By default (`demoMode = false`), no bypass PIN hints, placeholder suffixes, sample SMS chips, or Reset buttons are shown to real residents. Judges can append `?demo=1` or toggle Settings → **Demo Mode**.
- **Anti-Spam:** 6-hour per-device cooldown per barangay+purok + Barangay Official PIN verification + Tanod Co-Sign + resident "Did it arrive? Yes/No" dispute flagging (≥3 "No" votes highlights as **Disputed**).
- **Privacy & Security (Production Roadmap):** Current pilot uses client-side PINs and public RLS policies for fast field demos; citywide rollout upgrades to Supabase Auth (RBAC) with server-verified PINs, SMS webhook gateway (Semaphore/Twilio), and optional ESP32 ultrasonic tank telemetry.
- **Coordinate Integrity:** All 22 barangays, 4 trucks, 7 tanks, and leak pins are grounded in verified Catbalogan City mainland coordinates (PhilAtlas / Mapcarta) and covered by automated Vitest boundary assertions.
