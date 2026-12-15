import React, { useEffect, useRef, useState } from 'react';
import { ROUND1_CRITERIA } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import { createVisibilityGate, observeResize } from '../utils/canvasLifecycle';
import { expDamp } from '../utils/perfProfile';

export default function CriteriaSection() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const reducedMotion = prefersReducedMotion();

  const [notesDrawn, setNotesDrawn] = useState(reducedMotion);

  const stateRef = useRef({
    offset: 0,
    targetOffset: null,
    vx: 0,
    autoFactor: 1,
    dragging: false,
    dragMode: null,
    startX: 0,
    startY: 0,
    hovered: false,
    lastX: 0,
    lastTime: 0,
    lastDragTime: 0,
    pitch: 274,
  });

  function stepCylinder(dir) {
    const st = stateRef.current;
    const base = st.targetOffset !== null ? st.targetOffset : st.offset;
    st.targetOffset = base + dir * st.pitch;
    st.vx = 0;
  }

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const trackEl = trackRef.current;
    if (!sectionEl || !trackEl) return undefined;

    let rafId = 0;
    let isActive = false;

    function layoutFrame(now) {
      const st = stateRef.current;
      const dt = st.lastTime
        ? Math.min(0.05, Math.max(0.001, (now - st.lastTime) / 1000))
        : 0.016;
      st.lastTime = now;

      const W = trackEl.clientWidth || 1280;
      const H = trackEl.clientHeight || 340;
      const centerX = W * 0.5;
      const isMobile = W <= 767;

      const cardW = isMobile ? 228 : 254;
      const cardH = Math.max(226, Math.min(276, H * 0.76));
      const pitch = isMobile ? 250 : Math.max(276, W / 4.4);
      const baseCenterY = H * 0.49;
      st.pitch = pitch;

      const totalLength = ROUND1_CRITERIA.length * pitch;

      if (!st.dragging || st.dragMode !== 'h') {
        if (st.targetOffset !== null) {
          const diff = st.targetOffset - st.offset;
          st.offset += diff * expDamp(10.0, dt);
          if (Math.abs(diff) < 0.4) {
            st.offset = st.targetOffset;
            st.targetOffset = null;
          }
        } else {
          if (Math.abs(st.vx) > 2) {
            st.offset += st.vx * dt;
            st.vx *= Math.pow(0.05, dt);
          } else {
            st.vx = 0;
          }

          if (!reducedMotion) {
            const targetAuto = st.hovered ? 0 : 1;
            st.autoFactor += (targetAuto - st.autoFactor) * expDamp(5.5, dt);
            st.offset -= 36 * st.autoFactor * dt;
          }
        }
      }

      if (st.targetOffset === null) {
        st.offset = ((st.offset % totalLength) + totalLength) % totalLength;
      }

      for (let i = 0; i < ROUND1_CRITERIA.length; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        let rawT =
          (((i * pitch + st.offset) % totalLength) + totalLength) % totalLength;
        if (rawT > totalLength * 0.5) rawT -= totalLength;

        const normX = rawT / (W * 0.5);
        const arcY = Math.pow(Math.abs(normX), 1.7) * 24;
        const curveRotY = -normX * 15;
        const curveRotZ = normX * 2.0;
        const cardScale =
          1 - Math.min(0.14, Math.pow(Math.abs(normX), 2) * 0.12);

        const x = centerX + rawT - cardW * 0.5;
        const y = baseCenterY - cardH * 0.5;

        const isVisible = x + cardW > -80 && x < W + 80;
        cardEl.style.visibility = isVisible ? 'visible' : 'hidden';
        if (!isVisible) continue;

        cardEl.style.width = `${cardW.toFixed(1)}px`;
        cardEl.style.height = `${cardH.toFixed(1)}px`;
        cardEl.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + arcY).toFixed(1)}px, 0) rotateY(${curveRotY.toFixed(2)}deg) rotateZ(${curveRotZ.toFixed(2)}deg) scale(${cardScale.toFixed(3)})`;
        cardEl.style.zIndex = String(
          Math.round(30 - Math.min(20, Math.abs(normX) * 15))
        );
      }
    }

    function tick(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }
      layoutFrame(now);
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId === 0 && isActive) {
        stateRef.current.lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function onPointerDown(ev) {
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse')
        return;
      const st = stateRef.current;
      st.dragging = true;
      st.dragMode = ev.pointerType === 'mouse' ? 'h' : null;
      st.startX = ev.clientX;
      st.startY = ev.clientY;
      st.targetOffset = null;
      st.vx = 0;
      st.lastX = ev.clientX;
      st.lastDragTime = performance.now();
      if (
        ev.pointerType === 'mouse' &&
        trackEl.setPointerCapture &&
        ev.pointerId !== undefined
      ) {
        try {
          trackEl.setPointerCapture(ev.pointerId);
        } catch (err) {}
      }
    }

    function onPointerMove(ev) {
      const st = stateRef.current;
      if (!st.dragging) return;
      if (st.dragMode === null) {
        const dxTot = Math.abs(ev.clientX - st.startX);
        const dyTot = Math.abs(ev.clientY - st.startY);
        if (dxTot > 7 || dyTot > 7) {
          if (dxTot >= dyTot) {
            st.dragMode = 'h';
            if (trackEl.setPointerCapture && ev.pointerId !== undefined) {
              try {
                trackEl.setPointerCapture(ev.pointerId);
              } catch (err) {}
            }
          } else {
            st.dragMode = 'v';
            st.dragging = false;
            return;
          }
        } else {
          return;
        }
      }
      if (st.dragMode !== 'h') return;

      const now = performance.now();
      const dx = ev.clientX - st.lastX;
      const dtDrag = Math.max(0.004, (now - st.lastDragTime) / 1000);
      st.offset += dx;
      st.vx = (dx / dtDrag) * 0.65;
      st.lastX = ev.clientX;
      st.lastDragTime = now;
    }

    function onPointerUp(ev) {
      const st = stateRef.current;
      if (!st.dragging) return;
      st.dragging = false;
      st.dragMode = null;
      if (trackEl.releasePointerCapture && ev.pointerId !== undefined) {
        try {
          trackEl.releasePointerCapture(ev.pointerId);
        } catch (err) {}
      }
    }

    function onMouseEnter() {
      stateRef.current.hovered = true;
    }

    function onMouseLeave() {
      stateRef.current.hovered = false;
    }

    trackEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    trackEl.addEventListener('pointermove', onPointerMove, { passive: true });
    trackEl.addEventListener('pointerup', onPointerUp, { passive: true });
    trackEl.addEventListener('pointercancel', onPointerUp, { passive: true });
    trackEl.addEventListener('mouseenter', onMouseEnter);
    trackEl.addEventListener('mouseleave', onMouseLeave);

    const stopResize = observeResize(trackEl, () => {
      layoutFrame(performance.now());
    });

    const stopGate = createVisibilityGate(
      sectionEl,
      (active) => {
        isActive = active;
        if (active) {
          setNotesDrawn(true);
          startLoop();
        } else if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.1 }
    );

    layoutFrame(performance.now());

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopResize();
      trackEl.removeEventListener('pointerdown', onPointerDown);
      trackEl.removeEventListener('pointermove', onPointerMove);
      trackEl.removeEventListener('pointerup', onPointerUp);
      trackEl.removeEventListener('pointercancel', onPointerUp);
      trackEl.removeEventListener('mouseenter', onMouseEnter);
      trackEl.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [reducedMotion]);

  return (
    <section
      id="criteria"
      ref={sectionRef}
      className="relative z-20 pt-[76px] pb-3 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="lg:h-[calc(100svh-88px)] min-h-0 rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 py-3.5 sm:py-5 flex flex-col justify-between overflow-hidden relative">
          {/* 12-Column Editorial Header */}
          <div className="shrink-0 px-5 sm:px-10 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-8 items-end">
              <div className="lg:col-span-7">
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                  {'06 \u2022 EVALUATION RUBRIC'}
                </div>
                <h2
                  className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1"
                  style={{
                    fontFamily: "'Instrument Serif', serif",
                    fontSize: 'clamp(22px, 2.7vw, 38px)',
                  }}
                >
                  Round 1{' '}
                  <em className="not-italic text-[#C8DCEF]">judging criteria.</em>
                </h2>
              </div>
              <div className="lg:col-span-5 lg:pb-0.5">
                <p className="text-[#B6C9DC] text-xs sm:text-sm leading-snug">
                  Every Round 1 online submission is scored by our technical jury
                  across mandatory compliance, SDG alignment, prototype execution,
                  and real-world efficiency.
                </p>
                <div className="mt-1.5 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#061C30]/90 border border-[#FFBE55]/45 text-[10.5px] sm:text-[11px] text-[#FDE6B8]">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#FFBE55] animate-pulse shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Round 2 on-campus finale criteria will be shared after the
                    Round 1 shortlisting process.
                  </span>
                </div>
              </div>
            </div>
            <div className="w-full h-px bg-white/15 mt-2.5" />
          </div>

          {/* Full-Bleed Smooth Curvable 3D-Arc Card Carousel + Self-Drawing Calligraphic Notes */}
          <div
            ref={trackRef}
            tabIndex={0}
            aria-label="Round 1 judging criteria carousel"
            onKeyDown={(ev) => {
              if (ev.key === 'ArrowLeft') {
                ev.preventDefault();
                stepCylinder(1);
              } else if (ev.key === 'ArrowRight') {
                ev.preventDefault();
                stepCylinder(-1);
              }
            }}
            style={{ perspective: '950px' }}
            className="flex-1 min-h-[295px] lg:min-h-0 relative w-full mt-1.5 select-none overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y focus:outline-none"
          >
            {/* Top-Left Self-Drawing Calligraphic Note */}
            <div className="hidden md:flex items-center gap-1.5 left-6 top-0.5 absolute z-40 pointer-events-none">
              <span
                className="italic text-sm lg:text-base text-[#FFE8A3]"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                All 4 submissions mandatory
              </span>
              <svg
                width="36"
                height="24"
                viewBox="0 0 54 38"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M 4 8 C 24 6, 38 14, 42 32 M 35 26 L 42 33 L 48 25"
                  stroke="#FFBE55"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    strokeDasharray: '90',
                    strokeDashoffset: notesDrawn ? '0' : '90',
                    transition:
                      'stroke-dashoffset 1100ms cubic-bezier(0.22, 1, 0.36, 1) 150ms',
                  }}
                />
              </svg>
            </div>

            {/* 8 Smooth Curvable Criterion Cards */}
            {ROUND1_CRITERIA.map((item, idx) => (
              <article
                key={item.num}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="absolute top-0 left-0 rounded-2xl border border-[#FFD68C]/35 bg-gradient-to-b from-[#072138] via-[#041526] to-[#020C17] p-3.5 sm:p-4 flex flex-col justify-between will-change-transform shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
              >
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <span className="font-mono text-xs font-medium text-[#FFBE55]">
                    {item.num}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full bg-[#FFBE55]/15 border border-[#FFD68C]/40 text-[#FDE6B8]">
                    {item.weight}
                  </span>
                </div>

                <div className="my-auto py-1">
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#93C5FD]">
                    {item.tag}
                  </div>
                  <h3
                    className="text-lg sm:text-xl text-white font-normal leading-tight mt-0.5"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#DCE8F4] leading-[1.35] mt-1">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/12 flex items-center justify-between gap-2 shrink-0">
                  <span className="font-mono text-[9.5px] text-[#9FB8CE] leading-tight">
                    {item.note}
                  </span>
                  <span className="w-5 h-5 rounded-full bg-white/10 border border-[#FFD68C]/35 flex items-center justify-center text-[9.5px] font-mono text-[#FFBE55] shrink-0">
                    {item.num}
                  </span>
                </div>
              </article>
            ))}

            {/* Bottom-Right Self-Drawing Calligraphic Note */}
            <div className="hidden md:flex items-center gap-1.5 right-6 bottom-0.5 absolute z-40 pointer-events-none">
              <svg
                width="36"
                height="24"
                viewBox="0 0 54 38"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M 50 30 C 30 32, 16 24, 12 6 M 6 14 L 12 5 L 19 13"
                  stroke="#FFBE55"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    strokeDasharray: '90',
                    strokeDashoffset: notesDrawn ? '0' : '90',
                    transition:
                      'stroke-dashoffset 1100ms cubic-bezier(0.22, 1, 0.36, 1) 350ms',
                  }}
                />
              </svg>
              <span
                className="italic text-sm lg:text-base text-[#FFE8A3]"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Round 2 rubric released post-shortlist
              </span>
            </div>
          </div>

          {/* Bottom Controls & Helper Bar */}
          <div className="shrink-0 px-5 sm:px-10 mt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9FB8CE]">
            <span>
              Drag horizontally to spin the arc or hover any card to pause
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => stepCylinder(1)}
                className="liquid-glass rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-1.5 text-xs text-[#FDE6B8] hover:text-white cursor-pointer"
              >
                {'\u2190 Previous'}
              </button>
              <button
                type="button"
                onClick={() => stepCylinder(-1)}
                className="liquid-glass rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-1.5 text-xs text-[#FDE6B8] hover:text-white cursor-pointer"
              >
                {'Next \u2192'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
