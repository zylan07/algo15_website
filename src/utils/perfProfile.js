import { prefersReducedMotion } from './motion';

let cachedProfile = null;

/**
 * Compute adaptive device-tier performance profile once on load.
 * Scales DPR, WebGL bloom passes, and particle/dissolve density cleanly
 * across desktop, low-power laptops, and average smartphones.
 */
export function getPerfProfile() {
  if (cachedProfile) return cachedProfile;

  const hasWindow = typeof window !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';
  const isMobile = hasWindow ? window.innerWidth <= 768 : false;
  const cores = hasNav && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 8;
  const mem = hasNav && navigator.deviceMemory ? navigator.deviceMemory : 8;
  const saveData = hasNav && navigator.connection ? !!navigator.connection.saveData : false;
  const isLowPower = cores <= 4 || mem <= 4 || saveData;
  const reducedMotion = prefersReducedMotion();

  const webglDprCap = isMobile || isLowPower ? 1.25 : 1.5;
  const canvas2dDprCap = isMobile || isLowPower ? 1.5 : 2.0;

  cachedProfile = {
    isMobile,
    isLowPower,
    saveData,
    reducedMotion,
    webglDprCap,
    canvas2dDprCap,
    bypassHeroBloom: isMobile || isLowPower || reducedMotion,
    dissolveStep: isMobile || isLowPower ? 4 : 3,
    maxSparks: isMobile || isLowPower ? 24 : 48,
    piggyTexSize: isMobile || isLowPower ? 640 : 864,
    piggyMaxNotes: isMobile || isLowPower ? 14 : 24,
    piggyMaxDust: isMobile || isLowPower ? 26 : 56,
  };

  return cachedProfile;
}

export function getWebglDpr() {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, getPerfProfile().webglDprCap);
}

export function getCanvas2dDpr() {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, getPerfProfile().canvas2dDprCap);
}

export function expDamp(speed, dt) {
  return 1 - Math.exp(-speed * Math.min(0.05, Math.max(0.001, dt)));
}
