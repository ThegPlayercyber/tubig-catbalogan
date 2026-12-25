import { useEffect } from 'react';
import {
  MOTION_CHANGE_EVENT,
  isReducedMotionActive,
} from '../utils/motionPrefs.js';

/**
 * Live Specular Light Vector (Apple iOS 26 Pillar 2):
 * Updates `--lg-light-x` and `--lg-light-y` directly on the shell DOM node
 * via requestAnimationFrame — zero React re-renders.
 */
export function useLiquidSpecularity(containerRef) {
  useEffect(() => {
    const node = containerRef?.current;
    if (!node || typeof window === 'undefined') return undefined;

    let rafId = 0;
    let targetX = 28;
    let targetY = 12;
    let reducedMotion = isReducedMotionActive();

    const commit = () => {
      rafId = 0;
      node.style.setProperty('--lg-light-x', `${targetX.toFixed(1)}%`);
      node.style.setProperty('--lg-light-y', `${targetY.toFixed(1)}%`);
    };

    const schedule = (xPct, yPct) => {
      if (reducedMotion) return;
      targetX = Math.max(4, Math.min(96, xPct));
      targetY = Math.max(2, Math.min(96, yPct));
      if (!rafId) {
        rafId = window.requestAnimationFrame(commit);
      }
    };

    const onPointerMove = (e) => {
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      schedule(xPct, yPct);
    };

    const onScroll = () => {
      const y = window.scrollY || 0;
      // Subtle specular sweep along curved rims as the page scrolls
      const xPct = 28 + Math.sin(y * 0.008) * 34;
      const yPct = 10 + ((y * 0.06) % 36);
      schedule(xPct, yPct);
    };

    const onMotionChange = () => {
      reducedMotion = isReducedMotionActive();
    };

    node.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener(MOTION_CHANGE_EVENT, onMotionChange);

    return () => {
      node.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener(MOTION_CHANGE_EVENT, onMotionChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [containerRef]);
}
