import React, { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../utils/motion';
import { expDamp } from '../utils/perfProfile';

const INTERACTIVE_SELECTOR =
  'a[href], button, [role="button"], summary, label, select, input[type="submit"], input[type="button"], .cursor-pointer, .cursor-grab, .cursor-grabbing';

function isInteractiveTarget(target) {
  let el = target && target.nodeType === 1 ? target : target?.parentElement;
  while (el && el.nodeType === 1) {
    if (el.matches(INTERACTIVE_SELECTOR)) return true;
    el = el.parentElement;
  }
  return false;
}

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const haloRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    function syncEnabled() {
      setEnabled(
        pointerMq.matches && !motionMq.matches && !prefersReducedMotion()
      );
    }

    syncEnabled();

    if (pointerMq.addEventListener) {
      pointerMq.addEventListener('change', syncEnabled);
    } else if (pointerMq.addListener) {
      pointerMq.addListener(syncEnabled);
    }

    if (motionMq.addEventListener) {
      motionMq.addEventListener('change', syncEnabled);
    } else if (motionMq.addListener) {
      motionMq.addListener(syncEnabled);
    }

    return () => {
      if (pointerMq.removeEventListener) {
        pointerMq.removeEventListener('change', syncEnabled);
      } else if (pointerMq.removeListener) {
        pointerMq.removeListener(syncEnabled);
      }

      if (motionMq.removeEventListener) {
        motionMq.removeEventListener('change', syncEnabled);
      } else if (motionMq.removeListener) {
        motionMq.removeListener(syncEnabled);
      }
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    let hasCoords = false;
    let isVisible = false;
    let isWarm = false;
    let isPressed = false;
    let tx = 0;
    let ty = 0;
    let hx = 0;
    let hy = 0;

    function applyHaloPosition() {
      if (!haloRef.current) return;
      haloRef.current.style.transform = `translate3d(${(hx - 44).toFixed(2)}px, ${(hy - 44).toFixed(2)}px, 0)`;
    }

    function applyHaloOpacity() {
      if (!haloRef.current) return;
      if (!isVisible) {
        haloRef.current.style.opacity = '0';
      } else {
        haloRef.current.style.opacity = isWarm || isPressed ? '1' : '0.72';
      }
    }

    function tick(now) {
      if (document.visibilityState === 'hidden' || !isVisible) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const alpha = expDamp(10.5, dt);
      hx += (tx - hx) * alpha;
      hy += (ty - hy) * alpha;

      const dist = Math.hypot(tx - hx, ty - hy);
      if (dist <= 0.2) {
        hx = tx;
        hy = ty;
        applyHaloPosition();
        rafId = 0;
        return;
      }

      applyHaloPosition();
      rafId = requestAnimationFrame(tick);
    }

    function ensureRunning() {
      if (rafId === 0 && isVisible && document.visibilityState !== 'hidden') {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function onPointerMove(ev) {
      if (
        ev.pointerType &&
        ev.pointerType !== 'mouse' &&
        ev.pointerType !== 'pen'
      ) {
        return;
      }

      tx = ev.clientX;
      ty = ev.clientY;
      if (!hasCoords) {
        hasCoords = true;
        hx = tx;
        hy = ty;
        applyHaloPosition();
      }
      if (!isVisible) {
        isVisible = true;
        applyHaloOpacity();
      }
      ensureRunning();
    }

    function onPointerOver(ev) {
      if (
        ev.pointerType &&
        ev.pointerType !== 'mouse' &&
        ev.pointerType !== 'pen'
      ) {
        return;
      }
      const nextWarm = isInteractiveTarget(ev.target);
      if (nextWarm !== isWarm) {
        isWarm = nextWarm;
        applyHaloOpacity();
      }
    }

    function onPointerDown(ev) {
      if (
        ev.pointerType &&
        ev.pointerType !== 'mouse' &&
        ev.pointerType !== 'pen'
      ) {
        return;
      }
      isPressed = true;
      tx = ev.clientX;
      ty = ev.clientY;
      isVisible = true;
      applyHaloOpacity();
      ensureRunning();
    }

    function onPointerUp() {
      isPressed = false;
      applyHaloOpacity();
    }

    function onHide() {
      isVisible = false;
      isPressed = false;
      isWarm = false;
      applyHaloOpacity();
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        onHide();
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('blur', onHide);
    document.addEventListener('mouseleave', onHide);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerover', onPointerOver);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onHide);
      document.removeEventListener('mouseleave', onHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={haloRef}
      id="algo15-lantern-halo"
      aria-hidden="true"
      className="fixed top-0 left-0 w-[88px] h-[88px] rounded-full pointer-events-none z-[9998] will-change-[transform,opacity]"
      style={{
        opacity: 0,
        contain: 'strict',
        background:
          'radial-gradient(circle, rgba(255, 190, 85, 0.16) 0%, rgba(253, 230, 184, 0.06) 44%, transparent 72%)',
        transition: 'opacity 180ms ease',
      }}
    />
  );
}
