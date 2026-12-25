import { describe, expect, it } from 'vitest';
import { stripDeviceLocalFields } from '../services/storageAdapter.js';

describe('storageAdapter device-local isolation', () => {
  it('strips devicePings and deliveryVotes before cloud sync', () => {
    const sample = {
      schedules: [{ id: 'bunuanan-p1' }],
      tanks: [{ id: 'BRGY-BUNUANAN-T1', level: 'half' }],
      devicePings: { 'brgy. mercedes::purok 6': 1700000000000 },
      deliveryVotes: { 'del-1': 'yes' },
    };
    const shared = stripDeviceLocalFields(sample);
    expect(shared.schedules).toEqual(sample.schedules);
    expect(shared.tanks).toEqual(sample.tanks);
    expect('devicePings' in shared).toBe(false);
    expect('deliveryVotes' in shared).toBe(false);
    // Does not mutate source object
    expect(sample.devicePings).toBeDefined();
    expect(sample.deliveryVotes).toBeDefined();
  });
});
