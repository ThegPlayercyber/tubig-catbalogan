import { useEffect, useRef, useState } from 'react';
import { isReducedMotionActive } from '../utils/motionPrefs.js';

/**
 * Lightweight rolling counter (cubic ease-out via requestAnimationFrame).
 * Always uses tabular-nums to prevent digit jitter.
 */
export default function AnimatedNumber({
  value,
  duration = 340,
  format = (n) => Math.round(n).toLocaleString(),
  className = '',
}) {
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState(numericTarget);
  const currentRef = useRef(numericTarget);

  useEffect(() => {
    const startVal = currentRef.current;
    if (
      startVal === numericTarget ||
      duration <= 0 ||
      typeof window === 'undefined' ||
      isReducedMotionActive()
    ) {
      currentRef.current = numericTarget;
      setDisplay(numericTarget);
      return undefined;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (numericTarget - startVal) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = numericTarget;
        setDisplay(numericTarget);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [numericTarget, duration]);

  return <span className={`tabular-nums ${className}`}>{format(display)}</span>;
}
