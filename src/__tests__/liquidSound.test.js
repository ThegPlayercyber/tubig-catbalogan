import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  SOUND_STORAGE_KEY,
  getSoundEnabled,
  playLiquidTap,
  setSoundEnabled,
} from '../utils/liquidSound.js';

describe('liquidSound', () => {
  beforeEach(() => {
    const store = new Map();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
      },
      matchMedia: () => ({ matches: false }),
      navigator: { vibrate: vi.fn() },
    });
  });

  it('defaults to OFF when no preference is stored', () => {
    expect(getSoundEnabled()).toBe(false);
    expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBeNull();
  });

  it('persists ON and OFF cleanly in localStorage', () => {
    setSoundEnabled(true);
    expect(getSoundEnabled()).toBe(true);
    expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBe('1');

    setSoundEnabled(false);
    expect(getSoundEnabled()).toBe(false);
    expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBe('0');
  });

  it('runs playLiquidTap safely without throwing when AudioContext is unavailable', () => {
    expect(() => playLiquidTap('tap')).not.toThrow();
    expect(() => playLiquidTap('tab', true)).not.toThrow();
    expect(() => playLiquidTap('toggle', true)).not.toThrow();
    expect(() => playLiquidTap('confirm', true)).not.toThrow();
    expect(window.navigator.vibrate).toHaveBeenCalled();
  });

  it('respects prefers-reduced-motion by skipping haptics and audio', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('window', {
      localStorage: { getItem: () => '1', setItem: vi.fn() },
      matchMedia: () => ({ matches: true }),
      navigator: { vibrate },
    });
    playLiquidTap('confirm', true);
    expect(vibrate).not.toHaveBeenCalled();
  });
});
