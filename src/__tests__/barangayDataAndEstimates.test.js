import { describe, expect, it } from 'vitest';
import {
  BARANGAY_SCHEDULES,
  STORAGE_KEY,
  createInitialDeliveryHistory,
  createInitialDmaZones,
  createInitialFleet,
  createInitialRequests,
  createInitialTanks,
  createInitialTickets,
} from '../data/catbaloganData.js';
import { getBarangaySnapshot, getDeliveryTimingEstimate } from '../utils/barangayEstimates.js';
import {
  buildSitRepCsv,
  buildSitRepCsvFilename,
  computeNrwLeakImpact,
  computeRationingSitRep,
} from '../utils/impactMetrics.js';

// Tight mainland Catbalogan City bounding box (excludes offshore Maqueda Bay drops)
const CATBALOGAN_LAT_MIN = 11.73;
const CATBALOGAN_LAT_MAX = 11.88;
const CATBALOGAN_LNG_MIN = 124.82;
const CATBALOGAN_LNG_MAX = 124.93;

function assertValidCatbaloganCoords(coords, label) {
  expect(Array.isArray(coords), `${label} coords must be array`).toBe(true);
  expect(coords.length, `${label} coords length`).toBe(2);
  const [lat, lng] = coords;
  expect(lat, `${label} lat`).toBeGreaterThanOrEqual(CATBALOGAN_LAT_MIN);
  expect(lat, `${label} lat`).toBeLessThanOrEqual(CATBALOGAN_LAT_MAX);
  expect(lng, `${label} lng`).toBeGreaterThanOrEqual(CATBALOGAN_LNG_MIN);
  expect(lng, `${label} lng`).toBeLessThanOrEqual(CATBALOGAN_LNG_MAX);
}

describe('barangayDataAndEstimates', () => {
  it('uses v5 storage key', () => {
    expect(STORAGE_KEY).toBe('tubig_catbalogan_store_v5');
  });

  it('keeps all 22 barangays, 4 trucks, 7 tanks, and leak tickets within Catbalogan land bounds', () => {
    expect(BARANGAY_SCHEDULES.length).toBe(22);
    for (const item of BARANGAY_SCHEDULES) {
      assertValidCatbaloganCoords(item.coords, item.barangay);
    }

    // Regression guard: old Brgy. Bunuanan pin [11.7512, 124.8965] was offshore
    const bunuanan = BARANGAY_SCHEDULES.find((b) => b.id === 'bunuanan-p1');
    expect(bunuanan.coords).not.toEqual([11.7512, 124.8965]);
    expect(bunuanan.coords[1]).toBeLessThan(124.892);

    const fleet = createInitialFleet();
    expect(fleet.length).toBe(4);
    for (const truck of fleet) {
      assertValidCatbaloganCoords(truck.coords, truck.unit);
    }

    const tanks = createInitialTanks();
    expect(tanks.length).toBe(7);
    for (const tank of tanks) {
      assertValidCatbaloganCoords(tank.coords, tank.id);
    }

    const leaks = createInitialTickets().filter((tk) => tk.type === 'leak');
    expect(leaks.length).toBeGreaterThan(0);
    for (const leak of leaks) {
      assertValidCatbaloganCoords(leak.coords, leak.id);
    }
  });

  it('reconciles isPiped flags strictly with DMA-01..DMA-09 coverage', () => {
    const dmaZones = createInitialDmaZones();
    expect(dmaZones.length).toBe(9);
    const coveredSet = new Set(
      dmaZones.flatMap((z) => z.coveredBarangays.map((b) => b.toLowerCase()))
    );

    for (const item of BARANGAY_SCHEDULES) {
      const expectedPiped = coveredSet.has(item.barangay.toLowerCase());
      expect(item.isPiped, `BARANGAY_SCHEDULES isPiped mismatch for ${item.barangay}`).toBe(
        expectedPiped
      );
    }

    for (const req of createInitialRequests()) {
      const expectedPiped = coveredSet.has(req.barangay.toLowerCase());
      expect(req.isPiped, `initialRequests isPiped mismatch for ${req.barangay}`).toBe(
        expectedPiped
      );
    }
  });

  it('computes accurate snapshots and delivery timing estimates', () => {
    const fleet = createInitialFleet();
    const dmaZones = createInitialDmaZones();
    const tanks = createInitialTanks();
    const mercedes = BARANGAY_SCHEDULES.find((b) => b.id === 'mercedes-p6');

    const snapshot = getBarangaySnapshot(mercedes, {
      fleet,
      dmaZones,
      tanks,
      rankedRequests: createInitialRequests(),
      deliveryHistory: createInitialDeliveryHistory(),
      tickets: createInitialTickets(),
    });
    expect(snapshot.dmaZone?.code).toBe('DMA-05');
    expect(snapshot.communalTank?.id).toBe('BRGY-MERCEDES-T1');
    expect(snapshot.openTicketsCount).toBe(1);

    const est = getDeliveryTimingEstimate(mercedes, null, 'en');
    expect(est.headline).toContain('Wed');
  });

  it('computes SitRep totals, NRW leak impact, and valid RFC-4180 CSV export', () => {
    const history = createInitialDeliveryHistory();
    const sitRep = computeRationingSitRep(history);
    expect(sitRep.totalDrops).toBe(7);
    expect(sitRep.totalLiters).toBe(35500);
    expect(sitRep.verifiedDrops).toBe(5);
    expect(sitRep.agencies.reduce((s, a) => s + a.liters, 0)).toBe(sitRep.totalLiters);

    const tickets = [
      { id: 'L1', type: 'leak', severity: 'burst_pipe', barangay: 'Brgy. 9 (Poblacion)', status: 'open' },
      { id: 'L2', type: 'leak', severity: 'illegal_booster', barangay: 'Brgy. 9 (Poblacion)', status: 'in_review' },
      { id: 'L3', type: 'leak', severity: 'minor_drip', barangay: 'Brgy. Salug', status: 'resolved' },
      { id: 'C1', type: 'complaint', barangay: 'Brgy. Mercedes', status: 'open' },
    ];
    const nrw = computeNrwLeakImpact(tickets);
    expect(nrw.openCount).toBe(1);
    expect(nrw.inReviewCount).toBe(1);
    expect(nrw.resolvedCount).toBe(1);
    expect(nrw.activeLossLPerDay).toBe(22000);
    expect(nrw.savedLPerDay).toBe(1500);

    const csv = buildSitRepCsv(history, tickets);
    expect(csv).toContain('SUMMARY_RATIONING');
    expect(csv).toContain('SUMMARY_NRW');
    expect(csv).toContain('del-001');
    // Every row should have consistent 8 columns (no ragged separator row)
    const lines = csv.split('\r\n');
    expect(lines[3]).toBe(',,,,,,,');
    // Formula-injection neutralization
    const maliciousCsv = buildSitRepCsv(
      [{ id: 'del-x', barangay: '=cmd|calc', purok: '+1', fleet: 'LGU', truckUnit: '@bad', liters: 100 }],
      []
    );
    expect(maliciousCsv).toContain("'=cmd|calc");
    expect(maliciousCsv).toContain("'+1");
    expect(maliciousCsv).toContain("'@bad");
    expect(buildSitRepCsvFilename(new Date('2026-12-24T00:00:00Z'))).toBe(
      'tubig-catbalogan-sitrep-2026-12-24.csv'
    );
  });
});
