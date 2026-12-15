/**
 * Shared canvas & animation lifecycle helpers:
 * - Gating rAF loops on both IntersectionObserver AND document.visibilityState === 'hidden'
 * - Debounced ResizeObserver with window resize fallback
 */

export function createVisibilityGate(
  element,
  onActiveChange,
  { threshold = 0.01, rootMargin = '0px' } = {}
) {
  if (!element || typeof window === 'undefined') {
    return () => {};
  }

  let inView = false;
  let tabVisible =
    typeof document === 'undefined' || document.visibilityState !== 'hidden';
  let lastActive = null;

  function emit() {
    const active = inView && tabVisible;
    if (active !== lastActive) {
      lastActive = active;
      onActiveChange(active);
    }
  }

  function handleVisibilityChange() {
    tabVisible = document.visibilityState !== 'hidden';
    emit();
  }

  let observer = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        let intersecting = false;
        for (let i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            intersecting = true;
            break;
          }
        }
        inView = intersecting;
        emit();
      },
      { threshold, rootMargin }
    );
    observer.observe(element);
  } else {
    inView = true;
    emit();
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  return () => {
    if (observer) observer.disconnect();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };
}

export function observeResize(element, onResize, debounceMs = 80) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let timerId = 0;
  function scheduleResize() {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      timerId = 0;
      onResize();
    }, debounceMs);
  }

  let ro = null;
  if (element && typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => {
      scheduleResize();
    });
    ro.observe(element);
  } else {
    window.addEventListener('resize', scheduleResize, { passive: true });
  }

  return () => {
    if (timerId) clearTimeout(timerId);
    if (ro) {
      ro.disconnect();
    } else {
      window.removeEventListener('resize', scheduleResize);
    }
  };
}

/**
 * Fires onNear once when an element enters within rootMargin (e.g. '600px 0px')
 * of the viewport, then disconnects cleanly.
 */
export function observeProximity(element, onNear, rootMargin = '600px 0px') {
  if (!element || typeof window === 'undefined') {
    if (onNear) onNear();
    return () => {};
  }

  let triggered = false;
  function trigger() {
    if (triggered) return;
    triggered = true;
    onNear();
  }

  if (typeof IntersectionObserver === 'undefined') {
    trigger();
    return () => {};
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          io.disconnect();
          trigger();
          break;
        }
      }
    },
    { rootMargin, threshold: 0.01 }
  );
  io.observe(element);

  return () => {
    io.disconnect();
  };
}
