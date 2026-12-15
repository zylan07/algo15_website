import React, { useEffect, useRef, useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';

const BARCODE_BARS = [
  { x: 0, w: 3, hi: true },
  { x: 5, w: 1.5, hi: false },
  { x: 9, w: 4, hi: false },
  { x: 15, w: 2, hi: true },
  { x: 20, w: 1.5, hi: false },
  { x: 24, w: 3.5, hi: false },
  { x: 30, w: 1.5, hi: true },
  { x: 34, w: 4.5, hi: false },
  { x: 41, w: 2, hi: false },
  { x: 46, w: 2.5, hi: true },
  { x: 51, w: 1.5, hi: false },
  { x: 55, w: 4, hi: false },
  { x: 61, w: 2, hi: true },
  { x: 66, w: 3, hi: false },
  { x: 71, w: 1.5, hi: false },
  { x: 75, w: 3.5, hi: true },
  { x: 81, w: 2, hi: false },
  { x: 86, w: 1.5, hi: false },
  { x: 90, w: 4.5, hi: false },
  { x: 97, w: 2, hi: true },
  { x: 102, w: 3, hi: false },
  { x: 108, w: 1.5, hi: false },
  { x: 112, w: 4, hi: true },
  { x: 118, w: 2, hi: false },
  { x: 123, w: 2.5, hi: false },
  { x: 128, w: 1.5, hi: true },
  { x: 132, w: 3.5, hi: false },
  { x: 138, w: 2, hi: false },
];

function PlaneGlyph({ className = '' }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M21 12L14 14L9 20L7 20L9.5 14L4 14L2 16.5L1 16.5L2.2 12L1 7.5L2 7.5L4 10L9.5 10L7 4L9 4L14 10L21 12Z"
        fill="currentColor"
      />
    </svg>
  );
}

function BarcodeStrip({ widthClass = 'w-32 sm:w-40', heightClass = 'h-7' }) {
  return (
    <svg
      viewBox="0 0 142 28"
      preserveAspectRatio="none"
      className={`${widthClass} ${heightClass} shrink-0`}
      aria-hidden="true"
    >
      {BARCODE_BARS.map((bar, idx) => (
        <rect
          key={idx}
          x={bar.x}
          y="2"
          width={bar.w}
          height={bar.hi ? '24' : '20'}
          rx="0.5"
          fill={
            bar.hi
              ? 'rgba(255, 190, 85, 0.72)'
              : 'rgba(147, 197, 253, 0.42)'
          }
        />
      ))}
    </svg>
  );
}

export default function TicketSection() {
  const reducedMotion = prefersReducedMotion();
  const [torn, setTorn] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const stubWrapRef = useRef(null);
  const stubLayerRef = useRef(null);
  const seamGlowRef = useRef(null);
  const validatedPanelRef = useRef(null);
  const serrationLeftRef = useRef(null);
  const serrationRightRef = useRef(null);

  const animRef = useRef({
    p: 0,
    fromP: 0,
    targetP: 0,
    animStart: 0,
    durationMs: 320,
    dragging: false,
    movedDist: 0,
    startX: 0,
    startY: 0,
    rafId: 0,
    isMobile: false,
    tornState: false,
  });

  function applyTearVisuals(pVal, isMobileLayout) {
    const p = Math.max(0, Math.min(1, pVal));
    const hingeP = Math.min(1, p / 0.65);
    const detachP = p > 0.65 ? (p - 0.65) / 0.35 : 0;

    if (stubLayerRef.current) {
      if (isMobileLayout) {
        const ty = hingeP * 8 + detachP * 28;
        const tx = hingeP * 8 + detachP * 54;
        const rz = hingeP * 3.0 + detachP * 7.5;
        const sc = 1 - detachP * 0.06;
        const op = Math.max(0, 1 - Math.pow(detachP, 0.75));
        stubLayerRef.current.style.transformOrigin = 'left top';
        stubLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        stubLayerRef.current.style.opacity = op.toFixed(3);
      } else {
        const tx = hingeP * 16 + detachP * 104;
        const ty = hingeP * 20 + detachP * 76;
        const rz = hingeP * 9.5 + detachP * 14.0;
        const sc = 1 - detachP * 0.06;
        const op = Math.max(0, 1 - Math.pow(detachP, 0.85));
        stubLayerRef.current.style.transformOrigin = 'left bottom';
        stubLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        stubLayerRef.current.style.opacity = op.toFixed(3);
      }
      stubLayerRef.current.style.pointerEvents = p >= 0.85 ? 'none' : 'auto';
      stubLayerRef.current.style.visibility = p >= 0.995 ? 'hidden' : 'visible';
    }

    if (seamGlowRef.current) {
      const unzipPct = Math.min(100, Math.round(hingeP * 100));
      seamGlowRef.current.style.setProperty('--unzip', `${unzipPct}%`);
      seamGlowRef.current.style.opacity = (0.28 + hingeP * 0.72 * (1 - detachP * 0.7)).toFixed(3);
    }

    if (serrationLeftRef.current) {
      serrationLeftRef.current.style.opacity = Math.min(1, hingeP * 1.4).toFixed(3);
    }
    if (serrationRightRef.current) {
      const opR = Math.min(1, hingeP * 1.4) * (1 - detachP);
      serrationRightRef.current.style.opacity = Math.max(0, opR).toFixed(3);
    }

    if (validatedPanelRef.current) {
      const revealOp = p >= 0.52 ? Math.min(1, (p - 0.52) / 0.34) : 0;
      validatedPanelRef.current.style.opacity = revealOp.toFixed(3);
    }
  }

  function startSpringAnimation(targetP, nextTorn) {
    const st = animRef.current;
    st.fromP = st.p;
    st.targetP = targetP;
    st.animStart = performance.now();
    st.durationMs = Math.abs(targetP - st.fromP) < 0.01 ? 0 : 320;
    if (typeof nextTorn === 'boolean' && nextTorn !== st.tornState) {
      st.tornState = nextTorn;
      setTorn(nextTorn);
      setStatusAnnouncement(
        nextTorn
          ? 'Boarding pass stub torn. Pass validated and ready for Unstop registration.'
          : 'Boarding pass re-attached.'
      );
    }

    if (reducedMotion || st.durationMs === 0) {
      st.p = targetP;
      applyTearVisuals(st.p, st.isMobile);
      if (st.rafId !== 0) {
        cancelAnimationFrame(st.rafId);
        st.rafId = 0;
      }
      return;
    }

    if (st.rafId !== 0) return;

    function step(now) {
      if (st.dragging) {
        st.rafId = 0;
        return;
      }
      const u = Math.min(1, Math.max(0, (now - st.animStart) / st.durationMs));
      const eased = 1 - Math.pow(1 - u, 3);
      st.p = st.fromP + (st.targetP - st.fromP) * eased;
      applyTearVisuals(st.p, st.isMobile);

      if (u >= 1) {
        st.p = st.targetP;
        applyTearVisuals(st.p, st.isMobile);
        st.rafId = 0;
        return;
      }
      st.rafId = requestAnimationFrame(step);
    }

    st.rafId = requestAnimationFrame(step);
  }

  useEffect(() => {
    const st = animRef.current;
    function syncBreakpoint() {
      st.isMobile = window.innerWidth < 768;
      applyTearVisuals(st.p, st.isMobile);
    }
    syncBreakpoint();
    window.addEventListener('resize', syncBreakpoint, { passive: true });
    return () => {
      window.removeEventListener('resize', syncBreakpoint);
      if (st.rafId !== 0) cancelAnimationFrame(st.rafId);
    };
  }, []);

  function handlePointerDown(ev) {
    const st = animRef.current;
    if (st.tornState) return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    st.dragging = true;
    st.movedDist = 0;
    st.startX = ev.clientX;
    st.startY = ev.clientY;
    st.isMobile = window.innerWidth < 768;
    if (ev.currentTarget.setPointerCapture) {
      try {
        ev.currentTarget.setPointerCapture(ev.pointerId);
      } catch (err) {}
    }
  }

  function handlePointerMove(ev) {
    const st = animRef.current;
    if (!st.dragging) return;
    const dx = Math.max(0, ev.clientX - st.startX);
    const dy = Math.max(0, ev.clientY - st.startY);
    st.movedDist = Math.max(
      st.movedDist,
      Math.hypot(ev.clientX - st.startX, ev.clientY - st.startY)
    );
    const dragNorm = st.isMobile
      ? (dx * 0.78 + dy * 0.78) / 110
      : (dy * 0.85 + dx * 0.45) / 135;
    st.p = Math.max(0, Math.min(0.95, dragNorm));
    applyTearVisuals(st.p, st.isMobile);
  }

  function handlePointerUp(ev) {
    const st = animRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (ev.currentTarget.releasePointerCapture) {
      try {
        ev.currentTarget.releasePointerCapture(ev.pointerId);
      } catch (err) {}
    }

    if (st.movedDist < 8 || st.p >= 0.65) {
      startSpringAnimation(1, true);
    } else {
      startSpringAnimation(0, false);
    }
  }

  function handlePointerCancel() {
    const st = animRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    startSpringAnimation(st.p >= 0.65 ? 1 : 0, st.p >= 0.65);
  }

  function handleTriggerTear() {
    if (animRef.current.tornState) return;
    startSpringAnimation(1, true);
  }

  function handleReattach() {
    startSpringAnimation(0, false);
  }

  const desktopPerfDots = Array.from({ length: 14 });
  const mobilePerfDots = Array.from({ length: 16 });

  return (
    <section
      id="tickets"
      className="relative z-20 pt-[76px] pb-3 bg-[#001220]"
    >
      <div className="sr-only" aria-live="polite">
        {statusAnnouncement}
      </div>

      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="lg:h-[calc(100svh-88px)] min-h-0 rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 px-5 py-4 sm:px-10 sm:py-5 flex flex-col justify-between overflow-hidden relative">
          {/* Ambient radial stage backlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background:
                'radial-gradient(ellipse 68% 54% at 50% 56%, rgba(12, 46, 78, 0.34) 0%, transparent 72%)',
            }}
          />

          {/* Compact Editorial Header */}
          <div className="shrink-0 relative z-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 md:gap-6">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                  {'08 \u2022 ENTRY PASS & FEE'}
                </div>
                <h2
                  className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1"
                  style={{
                    fontFamily: "'Instrument Serif', serif",
                    fontSize: 'clamp(22px, 2.7vw, 38px)',
                  }}
                >
                  One pass to{' '}
                  <em className="not-italic text-[#C8DCEF]">board the sprint.</em>
                </h2>
              </div>
              <div className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.16em] text-[#FFBE55] md:text-right">
                {torn
                  ? 'PASS VALIDATED \u2022 BOARDING READY'
                  : 'DRAG RIGHT STUB TO TEAR'}
              </div>
            </div>
            <div className="w-full h-px bg-white/15 mt-2.5" aria-hidden="true" />
          </div>

          {/* Centered Luxury Boarding Pass */}
          <div className="relative z-10 my-auto py-3 sm:py-4 w-full flex items-center justify-center">
            <div className="max-w-[940px] w-full relative">
              <div className="flex flex-col md:flex-row items-stretch shadow-[0_24px_64px_rgba(0,6,14,0.72)] rounded-[22px] sm:rounded-[26px]">
                {/* LEFT MAIN BOARDING PASS (~72% desktop) */}
                <div
                  className={
                    'relative w-full md:w-[72%] rounded-t-[22px] md:rounded-tr-none md:rounded-l-[26px] border border-[#FFD68C]/35 md:border-r-0 border-b-0 md:border-b px-5 py-4 sm:px-7 sm:py-5 lg:py-[clamp(16px,2.8svh,26px)] flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#072138] via-[#041526] to-[#020C17] ' +
                    (torn ? 'shadow-[inset_-8px_0_18px_rgba(255,190,85,0.08)]' : '')
                  }
                >
                  {/* Architectural micro-grid grain */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-60"
                    style={{
                      backgroundImage:
                        'linear-gradient(rgba(147,197,253,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(147,197,253,0.045) 1px, transparent 1px)',
                      backgroundSize: '22px 22px',
                    }}
                  />

                  {/* Split paper serrations along left side of tear seam when ripped */}
                  <div
                    ref={serrationLeftRef}
                    aria-hidden="true"
                    style={{ opacity: 0 }}
                    className="hidden md:flex flex-col justify-between py-4 absolute right-0 top-0 bottom-0 w-1.5 pointer-events-none"
                  >
                    {desktopPerfDots.map((_, i) => (
                      <span
                        key={i}
                        className="w-1.5 h-2.5 bg-[#001220] border-l border-[#FFD68C]/40 rounded-l-full"
                      />
                    ))}
                  </div>

                  {/* 1. Carrier Top Bar */}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/12">
                    <div className="inline-flex items-center gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#FDE6B8]">
                      <PlaneGlyph className="text-[#FFBE55]" />
                      <span>{'ALGO15 \u2022 SOFTWARE EDITION // CSE KPRIET'}</span>
                    </div>
                    <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.15em] text-[#93C5FD]">
                      {'BOARDING PASS \u2022 FEB 2027'}
                    </span>
                  </div>

                  {/* 2. Route Strip: R1 -----> R2 */}
                  <div className="relative z-10 grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-5 py-3 sm:py-3.5">
                    <div>
                      <div
                        className="text-3xl sm:text-4xl lg:text-[42px] leading-none text-white font-normal tracking-tight"
                        style={{ fontFamily: "'Instrument Serif', serif" }}
                      >
                        R1
                      </div>
                      <div className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.12em] text-[#9FB8CE] mt-1">
                        {'ONLINE PRELIM \u2022 FEB 13\u201314'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 px-1">
                      <span className="w-2 h-2 rounded-full bg-[#FFBE55] shrink-0" />
                      <div className="flex-1 border-t border-dashed border-[#93C5FD]/45" />
                      <PlaneGlyph className="text-[#FFBE55] shrink-0" />
                      <div className="flex-1 border-t border-dashed border-[#93C5FD]/45" />
                      <span className="w-2 h-2 rounded-full border border-[#93C5FD] bg-[#041526] shrink-0" />
                    </div>

                    <div className="text-right">
                      <div
                        className="text-3xl sm:text-4xl lg:text-[42px] leading-none text-[#FFE8A3] font-normal tracking-tight"
                        style={{ fontFamily: "'Instrument Serif', serif" }}
                      >
                        R2
                      </div>
                      <div className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.12em] text-[#9FB8CE] mt-1">
                        {'KPRIET, COIMBATORE \u2022 FEB 25\u201326'}
                      </div>
                    </div>
                  </div>

                  {/* 3. Two Clear Fee Highlights */}
                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Round 1 Fee */}
                    <div className="rounded-xl bg-[#03111E]/90 border border-[#FFD68C]/35 px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#FDE6B8]">
                          {'ROUND 01 \u2022 ONLINE'}
                        </div>
                        <div className="text-xs text-[#C8DCEF] mt-0.5">
                          Online Preliminary Round
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className="text-3xl sm:text-4xl leading-none font-normal tabular-nums prize-gradient-text"
                          style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                          {'\u20b9150'}
                        </span>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#9FB8CE]">
                          / person
                        </div>
                      </div>
                    </div>

                    {/* Round 2 Fee (FREE ENTRY) */}
                    <div className="rounded-xl bg-[#031522]/95 border border-emerald-300/40 px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 shadow-[inset_0_0_24px_rgba(16,185,129,0.06)]">
                      <div>
                        <div className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] px-2 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-300/45 text-emerald-200">
                          FREE ENTRY
                        </div>
                        <div className="text-xs text-[#DCE8F4] mt-1">
                          24-Hr Finale (Shortlisted)
                        </div>
                        <div className="font-mono text-[9.5px] text-[#9FB8CE] mt-0.5 leading-snug">
                          Includes Wi-Fi, power supply, food &amp; refreshments.
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className="text-3xl sm:text-4xl leading-none font-normal tabular-nums text-white"
                          style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                          {'\u20b90'}
                        </span>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-emerald-200">
                          FINALISTS
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. Bottom Flight-Pass Metadata + Decorative Barcode */}
                  <div className="relative z-10 mt-3 pt-2.5 border-t border-white/12 flex flex-wrap items-center justify-between gap-3">
                    <div className="grid grid-cols-3 gap-4 sm:gap-6">
                      <div>
                        <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#93C5FD]">
                          TEAM SIZE
                        </div>
                        <div className="font-mono text-[11px] sm:text-xs text-white mt-0.5 whitespace-nowrap">
                          {'2\u20134 MEMBERS'}
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#93C5FD]">
                          REG CLOSES
                        </div>
                        <div className="font-mono text-[11px] sm:text-xs text-white mt-0.5 whitespace-nowrap">
                          FEB 12, 2027
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#93C5FD]">
                          PRIZE POOL
                        </div>
                        <div className="font-mono text-[11px] sm:text-xs text-[#FFBE55] font-medium mt-0.5 tabular-nums whitespace-nowrap">
                          {'\u20b930,000'}
                        </div>
                      </div>
                    </div>

                    <BarcodeStrip widthClass="w-28 sm:w-36" heightClass="h-6" />
                  </div>
                </div>

                {/* PERFORATION SEAM DIVIDER (Die-Cut Notches & Animated Unzip Seam) */}
                <div
                  className="relative shrink-0 h-px md:h-auto md:w-px z-30"
                  aria-hidden="true"
                >
                  {/* Semicircular Die-Cut Notches */}
                  <span className="hidden md:block absolute -top-3.5 -left-3.5 w-7 h-7 rounded-full bg-[#001220] border border-[#93C5FD]/25" />
                  <span className="hidden md:block absolute -bottom-3.5 -left-3.5 w-7 h-7 rounded-full bg-[#001220] border border-[#93C5FD]/25" />

                  <span className="md:hidden absolute -left-3.5 -top-3.5 w-7 h-7 rounded-full bg-[#001220] border border-[#93C5FD]/25" />
                  <span className="md:hidden absolute -right-3.5 -top-3.5 w-7 h-7 rounded-full bg-[#001220] border border-[#93C5FD]/25" />

                  {/* Desktop vertical dashed seam */}
                  <div
                    ref={seamGlowRef}
                    style={{
                      opacity: 0.45,
                      backgroundImage:
                        'repeating-linear-gradient(to bottom, rgba(255, 190, 85, 0.72) 0px, rgba(255, 190, 85, 0.72) 6px, transparent 6px, transparent 13px)',
                    }}
                    className="hidden md:block w-[2px] -ml-[1px] h-full"
                  />

                  {/* Mobile horizontal dashed seam */}
                  <div
                    style={{
                      opacity: 0.65,
                      backgroundImage:
                        'repeating-linear-gradient(to right, rgba(255, 190, 85, 0.72) 0px, rgba(255, 190, 85, 0.72) 6px, transparent 6px, transparent 13px)',
                    }}
                    className="md:hidden h-[2px] -mt-[1px] w-full"
                  />
                </div>

                {/* RIGHT STUB SLOT (~28% desktop, full bottom mobile): Houses Revealed Panel + Peeling Stub */}
                <div
                  ref={stubWrapRef}
                  className="relative w-full md:w-[28%] min-h-[215px] md:min-h-0 flex"
                >
                  {/* LAYER A (z-10): Validated Pass Panel Revealed When Stub Tears Away */}
                  <div
                    ref={validatedPanelRef}
                    aria-hidden={!torn}
                    style={{
                      opacity: torn ? 1 : 0,
                      pointerEvents: torn ? 'auto' : 'none',
                    }}
                    className="w-full rounded-b-[22px] md:rounded-bl-none md:rounded-r-[26px] border border-[#FFBE55]/50 md:border-l-0 border-t-0 md:border-t bg-gradient-to-br from-[#08243E] via-[#041628] to-[#020B16] px-5 py-5 flex flex-col items-center justify-center text-center gap-3.5"
                  >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFBE55]/15 border border-[#FFBE55]/55 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FFE8A3]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FFBE55]" />
                      {'PASS TORN \u2022 READY FOR BOARDING'}
                    </div>

                    <a
                      href={SITE_CONFIG.unstopUrl}
                      tabIndex={torn ? 0 : -1}
                      className="prize-monolith relative overflow-hidden w-full rounded-full px-5 min-h-[46px] py-3 text-sm font-medium text-white inline-flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform group"
                    >
                      <span className="prize-sheen-bar" aria-hidden="true" />
                      <span className="relative z-10">Register on Unstop</span>
                      <span
                        className="relative z-10 rw-arrow-nudge text-[#FFE8A3]"
                        aria-hidden="true"
                      >
                        {'\u2197'}
                      </span>
                    </a>

                    <button
                      type="button"
                      tabIndex={torn ? 0 : -1}
                      onClick={handleReattach}
                      className="min-h-[44px] px-4 rounded-full font-mono text-[10.5px] uppercase tracking-[0.15em] text-[#93C5FD] hover:text-white transition-colors cursor-pointer"
                    >
                      Re-attach Ticket
                    </button>
                  </div>

                  {/* LAYER B (z-20): Interactive Tearable Stub */}
                  <div
                    ref={stubLayerRef}
                    role="button"
                    tabIndex={torn ? -1 : 0}
                    aria-label="Algo15 Boarding Pass Tear-Off Stub. Drag or press Enter to tear ticket."
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        handleTriggerTear();
                      }
                    }}
                    className="absolute inset-0 z-20 rounded-b-[22px] md:rounded-bl-none md:rounded-r-[26px] border border-[#FFD68C]/35 md:border-l-0 border-t-0 md:border-t bg-gradient-to-b md:bg-gradient-to-br from-[#0A2742] via-[#05182B] to-[#020D18] px-5 py-4 sm:py-5 flex flex-col justify-between cursor-grab active:cursor-grabbing select-none touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55]"
                  >
                    {/* Right-side serrated edge revealed during tear */}
                    <div
                      ref={serrationRightRef}
                      aria-hidden="true"
                      style={{ opacity: 0 }}
                      className="hidden md:flex flex-col justify-between py-4 absolute left-0 top-0 bottom-0 w-1.5 pointer-events-none"
                    >
                      {mobilePerfDots.slice(0, 14).map((_, i) => (
                        <span
                          key={i}
                          className="w-1.5 h-2.5 bg-[#001220] border-r border-[#FFD68C]/40 rounded-r-full"
                        />
                      ))}
                    </div>

                    <div className="flex md:flex-col items-center md:items-start justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFBE55] font-medium">
                        {'ADMIT ONE \u2022 ALGO15'}
                      </span>
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#93C5FD]">
                        SQUAD PASS
                      </span>
                    </div>

                    <div className="my-2 md:my-auto space-y-1.5 border-y border-white/12 py-2.5">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[#C8DCEF]">ROUND 1</span>
                        <span className="text-[#FFE8A3] font-medium tabular-nums">
                          {'\u20b9150'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[#C8DCEF]">ROUND 2</span>
                        <span className="text-emerald-200 font-medium tabular-nums">
                          {'\u20b90 (FREE)'}
                        </span>
                      </div>
                    </div>

                    <div className="flex md:flex-col items-center justify-between gap-2.5">
                      <BarcodeStrip widthClass="w-28 md:w-full" heightClass="h-5" />
                      <div className="w-full min-h-[44px] rounded-full bg-[#FFBE55] text-[#041526] font-mono text-[11px] font-medium uppercase tracking-[0.15em] px-4 py-2 flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(255,190,85,0.38)] hover:brightness-105 transition-all">
                        <span>{'TEAR HERE \u2193'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Minimal Bottom Guidance Strip */}
          <div className="shrink-0 relative z-10 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 font-mono text-[10px] uppercase tracking-[0.15em] text-[#9FB8CE]">
            <span>{'SQUAD PASS \u2022 100% MERIT SHORTLISTING'}</span>
            <span>
              {torn
                ? 'BOARDING PASS UNLOCKED'
                : 'DRAG OR TAP STUB TO VALIDATE BOARDING'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
