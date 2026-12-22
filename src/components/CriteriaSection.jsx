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
  const [activeCardIdx, setActiveCardIdx] = useState(null);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileView(mq.matches);
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync);
    else if (mq.addListener) mq.addListener(sync);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', sync);
      else if (mq.removeListener) mq.removeListener(sync);
    };
  }, []);

  const stateRef = useRef({
    offset: 0,
    targetOffset: null,
    vx: 0,
    autoFactor: 1,
    dragging: false,
    dragMode: null,
    startX: 0,
    startY: 0,
    movedDist: 0,
    hovered: false,
    hoveredCardIdx: null,
    activeCardIdx: null,
    lastX: 0,
    lastTime: 0,
    lastDragTime: 0,
    pitch: 274,
    cardScales: new Array(ROUND1_CRITERIA.length).fill(1),
    cardOpacities: new Array(ROUND1_CRITERIA.length).fill(1),
    cardEmphasis: new Array(ROUND1_CRITERIA.length).fill(false),
  });

  function clearCardFocus() {
    if (stateRef.current.activeCardIdx !== null) {
      stateRef.current.activeCardIdx = null;
      setActiveCardIdx(null);
    }
  }

  function stepCylinder(dir) {
    const st = stateRef.current;
    clearCardFocus();
    const base = st.targetOffset !== null ? st.targetOffset : st.offset;
    st.targetOffset = base + dir * st.pitch;
    st.vx = 0;
  }

  function focusCardAtIndex(idx) {
    const st = stateRef.current;
    if (st.activeCardIdx === idx) {
      clearCardFocus();
      return;
    }
    const pitch = st.pitch || 276;
    const totalLength = ROUND1_CRITERIA.length * pitch;
    let rawT = (((idx * pitch + st.offset) % totalLength) + totalLength) % totalLength;
    if (rawT > totalLength * 0.5) rawT -= totalLength;
    st.targetOffset = st.offset - rawT;
    st.vx = 0;
    st.activeCardIdx = idx;
    setActiveCardIdx(idx);
  }

  useEffect(() => {
    if (isMobileView) return undefined;
    const sectionEl = sectionRef.current;
    const trackEl = trackRef.current;
    if (!sectionEl || !trackEl) return undefined;

    let rafId = 0;
    let isActive = false;
    let measuredNaturalH = 0;
    let measuredCardW = 0;

    function measureNaturalCards(W) {
      const cardW = Math.min(350, Math.max(300, W * 0.27));
      if (Math.abs(cardW - measuredCardW) < 1 && measuredNaturalH > 0) {
        return { cardW: measuredCardW, cardH: measuredNaturalH };
      }
      let tallest = 0;
      for (let i = 0; i < ROUND1_CRITERIA.length; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;
        cardEl.style.width = `${cardW.toFixed(1)}px`;
        cardEl.style.minHeight = '';
        cardEl.style.height = 'auto';
        tallest = Math.max(tallest, cardEl.offsetHeight || 0);
      }
      measuredCardW = cardW;
      measuredNaturalH = Math.max(180, tallest);
      const trackMinH = Math.ceil(measuredNaturalH * 1.16 + 76);
      trackEl.style.height = `${trackMinH}px`;
      for (let i = 0; i < ROUND1_CRITERIA.length; i++) {
        const cardEl = cardRefs.current[i];
        if (cardEl) {
          cardEl.style.minHeight = `${measuredNaturalH}px`;
        }
      }
      return { cardW: measuredCardW, cardH: measuredNaturalH };
    }

    function layoutFrame(now) {
      const st = stateRef.current;
      const dt = st.lastTime
        ? Math.min(0.05, Math.max(0.001, (now - st.lastTime) / 1000))
        : 0.016;
      st.lastTime = now;

      const W = trackEl.clientWidth || 1280;
      const { cardW, cardH: uniformH } = measureNaturalCards(W);
      const H = trackEl.clientHeight || Math.ceil(uniformH * 1.16 + 76);
      const centerX = W * 0.5;
      const pitch = Math.max(cardW + 32, W / 3.7);
      const baseCenterY = H * 0.50;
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
            const targetAuto =
              st.hovered || st.activeCardIdx !== null ? 0 : 1;
            st.autoFactor += (targetAuto - st.autoFactor) * expDamp(5.5, dt);
            st.offset -= 36 * st.autoFactor * dt;
          }
        }
      }

      if (st.targetOffset === null) {
        st.offset = ((st.offset % totalLength) + totalLength) % totalLength;
      }

      const focusRadius = Math.max(pitch * 1.15, W * 0.25);
      const directFocusIdx =
        st.hoveredCardIdx !== null ? st.hoveredCardIdx : st.activeCardIdx;
      const blendAlpha = reducedMotion ? 1 : expDamp(11.0, dt);

      for (let i = 0; i < ROUND1_CRITERIA.length; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        let rawT =
          (((i * pitch + st.offset) % totalLength) + totalLength) % totalLength;
        if (rawT > totalLength * 0.5) rawT -= totalLength;

        const normX = rawT / (W * 0.5);
        const proxRaw = Math.max(0, 1 - Math.abs(rawT) / focusRadius);
        const centerEase = 0.5 - 0.5 * Math.cos(Math.PI * proxRaw);

        const arcY = Math.pow(Math.abs(normX), 1.7) * 20;
        const curveRotY = -normX * 14;
        const curveRotZ = normX * 1.8;

        const arcScale = 0.90 + 0.23 * centerEase;
        const isDirectFocus = directFocusIdx === i;
        const targetScale = isDirectFocus ? 1.15 : arcScale;
        const targetOpacity =
          directFocusIdx !== null && !isDirectFocus
            ? 0.78
            : 0.86 + 0.14 * centerEase;

        st.cardScales[i] += (targetScale - st.cardScales[i]) * blendAlpha;
        st.cardOpacities[i] +=
          (targetOpacity - st.cardOpacities[i]) * blendAlpha;

        const actualCardH = cardEl.offsetHeight || uniformH;
        const x = centerX + rawT - cardW * 0.5;
        const y = baseCenterY - actualCardH * 0.5;

        const isVisible = x + cardW > -80 && x < W + 80;
        cardEl.style.visibility = isVisible ? 'visible' : 'hidden';
        if (!isVisible) continue;

        const finalRotY = isDirectFocus ? curveRotY * 0.25 : curveRotY;
        const finalRotZ = isDirectFocus ? curveRotZ * 0.25 : curveRotZ;

        cardEl.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + arcY).toFixed(1)}px, 0) rotateY(${finalRotY.toFixed(2)}deg) rotateZ(${finalRotZ.toFixed(2)}deg) scale(${st.cardScales[i].toFixed(3)})`;
        cardEl.style.opacity = st.cardOpacities[i].toFixed(3);
        cardEl.style.zIndex = String(
          isDirectFocus ? 110 : Math.round(25 + centerEase * 35)
        );

        const isLit = isDirectFocus || centerEase > 0.65;
        if (isLit !== st.cardEmphasis[i]) {
          st.cardEmphasis[i] = isLit;
          cardEl.style.borderColor = isLit
            ? 'rgba(253, 230, 184, 0.72)'
            : 'rgba(255, 214, 140, 0.30)';
          cardEl.style.boxShadow = isLit
            ? '0 22px 48px rgba(0, 0, 0, 0.78), 0 0 26px rgba(255, 190, 85, 0.22)'
            : '0 16px 36px rgba(0, 0, 0, 0.60)';
        }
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
      st.movedDist = 0;
      st.targetOffset = null;
      st.vx = 0;
      st.lastX = ev.clientX;
      st.lastDragTime = performance.now();
    }

    function onPointerMove(ev) {
      const st = stateRef.current;
      if (!st.dragging) return;
      st.movedDist = Math.max(
        st.movedDist,
        Math.hypot(ev.clientX - st.startX, ev.clientY - st.startY)
      );
      if (st.dragMode === null) {
        const dxTot = Math.abs(ev.clientX - st.startX);
        const dyTot = Math.abs(ev.clientY - st.startY);
        if (dxTot > 7 || dyTot > 7) {
          if (dxTot >= dyTot) {
            st.dragMode = 'h';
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

      if (st.movedDist > 6) {
        clearCardFocus();
      }
      const now = performance.now();
      const dx = ev.clientX - st.lastX;
      const dtDrag = Math.max(0.004, (now - st.lastDragTime) / 1000);
      st.offset += dx;
      st.vx = (dx / dtDrag) * 0.65;
      st.lastX = ev.clientX;
      st.lastDragTime = now;
    }

    function onPointerUp() {
      const st = stateRef.current;
      if (!st.dragging) return;
      st.dragging = false;
      st.dragMode = null;
    }

    function onMouseEnter() {
      stateRef.current.hovered = true;
    }

    function onMouseLeave() {
      stateRef.current.hovered = false;
      stateRef.current.hoveredCardIdx = null;
    }

    trackEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    trackEl.addEventListener('mouseenter', onMouseEnter);
    trackEl.addEventListener('mouseleave', onMouseLeave);

    const stopResize = observeResize(trackEl, () => {
      measuredCardW = 0;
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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      trackEl.removeEventListener('mouseenter', onMouseEnter);
      trackEl.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [reducedMotion, isMobileView]);

  return (
    <section
      id="criteria"
      ref={sectionRef}
      className="section-contain relative z-20 scroll-mt-24 pt-4 sm:pt-6 pb-6 sm:pb-8 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 lg:py-9 lg:px-10 flex flex-col justify-between overflow-hidden relative">
          {/* Centered Editorial Header */}
          <div className="shrink-0 relative z-10 text-center max-w-7xl w-full mx-auto px-2 sm:px-6">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#FDE6B8] font-medium">
              {'06 \u2022 EVALUATION RUBRIC'}
            </div>
            <h2
              className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: 'clamp(26px, 3vw, 40px)',
              }}
            >
              Round 1{' '}
              <em className="not-italic text-[#C8DCEF]">judging criteria.</em>
            </h2>
            <p className="text-[#B6C9DC] text-sm leading-relaxed mt-1.5 max-w-2xl mx-auto">
              Submit all three: Code ZIP, Report PDF (with screenshots), and AI Chat Transcripts ZIP.
            </p>
          </div>

          <div className="w-full h-px bg-white/12 my-4 sm:my-5 relative z-10" aria-hidden="true" />

          {isMobileView ? (
            <div className="relative z-10 space-y-2.5">
              {ROUND1_CRITERIA.map((item) => (
                <div
                  key={item.num}
                  className="rounded-2xl border border-[#FFD68C]/28 bg-gradient-to-br from-[#072138]/90 via-[#041526]/95 to-[#020C17] p-4 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-medium text-[#FFBE55] shrink-0">
                        {item.num}
                      </span>
                      <h3
                        className="text-lg text-white font-normal leading-tight"
                        style={{ fontFamily: "'Instrument Serif', serif" }}
                      >
                        {item.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full bg-[#FFBE55]/15 border border-[#FFD68C]/40 text-[#FDE6B8] shrink-0">
                      {item.weight}
                    </span>
                  </div>
                  <p className="text-sm text-[#DCE8F4] leading-snug">
                    {item.summary}
                  </p>
                </div>
              ))}
            </div>
          ) : (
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
                } else if (ev.key === 'Escape') {
                  clearCardFocus();
                }
              }}
              style={{ perspective: '950px' }}
              className="criteria-track-mask py-8 relative max-w-7xl w-full mx-auto px-2 sm:px-6 select-none overflow-x-clip overflow-y-visible cursor-grab active:cursor-grabbing touch-pan-y focus:outline-none"
            >
              {/* Top-Left Self-Drawing Calligraphic Note */}
              <div className="hidden md:flex items-center gap-1.5 left-6 top-0 absolute z-40 pointer-events-none">
                <span
                  className="italic text-sm lg:text-base text-[#FFE8A3]"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  {'Automated AI evaluation \u2022 5 criteria = 100%'}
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
              {ROUND1_CRITERIA.map((item, idx) => {
                const isCardActive = activeCardIdx === idx;
                return (
                  <article
                    key={item.num}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isCardActive}
                    aria-label={`${item.title} evaluation criterion`}
                    onPointerEnter={(ev) => {
                      if (ev.pointerType === 'mouse') {
                        stateRef.current.hoveredCardIdx = idx;
                      }
                    }}
                    onPointerLeave={(ev) => {
                      if (
                        ev.pointerType === 'mouse' &&
                        stateRef.current.hoveredCardIdx === idx
                      ) {
                        stateRef.current.hoveredCardIdx = null;
                      }
                    }}
                    onClick={() => {
                      if (stateRef.current.movedDist >= 7) return;
                      focusCardAtIndex(idx);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        focusCardAtIndex(idx);
                      }
                    }}
                    className="absolute top-0 left-0 rounded-2xl border border-[#FFD68C]/35 bg-gradient-to-b from-[#072138] via-[#041526] to-[#020C17] p-5 sm:p-6 flex flex-col items-center text-center gap-2.5 will-change-transform cursor-pointer transition-colors duration-200 focus:outline-none"
                  >
                    <div className="w-full flex items-center justify-between gap-2 shrink-0">
                      <span className="font-mono text-xs font-medium text-[#FFBE55]">
                        {item.num}
                      </span>
                      <span className="font-mono text-xs uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full bg-[#FFBE55]/15 border border-[#FFD68C]/40 text-[#FDE6B8]">
                        {item.weight}
                      </span>
                    </div>

                    <div className="flex flex-col items-center gap-1.5">
                      <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#93C5FD]">
                        {item.tag}
                      </div>
                      <h3
                        className="text-lg sm:text-xl text-white font-normal leading-tight"
                        style={{ fontFamily: "'Instrument Serif', serif" }}
                      >
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#DCE8F4] leading-snug">
                        {item.summary}
                      </p>
                    </div>
                  </article>
                );
              })}

              {/* Bottom-Right Self-Drawing Calligraphic Note */}
              <div className="hidden md:flex items-center gap-1.5 right-6 bottom-0 absolute z-40 pointer-events-none">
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
          )}

          {/* Centered Controls & Round 2 Notice Pill */}
          <div className="shrink-0 mt-4 max-w-7xl w-full mx-auto px-2 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 relative z-30">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#061C30]/90 border border-[#FFBE55]/40 text-xs text-[#FDE6B8]">
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#FFBE55] animate-pulse shrink-0"
                aria-hidden="true"
              />
              <span>Round 2 finale rubric shared with shortlisted teams.</span>
            </div>
            {!isMobileView ? (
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
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
