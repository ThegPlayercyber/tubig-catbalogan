import { useEffect, useState } from 'react';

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
    let reducedMotion = false;

    try {
      reducedMotion = Boolean(
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
      );
    } catch {
      reducedMotion = false;
    }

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
        if (deltaAccum >= 28 && y > 56) {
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

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [resetKey]);

  return state;
}
