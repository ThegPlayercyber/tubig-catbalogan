// Explicit in-app motion preference (defaults to Smooth Motion ON so demos
// stay animated even on Windows laptops where OS Animation Effects is off).

export const REDUCE_MOTION_STORAGE_KEY = 'tubig_catbalogan_reduce_motion';
export const MOTION_CHANGE_EVENT = 'tubig-motion-change';

export function getReduceMotion() {
  try {
    return window.localStorage.getItem(REDUCE_MOTION_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function applyReduceMotionClass(enabled) {
  try {
    if (typeof document !== 'undefined' && document.documentElement?.classList) {
      document.documentElement.classList.toggle('reduce-motion', Boolean(enabled));
    }
  } catch {
    // Ignore DOM errors.
  }
}

export function setReduceMotion(enabled) {
  const next = Boolean(enabled);
  try {
    window.localStorage.setItem(REDUCE_MOTION_STORAGE_KEY, next ? '1' : '0');
  } catch {
    // Ignore storage errors.
  }
  applyReduceMotionClass(next);
  try {
    window.dispatchEvent(new Event(MOTION_CHANGE_EVENT));
  } catch {
    // Ignore dispatch errors.
  }
}

export function isReducedMotionActive() {
  try {
    if (typeof document !== 'undefined' && document.documentElement?.classList) {
      return document.documentElement.classList.contains('reduce-motion');
    }
  } catch {
    // Ignore DOM errors.
  }
  return false;
}
