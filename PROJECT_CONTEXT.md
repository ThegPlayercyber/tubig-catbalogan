# PROJECT CONTEXT & MISSION

## 1. Purpose & Target Competition
- **Goal:** Build a real, working, mobile-first civic + utility web app for the **DICT Philippine Startup Challenge (PSC)** (Region 8 / Eastern Visayas Student Category → National Finals).
- **Founder Context:** Senior High School builder in **Catbalogan City, Samar** competing against college CS/engineering teams. Our winning edge is **real local utility, zero fluff, and field-test readiness** with Catbalogan barangays, CDRRMO, and residents.
- **PSC Judging Priorities:** Judges score heavily on **Viability (25%)**, **Innovation & Market Potential (25%)**, social relevance, and real-world validation. Every screen must look credible to a Barangay Captain, LGU dispatcher, and national startup judge.

## 2. Verified Ground Truth (Catbalogan City, Samar)
- **Piped Water Gap:** Tubig Catbalogan Corporation (TCC) serves only **24 of Catbalogan's 57 barangays** (22 are upland/island). During dry spells, power outages, or heavy-rain turbidity at the Antiao/Caramayon sources, system capacity drops sharply (down to 30%–40% in July 2026).
- **Current Rationing Reality:** Free emergency water rationing is run by a multi-agency fleet (**Catbalogan LGU water tankers, BFP fire trucks, and FilChi volunteer trucks**) filling barangay communal tanks and household containers.
- **Verified Resident Pains (from real Catbalogan CDRRMO Facebook comments):**
  1. **Wasted hours & late cancellations (Brgy. Mercedes, Purok 6):** Residents lined up containers Friday night and waited 1:00 PM–5:00 PM Saturday only to be told at 5:00 PM that delivery was moved to Wednesday.
  2. **Zero transparency → political distrust (Brgy. Bunuanan):** Residents see other barangays receiving water while they get none, fueling accusations of favoritism.
  3. **Roadside vs. Interior (*kasulok-sulukan*) inequity (Guinsorngan & Casantolan):** Tankers stop on the main road; roadside households drain the truck before interior households get water. Residents asked for a household container cap (e.g., 5 containers).
  4. **Schedule confusion & booking demand (Brgy. 13 & others):** Residents flood Facebook comments asking what day their barangay is scheduled and whether they can schedule a delivery.
  5. **Fragmented channels:** LGU truck routes, TCC rotational piped-water schedules (DMA), and broken-pipe leak reports are scattered across social media posts.

## 3. Product Strategy & Business Model (Hybrid Civic + Utility)
- **Civic Wedge (Free Pilot for LGU/CDRRMO & Barangays):** Live water-truck tracking, instant delay/reschedule alerts, public **Transparency & Fairness Ledger**, and resident purok requests.
- **Utility B2B SaaS Wedge (Water Districts / JV Operators like TCC):** Unified tab for DMA rotational piped-water schedules + resident **geotagged broken-pipe leak & complaint tickets** (helps utilities cut Non-Revenue Water loss).
- **Geography:** Strictly **Catbalogan City** for v1 to minimize bugs, but keep barangay/city data in a clean, modular data file (`src/data/`) so scaling to other Philippine cities later is a clean config swap.

## 4. Locked-In Innovation Pillars (v1–v4)
- **Zero-Hardware QR Barangay Tank Check-In:** Barangay officials/tanods scan a QR on a communal tank to log `Full / Half / Empty` in 3 seconds (architected for a Phase 2 ESP32 ultrasonic sensor upgrade).
- **Offline-First PWA + 1-Line SMS Fallback:** Works during brownouts and weak/2G mobile data by caching schedules offline and generating a structured 1-line SMS report format.
- **Hybrid Anti-Spam Verification:** Zero-login 1-tap resident pings/complaints (device rate-limited) + a simple **Barangay Official PIN** to verify and boost priority.
- **Resident Complaints & Leak Ticketing:** Structured submission and status tracking (`Open / Verified / Resolved`) so complaints don't get buried in Facebook comments.

## 5. Locked-In Tech Stack & Design Guardrails
- **Stack ($0 Free Tier):** React + Vite + Tailwind CSS + Lucide icons + lazy-loaded Leaflet (OpenStreetMap). Start with clean browser state/`localStorage` and realistic Catbalogan seed data, keeping the data layer clean for a later Supabase hookup.
- **User Roles (v1):** **Resident (Zero-Login)** and **LGU/CDRRMO Dispatcher** only (dispatcher updates truck status; no separate driver login yet).
- **Visual Style:** Clean, high-contrast civic utility inspired by Apple iOS minimalism—crisp white background (`#FFFFFF`), soft slate cards (`#F8FAFC`), dark slate text (`#0F172A`), bold Green/Amber/Red status pills readable in bright 40°C sunlight on budget Android phones. No neon gradients, no generic dashboard clutter.
- **Layout & Language:** Mobile-first portrait layout, **Cards-first** default view (fast on slow data) with an optional Map tab, and an instant **Waray-Waray / English (`WAR` / `EN`)** language toggle.

## 6. Strict Build Workflow Rule
- **NEVER one-shot the entire app.** We will build incrementally across 4 small, testable phases (Phase 1: Resident UI & Waray/EN → Phase 2: Dispatcher, Fairness Ledger & PIN Verify → Phase 3: QR Tank Check-In, Complaints/Leaks & TCC DMA Tab → Phase 4: Offline PWA & SMS Fallback).
- Build ONLY what each phase prompt asks for, keep files modular (`src/components/`, `src/data/`), and avoid inventing unrequested features.
