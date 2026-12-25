// Zero-asset synthesized Web Audio API Apple-style glass droplet tap + gentle haptic feedback.
// Default OFF so the civic app stays silent in public spaces unless enabled in Settings.
import { isReducedMotionActive } from './motionPrefs.js';

export const SOUND_STORAGE_KEY = 'tubig_catbalogan_sound';

let sharedAudioCtx = null;
let memorySoundEnabled = false;

export function getSoundEnabled() {
  try {
    const val = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (val === '1') return true;
    if (val === '0') return false;
    return memorySoundEnabled;
  } catch {
    return memorySoundEnabled;
  }
}

export function setSoundEnabled(enabled) {
  memorySoundEnabled = Boolean(enabled);
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, memorySoundEnabled ? '1' : '0');
  } catch {
    // Retain in-memory preference when storage is unavailable.
  }
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playLiquidTap(kind = 'tap', forceSound = false) {
  if (typeof window === 'undefined') return;
  if (isReducedMotionActive()) return;

  // Gentle mobile micro-haptic pulse (silent, hardware-gated)
  try {
    if (kind === 'error') {
      window.navigator?.vibrate?.([12, 35, 12]);
    } else if (kind === 'confirm') {
      window.navigator?.vibrate?.(10);
    } else {
      window.navigator?.vibrate?.(5);
    }
  } catch {
    // Ignore unsupported vibrate errors.
  }

  if (!forceSound && !getSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'error') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.075);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    if (kind === 'confirm') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
      return;
    }

    const startHz = kind === 'tab' ? 680 : kind === 'toggle' ? 490 : 540;
    const endHz = kind === 'tab' ? 920 : kind === 'toggle' ? 840 : 760;
    osc.type = kind === 'tab' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.044);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
    // Ignore audio synthesis errors on locked/restricted devices.
  }
}
