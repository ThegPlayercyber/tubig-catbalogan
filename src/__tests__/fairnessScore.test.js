import { describe, expect, it } from 'vitest';
import {
  calculateFairnessScore,
  getHoursDry,
  sortRequestsByFairness,
} from '../utils/fairnessScore.js';

describe('fairnessScore', () => {
  const fixedNow = Date.parse('2026-12-24T12:00:00Z');

  it('computes honest emptyTankQr boost (+25 pts) without fabricating 72h Dry or 5 Pings', () => {
    const req = {
      id: 'req-qr-test',
      barangay: 'Brgy. Salug',
      purok: 'Purok 1',
      accessType: 'roadside',
      isPiped: true,
      severity: null,
      lastDeliveredAt: null,
      verified: true,
      emptyTankQr: true,
      pingCount: 0,
    };

    const result = calculateFairnessScore(req, fixedNow);
    expect(result.breakdown.emptyTankQrScore).toBe(25);
    expect(result.breakdown.verifiedScore).toBe(20);
    expect(result.breakdown.dryScore).toBe(0);
    expect(result.breakdown.pingScore).toBe(0);
    expect(result.score).toBe(45);

    const reasonKeys = result.reasons.map((r) => r.key);
    expect(reasonKeys).toContain('fair.reasonEmptyTankQr');
    expect(reasonKeys).not.toContain('fair.reasonHoursDry');
    expect(reasonKeys).not.toContain('fair.reasonPings');
    expect(reasonKeys).not.toContain('fair.reasonPingSingle');
  });

  it('adds +25 emptyTankQr on top of an existing request while preserving real dry hours & pings', () => {
    const req = {
      id: 'req-existing',
      barangay: 'Brgy. Bunuanan',
      purok: 'Purok 2',
      accessType: 'interior',
      isPiped: false,
      severity: 'dry_24h',
      lastDeliveredAt: fixedNow - 24 * 3600 * 1000,
      verified: true,
      emptyTankQr: true,
      pingCount: 2,
    };

    const result = calculateFairnessScore(req, fixedNow);
    // dryScore: max(15, 25) = 25, nonPiped: 15, interior: 10, verified: 20, emptyTankQr: 25, ping: 4 => 99
    expect(result.breakdown.dryScore).toBe(25);
    expect(result.breakdown.nonPipedScore).toBe(15);
    expect(result.breakdown.interiorScore).toBe(10);
    expect(result.breakdown.verifiedScore).toBe(20);
    expect(result.breakdown.emptyTankQrScore).toBe(25);
    expect(result.breakdown.pingScore).toBe(4);
    expect(result.score).toBe(99);
    expect(result.reasons.map((r) => r.key)).toContain('fair.reasonEmptyTankQr');
    expect(result.reasons.map((r) => r.key)).toContain('fair.reasonHoursDry');
    expect(result.reasons.find((r) => r.id === 'pings')?.vars?.count).toBe(2);
  });

  it('caps total score at 100 and pingScore at 10', () => {
    const req = {
      severity: 'dry_3d',
      lastDeliveredAt: fixedNow - 120 * 3600 * 1000,
      isPiped: false,
      accessType: 'interior',
      verified: true,
      emptyTankQr: true,
      pingCount: 99,
    };

    const result = calculateFairnessScore(req, fixedNow);
    expect(result.breakdown.pingScore).toBe(10);
    expect(result.score).toBe(100);
  });

  it('handles missing lastDeliveredAt honestly in getHoursDry', () => {
    expect(getHoursDry({ severity: 'dry_3d' }, fixedNow)).toBe(72);
    expect(getHoursDry({ severity: 'dry_24h' }, fixedNow)).toBe(24);
    expect(getHoursDry({ severity: 'low_pressure' }, fixedNow)).toBe(8);
    expect(getHoursDry({ severity: null, emptyTankQr: true }, fixedNow)).toBe(0);
  });

  it('sorts requests descending by score, then verified, then pingCount', () => {
    const list = [
      { id: 'low', severity: 'low_pressure', isPiped: true, accessType: 'roadside', verified: false, pingCount: 1 },
      { id: 'mid-unver', severity: 'dry_24h', isPiped: false, accessType: 'roadside', verified: false, pingCount: 3 },
      { id: 'high', severity: 'dry_3d', isPiped: false, accessType: 'interior', verified: true, pingCount: 5 },
    ];
    const sorted = sortRequestsByFairness(list, fixedNow);
    expect(sorted.map((r) => r.id)).toEqual(['high', 'mid-unver', 'low']);
  });
});
