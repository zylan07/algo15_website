let bypassUntil = 0;

export function setProgrammaticScrollBypass(durationMs = 1800) {
  if (typeof performance === 'undefined') return;
  const target = performance.now() + durationMs;
  if (target > bypassUntil) {
    bypassUntil = target;
  }
}

export function clearProgrammaticScrollBypass() {
  bypassUntil = 0;
}

export function isProgrammaticScrollBypassed() {
  if (typeof performance === 'undefined') return false;
  return performance.now() < bypassUntil;
}
