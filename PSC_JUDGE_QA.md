# Tubig Catbalogan — Hard Judge Q&A Prep Sheet
*(Crisp, 20–30 second answers for DICT PSC Region 8 & National Finals)*

---

### 1. "Why not just use Facebook Pages / Messenger group chats?"
> "Facebook is exactly what failed Brgy. Mercedes, Purok 6—residents waited 4 hours because the reschedule was buried in a post, and residents in Bunuanan accused officials of favoritism because there is no structured ledger. Facebook also requires heavy mobile data during outages and cannot sort queues fairly by hours dry or convert leak comments into Non-Revenue Water `L/day` reports for utilities."

### 2. "How do you stop spam or residents gaming the Fairness Queue?"
> "Three layers: (1) Each device is rate-limited to **1 ping per barangay+purok every 6 hours** stored locally. (2) Resident ping volume is **capped at 10 points out of 100**—so 100 fake pings still can't beat a verified 3-day-dry interior purok. (3) Only a **Barangay Official PIN** (`+20 pts`) verifies urgency, and the Fairness Queue publishes exact reason tags publicly."

### 3. "What happens during a typhoon, brownout, or zero mobile data?"
> "Two safeguards: First, our PWA caches the entire app shell and last synced schedule locally (`Service Worker + NetworkFirst`), so it opens instantly offline showing cached times. Second, every request, tank check-in, and leak report generates a standardized **`<160`-character 1-line SMS** (`TUBIG REQ SALUG P4 INTERIOR DRY3D`) that works on basic keypad phones and feeds straight into our live **`sms-intake` Supabase Edge Function** via any GSM/SMS forwarder—or manually via `Import Incoming SMS` in the Dispatcher board."

### 4. "Why is your app free for residents & LGUs? How do you actually make money?"
> "It's a **hybrid Civic + B2B Utility SaaS** model. The public resident app and CDRRMO dispatch board are free so we get rapid barangay adoption and data density. **Water Districts and Joint Venture operators (like TCC)** pay a monthly SaaS fee (`₱15,000–₱45,000/month`) for the **DMA rotational schedule portal**, **geotagged broken-pipe leak ticketing**, and **NRW (`L/day`) loss & savings analytics**—fixing even one burst pipe (`18,000 L/day`) pays for the subscription quickly."

### 5. "How do you verify a water truck actually arrived and didn't just mark 'Completed'?"
> "Dual accountability: When completing a drop, the dispatcher can attach a **proof photo** and enter a **Barangay Tanod/Official PIN** (`Tanod Co-Signed ✓`). Immediately afterward, residents see **1-tap `Yes / No — Arrived?`** confirmation right on the barangay card and public Delivery History. Three or more `No` votes automatically flag the drop for audit."

### 6. "How do you protect resident privacy under the Data Privacy Act (RA 10173)?"
> "By design, **we collect zero personal data from residents**: no login, no name, no email, no exact home address—only barangay/purok-level water need and optional contact number on complaint tickets. Device rate-limit timestamps and arrival votes (`devicePings`, `deliveryVotes`) stay strictly local on the resident's phone and are **stripped before cloud sync**."

### 7. "Is your authentication production-secure right now?"
> "For the pilot demo, we already enforce server-side PIN verification through our **`verify_official_pin` Postgres RPC** and **`sms-intake` Edge Function** (invalid PINs return HTTP `403`, and Supabase Security Advisor reports **0 lints**). Before citywide production rollout, we will move from shared demo PINs to **Supabase Auth (role-based JWT + MFA)** with hashed per-barangay credentials and normalized per-table RLS policies."

### 8. "What if 50 residents and 3 dispatchers update the app at the exact same time?"
> "Our live pilot currently syncs a lean **23.8 KB** Supabase Realtime document with timestamp + `clientId` echo guards and local device-field stripping. For full citywide production scale, our Phase-2 roadmap migrates each entity (`tanks`, `requests`, `tickets`, `deliveries`) into normalized Postgres rows with atomic inserts/updates so concurrent writes never collide."

### 9. "Why do you need QR stickers instead of real IoT water-level sensors?"
> "Hardware kills civic startups in Year 1—sensors break, get stolen, need solar panels, and cost `₱5,000–₱10,000` per tank before anyone even adopts the workflow. Our **Zero-Hardware QR Tank Check-In** costs `₱20` per laminated sticker, works today with any tanod's phone, and validates exact tank demand first. Every tank ID (`BRGY-MERCEDES-T1`) is already architected as a clean API endpoint for **Phase-2 ESP32 ultrasonic sensors** on the highest-need tanks."

### 10. "Why should LGU tankers, BFP fire trucks, and FilChi volunteers all use one system?"
> "Today they already serve the same Catbalogan barangays—they just lack a shared board. Our Dispatcher view has **1-tap multi-agency tagging (`LGU Tanker / BFP Fire Truck / FilChi Volunteer`)** and **1-click CDRRMO SitRep (`Export CSV` / `Print`)** plus a **bilingual Waray-Waray + English Facebook Advisory generator**, so using our app actually *saves* dispatchers 30 minutes of manual posting per shift instead of adding work."

### 11. "How do you prevent 'roadside households' from draining the truck before interior (*sulod*) households?"
> "We built this directly from real Guinsorngan & Casantolan resident complaints: (1) The **Fairness Queue** awards **`+10 pts`** to `Interior (Sulod)` requests so they don't get skipped. (2) Dispatchers set a **visible household container cap** (`5` or `10` containers/HH) right on the live resident card and track remaining containers live (`~294 containers left`)."

### 12. "How can a Senior High School founder compete against college engineering teams?"
> "I live in Catbalogan City and built this directly from **verified local pain points**—not a generic template. Every screen works live on HTTPS today, in **Waray-Waray**, with **32/32 passing automated tests**, a live **Supabase Realtime backend**, a deployed **`sms-intake` Edge Function**, and real field deployment materials ready for our barangays."

### 13. "How much does it cost to run this app?"
> "Our entire pilot stack runs on **\$0/month free tiers** (Netlify HTTPS hosting, Supabase Postgres + Realtime + Edge Functions, OpenStreetMap/Leaflet, keyless Google Maps embed). Even scaling to **10,000+ monthly active users** stays under **\$25–\$50/month** plus minimal prepaid SMS load (`~₱100–₱300/mo`) for a GSM forwarder SIM."

### 14. "Can this expand beyond Catbalogan City?"
> "Yes—city and barangay data are cleanly decoupled in `src/data/catbaloganData.js` and `src/data/appConfig.js`. Swapping Catbalogan's 22 barangays, GPS coordinates, and DMA zones deploys the exact same platform to **Calbayog, Tacloban, Borongan, Ormoc, or any of the 500+ Philippine water districts** in under a day."

### 15. "What is your single most important next step after today's pitch?"
> "Execute a **14-day pilot across 3 Catbalogan barangays** (`Brgy. Mercedes`, `Brgy. Bunuanan`, and `Brgy. Guinsorngan`) with laminated QR tank stickers, measure average resident wait time reduction and ticket resolution speed, and use that real evidence to close our first municipal/utility pilot agreement."
