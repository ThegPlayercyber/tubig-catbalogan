import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  SOUND_STORAGE_KEY,
  getSoundEnabled,
  playLiquidTap,
  setSoundEnabled,
} from '../utils/liquidSound.js';
import {
  REDUCE_MOTION_STORAGE_KEY,
  getReduceMotion,
  isReducedMotionActive,
  setReduceMotion,
} from '../utils/motionPrefs.js';

describe('liquidSound & motionPrefs', () => {
  beforeEach(() => {
    const store = new Map();
    const classes = new Set();
    vi.stubGlobal('document', {
      documentElement: {
        classList: {
          toggle: (cls, force) => {
            if (force) classes.add(cls);
            else classes.delete(cls);
          },
          contains: (cls) => classes.has(cls),
        },
      },
    });
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
      },
      navigator: { vibrate: vi.fn() },
      dispatchEvent: vi.fn(),
    });
  });

  it('defaults sound to OFF and persists ON/OFF cleanly', () => {
    expect(getSoundEnabled()).toBe(false);
    expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBeNull();
    setSoundEnabled(true);
    expect(getSoundEnabled()).toBe(true);
    setSoundEnabled(false);
    expect(getSoundEnabled()).toBe(false);
  });

  it('defaults reduceMotion to OFF and toggles html.reduce-motion class', () => {
    expect(getReduceMotion()).toBe(false);
    expect(isReducedMotionActive()).toBe(false);

    setReduceMotion(true);
    expect(window.localStorage.getItem(REDUCE_MOTION_STORAGE_KEY)).toBe('1');
    expect(isReducedMotionActive()).toBe(true);
    expect(window.dispatchEvent).toHaveBeenCalled();

    setReduceMotion(false);
    expect(isReducedMotionActive()).toBe(false);
  });

  it('runs playLiquidTap safely across tap/tab/toggle/confirm/error variants', () => {
    expect(() => playLiquidTap('tap')).not.toThrow();
    expect(() => playLiquidTap('tab', true)).not.toThrow();
    expect(() => playLiquidTap('toggle', true)).not.toThrow();
    expect(() => playLiquidTap('confirm', true)).not.toThrow();
    expect(() => playLiquidTap('error', true)).not.toThrow();
    expect(window.navigator.vibrate).toHaveBeenCalledWith([12, 35, 12]);
  });

  it('skips haptics and sound when in-app Reduce Motion is ON', () => {
    const vibrate = vi.fn();
    window.navigator.vibrate = vibrate;
    setReduceMotion(true);
    playLiquidTap('confirm', true);
    expect(vibrate).not.toHaveBeenCalled();
  });
});
