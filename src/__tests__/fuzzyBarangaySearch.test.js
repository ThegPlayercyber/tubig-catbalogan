import { describe, expect, it } from 'vitest';
import { BARANGAY_SCHEDULES } from '../data/catbaloganData.js';
import {
  searchAndRankBarangays,
  sortBarangaysAlphabetically,
} from '../utils/fuzzyBarangaySearch.js';

describe('fuzzyBarangaySearch', () => {
  it('returns natural A-Z sorted barangays when query is empty', () => {
    const res = searchAndRankBarangays(BARANGAY_SCHEDULES, '');
    expect(res.isQuery).toBe(false);
    expect(res.isNearestFallback).toBe(false);
    expect(res.results.length).toBe(BARANGAY_SCHEDULES.length);
    const alpha = sortBarangaysAlphabetically(BARANGAY_SCHEDULES);
    expect(res.results.map((r) => r.id)).toEqual(alpha.map((r) => r.id));
    // Natural numeric sort puts Brgy. 1 before Brgy. 13
    const idx1 = res.results.findIndex((r) => r.id === 'brgy-1-p2');
    const idx13 = res.results.findIndex((r) => r.id === 'brgy-13-p6');
    expect(idx1).toBeGreaterThanOrEqual(0);
    expect(idx13).toBeGreaterThan(idx1);
  });

  it('finds exact matches, shorthand purok tokens, and minor typos', () => {
    const mercedes = searchAndRankBarangays(BARANGAY_SCHEDULES, 'mercedes p6');
    expect(mercedes.isQuery).toBe(true);
    expect(mercedes.results[0]?.id).toBe('mercedes-p6');

    const bunuananTypo = searchAndRankBarangays(BARANGAY_SCHEDULES, 'bunuann');
    expect(bunuananTypo.results.some((r) => r.id === 'bunuanan-p1')).toBe(true);

    const guinsornganTypo = searchAndRankBarangays(BARANGAY_SCHEDULES, 'guinsorongan');
    expect(guinsornganTypo.results.some((r) => r.id === 'guinsorngan-p3')).toBe(true);
  });

  it('falls back cleanly for nonsense queries', () => {
    const res = searchAndRankBarangays(BARANGAY_SCHEDULES, 'zzzzqqqqxxxx');
    expect(res.isQuery).toBe(true);
    expect(res.isNearestFallback).toBe(true);
    expect(res.results).toEqual([]);
  });
});
