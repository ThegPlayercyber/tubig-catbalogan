import { useEffect, useState } from 'react';
import {
  MOTION_CHANGE_EVENT,
  isReducedMotionActive,
} from '../utils/motionPrefs.js';

/**
 * Scroll-driven chrome state (Apple iOS 26 Pillar 3 & Pillar 5):
 * - `isScrolled`: true once scrolled past 12px (adaptive top luminance scrim)
 * - `isMinimized`: true when scrolling down past threshold (collapses accessory bar)
 */
export function useScrollChrome(resetKey) {
  const [state, setState] = useState({ isScrolled: false, isMinimized: false });

  useEffect(() => {
    setState({ isScrolled: false, isMinimized: false });
  }, [resetKey]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    let lastY = window.scrollY || 0;
    let deltaAccum = 0;
    let rafId = 0;
    let reducedMotion = isReducedMotionActive();

    const update = () => {
      rafId = 0;
      const y = Math.max(0, window.scrollY || 0);
      const delta = y - lastY;
      lastY = y;

      const isScrolled = y > 12;

      if (reducedMotion || y <= 32) {
        deltaAccum = 0;
        setState((prev) =>
          prev.isScrolled === isScrolled && prev.isMinimized === false
            ? prev
            : { isScrolled, isMinimized: false }
        );
        return;
      }

      // Reset accumulator whenever scroll direction flips
      if ((delta > 0 && deltaAccum < 0) || (delta < 0 && deltaAccum > 0)) {
        deltaAccum = 0;
      }
      deltaAccum += delta;

      setState((prev) => {
        let nextMinimized = prev.isMinimized;
        if (deltaAccum >= 24 && y > 48) {
          nextMinimized = true;
          deltaAccum = 0;
        } else if (deltaAccum <= -14) {
          nextMinimized = false;
          deltaAccum = 0;
        }
        if (prev.isScrolled === isScrolled && prev.isMinimized === nextMinimized) {
          return prev;
        }
        return { isScrolled, isMinimized: nextMinimized };
      });
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const onMotionChange = () => {
      reducedMotion = isReducedMotionActive();
      if (reducedMotion) {
        setState((prev) =>
          prev.isMinimized ? { ...prev, isMinimized: false } : prev
        );
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener(MOTION_CHANGE_EVENT, onMotionChange);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener(MOTION_CHANGE_EVENT, onMotionChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [resetKey]);

  return state;
}
