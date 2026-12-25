import { useEffect, useRef, useState } from 'react';
import { playLiquidTap } from '../utils/liquidSound.js';
import { isReducedMotionActive } from '../utils/motionPrefs.js';

/**
 * Elastic touch pull-to-refresh hook for mobile lists/views at scrollY === 0.
 */
export function usePullToRefresh({ enabled = true, onRefresh } = {}) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);
  const startYRef = useRef(null);
  const pullingRef = useRef(false);
  const distRef = useRef(0);
  const refreshTimerRef = useRef(0);
  const badgeTimerRef = useRef(0);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setPullDistance(0);
      setIsRefreshing(false);
      setJustRefreshed(false);
      pullingRef.current = false;
      return undefined;
    }

    const onTouchStart = (e) => {
      if (isReducedMotionActive() || (window.scrollY || 0) > 2) {
        startYRef.current = null;
        return;
      }
      startYRef.current = e.touches[0]?.clientY ?? null;
      pullingRef.current = false;
    };

    const onTouchMove = (e) => {
      if (startYRef.current === null || isReducedMotionActive()) return;
      if ((window.scrollY || 0) > 2) {
        startYRef.current = null;
        pullingRef.current = false;
        distRef.current = 0;
        setPullDistance(0);
        return;
      }
      const currentY = e.touches[0]?.clientY ?? startYRef.current;
      const rawDelta = currentY - startYRef.current;
      if (rawDelta > 8) {
        pullingRef.current = true;
        const damped = Math.min(72, Math.pow(rawDelta, 0.78));
        distRef.current = damped;
        setPullDistance(damped);
        if (e.cancelable) e.preventDefault();
      } else if (pullingRef.current && rawDelta <= 0) {
        pullingRef.current = false;
        distRef.current = 0;
        setPullDistance(0);
      }
    };

    const onTouchEnd = () => {
      const finalDist = distRef.current;
      startYRef.current = null;
      pullingRef.current = false;
      distRef.current = 0;
      setPullDistance(0);

      if (finalDist >= 52) {
        setIsRefreshing(true);
        playLiquidTap('confirm');
        try {
          onRefreshRef.current?.();
        } catch {
          // Ignore callback errors.
        }
        window.clearTimeout(refreshTimerRef.current);
        window.clearTimeout(badgeTimerRef.current);
        refreshTimerRef.current = window.setTimeout(() => {
          setIsRefreshing(false);
          setJustRefreshed(true);
          badgeTimerRef.current = window.setTimeout(() => {
            setJustRefreshed(false);
          }, 1800);
        }, 480);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.clearTimeout(refreshTimerRef.current);
      window.clearTimeout(badgeTimerRef.current);
    };
  }, [enabled]);

  return {
    pullDistance,
    isPulling: pullDistance > 0,
    isRefreshing,
    justRefreshed,
  };
}
