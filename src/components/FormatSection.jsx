import React, { useEffect, useRef, useState } from 'react';
import RegisterButton from './RegisterButton';
import { SITE_CONFIG } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import { createVisibilityGate, observeResize } from '../utils/canvasLifecycle';
import { expDamp, getCanvas2dDpr, getPerfProfile } from '../utils/perfProfile';

export default function FormatSection() {
  const sectionRef = useRef(null);
  const beltRef = useRef(null);
  const canvasRef = useRef(null);
  const scannerLineRef = useRef(null);
  const stageBadgeRef = useRef(null);
  const pctBadgeRef = useRef(null);
  const detailRefs = useRef([]);
  const visualRefs = useRef([]);
  const glideActionRef = useRef(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const reducedMotion = prefersReducedMotion();

  const cards = ['round1', 'round2', 'round1', 'round2'];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncDesktop = () => setIsDesktop(mq.matches);
    syncDesktop();
    if (mq.addEventListener) mq.addEventListener('change', syncDesktop);
    else if (mq.addListener) mq.addListener(syncDesktop);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', syncDesktop);
      else if (mq.removeListener) mq.removeListener(syncDesktop);
    };
  }, []);

  useEffect(() => {
    if (!isDesktop) return undefined;
    const sectionEl = sectionRef.current;
    const beltEl = beltRef.current;
    const canvasEl = canvasRef.current;
    if (!sectionEl || !beltEl || !canvasEl) return undefined;

    const ctx = canvasEl.getContext('2d');
    const reduced = prefersReducedMotion();
    const perf = getPerfProfile();
    const dissolveStep = perf.dissolveStep;
    const maxSparks = perf.maxSparks;
    let isActive = false;
    let rafId = 0;
    let lastNow = performance.now();

    let containerW = 1200;
    let cw = 520;
    let ch = 300;
    let gap = 56;
    let span = cw + gap;
    let period = span * 4;
    let centerX = 600;
    let off = 0;
    let initialized = false;

    let hovered = false;
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragLastX = 0;
    let dragLastT = 0;
    let dragMode = null; // 'h' | 'v' | null
    let inertiaVx = 0;
    let glideTarget = null;
    let holdUntil = 0;
    let speedMult = 1.0;

    const sparks = [];
    const sparkPalette = [
      '#D9821E',
      '#E89B2D',
      '#FFBE55',
      '#FFD68A',
      '#FFE8A3',
      '#FFF6DC',
      '#FFFFFF',
    ];

    function mod(a, m) {
      return ((a % m) + m) % m;
    }

    function hash32(a, b, c) {
      let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }

    function measure() {
      const w = beltEl.clientWidth || window.innerWidth || 1200;
      const beltH = beltEl.clientHeight || 320;
      containerW = w;
      ch = Math.max(222, Math.min(350, beltH - 52));
      if (w <= 767) {
        cw = Math.min(344, Math.max(276, w * 0.86));
        gap = 24;
      } else {
        cw = Math.min(580, Math.max(430, w * 0.43));
        gap = Math.max(48, w * 0.048);
      }
      span = cw + gap;
      period = span * 4;
      centerX = w * 0.5;

      if (!initialized) {
        off = centerX - 0.78 * cw;
        initialized = true;
      }

      const dpr = getCanvas2dDpr();
      canvasEl.width = Math.floor(w * dpr);
      canvasEl.height = Math.floor(ch * dpr);
      canvasEl.style.width = `${w}px`;
      canvasEl.style.height = `${ch}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (scannerLineRef.current) {
        scannerLineRef.current.style.height = `${ch + 16}px`;
      }
      for (let i = 0; i < 4; i++) {
        if (detailRefs.current[i]) {
          detailRefs.current[i].style.width = `${cw}px`;
          detailRefs.current[i].style.height = `${ch}px`;
        }
        if (visualRefs.current[i]) {
          visualRefs.current[i].style.width = `${cw}px`;
          visualRefs.current[i].style.height = `${ch}px`;
        }
      }
    }

    measure();

    function renderFrame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const nowSec = now / 1000;

      if (!dragging) {
        if (glideTarget !== null) {
          const gDiff = glideTarget - off;
          if (Math.abs(gDiff) < 0.8) {
            off = glideTarget;
            glideTarget = null;
            speedMult = 0;
          } else {
            off += gDiff * (1 - Math.pow(1 - 0.14, dt * 60));
          }
        } else if (Math.abs(inertiaVx) > 2) {
          off += inertiaVx * dt;
          inertiaVx *= Math.pow(0.06, dt);
        } else if (!reduced) {
          const isHeld = holdUntil > now;
          const targetMult = hovered || isHeld ? 0.0 : 1.0;
          speedMult += (targetMult - speedMult) * expDamp(6.0, dt);
          if (Math.abs(speedMult) < 0.002 && targetMult === 0) {
            speedMult = 0;
          }
          const baseVx = -0.028 * containerW;
          off += baseVx * speedMult * dt;
        }
      }

      ctx.clearRect(0, 0, containerW, ch);

      let activeStageLabel = 'ROUND 01 \u2022 ONLINE';
      let activePct = 0;
      let foundCrossing = false;
      const flickerTick = reduced ? 0 : Math.floor(nowSec * 9);

      for (let i = 0; i < 4; i++) {
        const x = mod(off + i * span + span, period) - span;
        const cut = Math.max(0, Math.min(cw, centerX - x));

        const detEl = detailRefs.current[i];
        if (detEl) {
          detEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
          if (cut <= 0.5) {
            detEl.style.visibility = 'hidden';
          } else {
            detEl.style.visibility = 'visible';
            const rightClip = Math.max(0, cw - cut);
            detEl.style.clipPath = `inset(0 ${rightClip.toFixed(2)}px 0 0 round 22px)`;
          }
        }

        const visEl = visualRefs.current[i];
        if (visEl) {
          visEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
          if (cut >= cw - 0.5) {
            visEl.style.visibility = 'hidden';
          } else {
            visEl.style.visibility = 'visible';
            const radiusStr = cut > 0 ? '0 22px 22px 0' : '22px';
            visEl.style.clipPath = `inset(0 0 0 ${cut.toFixed(2)}px round ${radiusStr})`;
            if (cut > 0) {
              const maskStr = `linear-gradient(90deg, transparent ${cut.toFixed(1)}px, #000 ${(cut + 24).toFixed(1)}px)`;
              visEl.style.webkitMaskImage = maskStr;
              visEl.style.maskImage = maskStr;
            } else {
              visEl.style.webkitMaskImage = 'none';
              visEl.style.maskImage = 'none';
            }
          }
        }

        if (cut > 0 && cut < cw) {
          foundCrossing = true;
          activeStageLabel =
            cards[i] === 'round1'
              ? 'ROUND 01 \u2022 ONLINE'
              : 'ROUND 02 \u2022 FINALE';
          activePct = Math.round((cut / cw) * 100);

          // 1. Warm Amber Haze to the right of the scanner beam
          const hazeW = Math.min(150, cw - cut);
          if (hazeW > 2) {
            const hazeGrad = ctx.createLinearGradient(
              centerX,
              0,
              centerX + hazeW,
              0
            );
            hazeGrad.addColorStop(0, 'rgba(255, 224, 150, 0.42)');
            hazeGrad.addColorStop(0.28, 'rgba(255, 190, 85, 0.24)');
            hazeGrad.addColorStop(1, 'rgba(255, 190, 85, 0)');
            ctx.fillStyle = hazeGrad;
            ctx.fillRect(centerX, 0, hazeW, ch);
          }

          // 2. Dithered Card-Locked Particle Cloud with adaptive mobile step (4px mobile vs 3px desktop)
          const R = 0.3 * cw;
          const startGx = Math.floor(cut / dissolveStep) * dissolveStep;
          const endGx = Math.min(
            cw - dissolveStep,
            Math.ceil((cut + R) / dissolveStep) * dissolveStep
          );

          for (let gx = startGx; gx <= endGx; gx += dissolveStep) {
            const d = gx - cut;
            if (d < 0 || d > R) continue;
            const prob = Math.pow(Math.max(0, 1 - d / R), 1.7);
            const screenX = x + gx;
            if (screenX < centerX - 2 || screenX > containerW) continue;

            for (let gy = 4; gy < ch - 4; gy += dissolveStep) {
              const h = hash32(i * 97 + gx, gy, 17);
              if (h > prob) continue;

              const flick = hash32(gx, gy, flickerTick);
              if (flick < 0.2) continue;
              const alpha = (0.38 + 0.62 * flick) * Math.min(1, prob * 1.38);
              if (alpha < 0.08) continue;

              let colIdx;
              if (d < 10) {
                colIdx = flick > 0.42 ? 6 : 5;
              } else if (d < 34) {
                colIdx = flick > 0.48 ? 4 : 3;
              } else {
                colIdx = Math.min(3, Math.floor(flick * 4));
              }

              const jx = (hash32(gx + 11, gy, i) - 0.5) * 1.4;
              const jy = (hash32(gx, gy + 17, i) - 0.5) * 1.4;
              const pSize = 1.2 + flick * 1.6;
              ctx.globalAlpha = alpha;
              ctx.fillStyle = sparkPalette[colIdx];
              ctx.fillRect(screenX + jx, gy + jy, pSize, pSize);
            }
          }
          ctx.globalAlpha = 1;

          // 3. Free drifting ember sparks escaping off the scanner line
          if (!reduced && sparks.length < maxSparks) {
            for (let s = 0; s < 3; s++) {
              if (Math.random() < 0.72) {
                sparks.push({
                  x: centerX + (Math.random() - 0.3) * 8,
                  y: 10 + Math.random() * Math.max(20, ch - 20),
                  vx: -(24 + Math.random() * 48),
                  vy: (Math.random() - 0.5) * 32,
                  size: 0.9 + Math.random() * 1.7,
                  life: 0,
                  maxLife: 0.45 + Math.random() * 0.5,
                  col: sparkPalette[3 + Math.floor(Math.random() * 4)],
                });
              }
            }
          }
        }
      }

      // Render & step drifting ember sparks
      for (let sp = sparks.length - 1; sp >= 0; sp--) {
        const k = sparks[sp];
        if (!reduced) {
          k.life += dt;
          k.x += k.vx * dt;
          k.y += k.vy * dt;
        }
        if (k.life >= k.maxLife) {
          sparks.splice(sp, 1);
          continue;
        }
        const spAlpha = 1 - k.life / k.maxLife;
        ctx.globalAlpha = spAlpha;
        ctx.fillStyle = k.col;
        ctx.fillRect(k.x, k.y, k.size, k.size);
      }
      ctx.globalAlpha = 1;

      if (!foundCrossing) {
        let bestDist = Infinity;
        for (let j = 0; j < 4; j++) {
          const cxPos = mod(off + j * span + span, period) - span + cw * 0.5;
          const dist = Math.abs(cxPos - centerX);
          if (dist < bestDist) {
            bestDist = dist;
            activeStageLabel =
              cards[j] === 'round1'
                ? 'ROUND 01 \u2022 ONLINE'
                : 'ROUND 02 \u2022 FINALE';
            activePct = cxPos < centerX ? 100 : 0;
          }
        }
      }

      if (stageBadgeRef.current) {
        stageBadgeRef.current.textContent = activeStageLabel;
      }
      if (pctBadgeRef.current) {
        pctBadgeRef.current.textContent = `${activePct}% SCANNED`;
      }
    }

    function loop(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    }

    function startLoop() {
      if (rafId === 0 && isActive) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    }

    function onPointerDown(ev) {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      dragging = true;
      dragMode = ev.pointerType === 'mouse' ? 'h' : null;
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      glideTarget = null;
      holdUntil = 0;
      inertiaVx = 0;
      dragLastX = ev.clientX;
      dragLastT = performance.now();
      if (ev.pointerType === 'mouse') {
        try {
          beltEl.setPointerCapture(ev.pointerId);
        } catch (err) {}
      }
    }

    function onPointerMove(ev) {
      if (!dragging) return;
      if (dragMode === null) {
        const dxTot = Math.abs(ev.clientX - dragStartX);
        const dyTot = Math.abs(ev.clientY - dragStartY);
        if (dxTot > 7 || dyTot > 7) {
          if (dxTot >= dyTot) {
            dragMode = 'h';
            try {
              beltEl.setPointerCapture(ev.pointerId);
            } catch (err) {}
          } else {
            dragMode = 'v';
            dragging = false;
            return;
          }
        } else {
          return;
        }
      }
      if (dragMode !== 'h') return;

      const nowT = performance.now();
      const dx = ev.clientX - dragLastX;
      const dtMs = Math.max(8, nowT - dragLastT);
      off += dx;
      inertiaVx = (dx / dtMs) * 1000;
      dragLastX = ev.clientX;
      dragLastT = nowT;
    }

    function onPointerUp(ev) {
      if (!dragging) return;
      dragging = false;
      dragMode = null;
      try {
        beltEl.releasePointerCapture(ev.pointerId);
      } catch (err) {}
    }

    function onMouseEnter() {
      hovered = true;
    }
    function onMouseLeave() {
      hovered = false;
    }

    glideActionRef.current = (targetType) => {
      const desiredX = centerX - 0.78 * cw;
      let bestDelta = Infinity;
      for (let i = 0; i < 4; i++) {
        if (cards[i] !== targetType) continue;
        const curX = mod(off + i * span + span, period) - span;
        const d = desiredX - curX;
        if (Math.abs(d) < Math.abs(bestDelta)) {
          bestDelta = d;
        }
      }
      if (bestDelta !== Infinity) {
        inertiaVx = 0;
        glideTarget = off + bestDelta;
        holdUntil = performance.now() + 5000;
        renderFrame(performance.now());
      }
    };

    beltEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    beltEl.addEventListener('pointermove', onPointerMove, { passive: true });
    beltEl.addEventListener('pointerup', onPointerUp, { passive: true });
    beltEl.addEventListener('pointercancel', onPointerUp, { passive: true });
    beltEl.addEventListener('mouseenter', onMouseEnter);
    beltEl.addEventListener('mouseleave', onMouseLeave);

    const stopResize = observeResize(beltEl, () => {
      measure();
      renderFrame(performance.now());
    });

    const stopGate = createVisibilityGate(
      sectionEl,
      (active) => {
        isActive = active;
        if (active) {
          startLoop();
        } else if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.01 }
    );

    renderFrame(performance.now());

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopResize();
      beltEl.removeEventListener('pointerdown', onPointerDown);
      beltEl.removeEventListener('pointermove', onPointerMove);
      beltEl.removeEventListener('pointerup', onPointerUp);
      beltEl.removeEventListener('pointercancel', onPointerUp);
      beltEl.removeEventListener('mouseenter', onMouseEnter);
      beltEl.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [isDesktop]);

  function renderDocIcon() {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    );
  }

  function scrollToPrizes() {
    const el = document.getElementById('prizes');
    if (!el) return;
    const sy = window.scrollY || window.pageYOffset || 0;
    const top = Math.max(0, el.getBoundingClientRect().top + sy);
    window.scrollTo({
      top,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }

  function renderDetailCard(kind, idx) {
    const isR1 = kind === 'round1';
    const bullets = isR1
      ? [
          'Official Pitch Deck (PPT) & Repo',
          'Working Prototype & Demo Video',
          'Closes Feb 14, 7:07 PM IST',
        ]
      : [
          '24-Hour Live Build & Jury Pitch',
          'High-Speed Wi-Fi & Power Supply',
          'Full Food & Refreshments Provided',
        ];

    return (
      <div
        key={`det-${idx}`}
        ref={(el) => {
          detailRefs.current[idx] = el;
        }}
        className={
          'absolute top-0 left-0 bg-[#041322]/[0.96] border ' +
          (isR1 ? 'border-[#FFBE55]/45' : 'border-[#93C5FD]/45') +
          ' rounded-[22px] p-4 lg:p-5 flex flex-col justify-between overflow-hidden will-change-transform'
        }
      >
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center px-4 sm:px-6">
          <div
            className={
              'font-mono text-xs uppercase tracking-[0.16em] text-center ' +
              (isR1 ? 'text-[#FFBE55]' : 'text-[#93C5FD]')
            }
          >
            {isR1 ? 'ROUND 01 \u2022 DELIVERABLES' : 'ROUND 02 \u2022 CAMPUS FINALE'}
          </div>
          <div className="text-sm text-[#C8DCEF] mt-1 text-center">
            {isR1
              ? 'Feb 13\u201314, 2027 \u2022 Online Remote'
              : 'Feb 25\u201326, 2027 \u2022 KPRIET, Coimbatore'}
          </div>
          <ul className="inline-flex flex-col items-start mx-auto space-y-2 mt-2.5 text-sm text-[#EDF3F9] text-left">
            {bullets.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={
                    'w-1.5 h-1.5 rounded-full shrink-0 ' +
                    (isR1 ? 'bg-[#FFBE55]' : 'bg-[#93C5FD]')
                  }
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-auto pt-3 border-t border-white/12 flex items-center justify-between gap-3 shrink-0">
          <span
            className={
              'text-xs font-medium ' +
              (isR1 ? 'text-[#FDE6B8]' : 'text-[#93C5FD]')
            }
          >
            {isR1
              ? 'Fee: \u20b9150 / person'
              : 'Finale Entry: \u20b90 Free'}
          </span>
          {isR1 ? (
            <RegisterButton
              fallbackLabel={'Get alerts \u2197'}
              onPointerDown={(ev) => ev.stopPropagation()}
              className="liquid-glass liquid-glass-primary rounded-full px-4 py-1.5 text-xs font-medium text-white hover:scale-[1.03] shrink-0 inline-flex items-center justify-center"
            >
              {'Register \u2197'}
            </RegisterButton>
          ) : (
            <a
              href="#prizes"
              onPointerDown={(ev) => ev.stopPropagation()}
              onClick={(ev) => {
                ev.preventDefault();
                scrollToPrizes();
              }}
              className="liquid-glass liquid-glass-secondary rounded-full px-4 py-1.5 text-xs font-medium text-[#E8F1FA] hover:text-white hover:scale-[1.03] shrink-0 inline-flex items-center justify-center"
            >
              {'View Prizes \u2193'}
            </a>
          )}
        </div>
      </div>
    );
  }

  function renderVisualCard(kind, idx) {
    const isR1 = kind === 'round1';
    if (isR1) {
      return (
        <div
          key={`vis-${idx}`}
          ref={(el) => {
            visualRefs.current[idx] = el;
          }}
          className="absolute top-0 left-0 rounded-[22px] bg-gradient-to-br from-[#072138] via-[#041526] to-[#0A141E] p-5 flex flex-col justify-between overflow-hidden will-change-transform"
          style={{
            border: '1.5px solid rgba(255, 214, 140, 0.55)',
          }}
        >
          <div className="relative z-10 flex items-center justify-between gap-2 shrink-0">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#FDE6B8]">
              {'ROUND 01 \u2022 QUALIFIER'}
            </span>
            <span className="font-mono text-xs tracking-[0.1em] text-[#DCE8F4] whitespace-nowrap">
              {'FEB 13\u201314, 2027'}
            </span>
          </div>
          <div className="relative z-10 my-auto py-2">
            <h3
              className="text-2xl lg:text-[28px] text-white font-normal leading-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Preliminary Sprint
            </h3>
            <p className="text-sm text-[#DCE8F4] leading-relaxed mt-1.5">
              Submit PPT, prototype, repo &amp; video by Feb 14, 7:07 PM IST.
            </p>
          </div>
          <div className="relative z-10 mt-auto pt-3 border-t border-white/15 grid grid-cols-3 gap-3 shrink-0">
            <div>
              <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#FDE6B8]">
                DEADLINE
              </div>
              <div className="text-sm text-white font-medium mt-0.5">
                Feb 14, 7:07 PM
              </div>
            </div>
            <div>
              <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#FDE6B8]">
                MODE
              </div>
              <div className="text-sm text-white font-medium mt-0.5">
                Online Remote
              </div>
            </div>
            <div>
              <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#FDE6B8]">
                FEE
              </div>
              <div className="text-sm text-[#FFE8A3] font-medium mt-0.5 tabular-nums">
                {'\u20b9150 / Person'}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={`vis-${idx}`}
        ref={(el) => {
          visualRefs.current[idx] = el;
        }}
        className="absolute top-0 left-0 rounded-[22px] bg-gradient-to-br from-[#082642] via-[#041628] to-[#020C17] border border-[#93C5FD]/40 p-5 flex flex-col justify-between overflow-hidden will-change-transform"
      >
        <div className="relative z-10 flex items-center justify-between gap-2 shrink-0">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#93C5FD]">
            {'ROUND 02 \u2022 GRAND FINALE'}
          </span>
          <span className="font-mono text-xs tracking-[0.1em] text-[#DCE8F4] whitespace-nowrap">
            SHORTLISTED TEAMS
          </span>
        </div>
        <div className="relative z-10 my-auto py-2">
          <h3
            className="text-2xl lg:text-[28px] text-white font-normal leading-tight"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            24-Hour Grand Finale
          </h3>
          <p className="text-sm text-[#DCE8F4] leading-relaxed mt-1.5">
            24-hour campus sprint at KPRIET with Wi-Fi, power, food &amp; jury pitch.
          </p>
        </div>
        <div className="relative z-10 mt-auto pt-3 border-t border-white/15 grid grid-cols-3 gap-3 shrink-0">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#93C5FD]">
              DATES
            </div>
            <div className="text-sm text-white font-medium mt-0.5">
              {'Feb 25\u201326'}
            </div>
          </div>
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#93C5FD]">
              VENUE
            </div>
            <div className="text-sm text-white font-medium mt-0.5">
              KPRIET
            </div>
          </div>
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#93C5FD]">
              FINALE FEE
            </div>
            <div className="text-sm text-[#93C5FD] font-medium mt-0.5 tabular-nums">
              {'Free (\u20b90)'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stepperItems = [
    { num: '01', label: 'Reg Closes (Feb 12, 11:59 PM)', color: 'text-[#FDE6B8]', dot: 'bg-[#FDE6B8]' },
    { num: '02', label: 'Online Round (Closes Feb 14, 7:07 PM)', color: 'text-[#FFBE55]', dot: 'bg-[#FFBE55]' },
    { num: '03', label: 'Campus Finale (Feb 25\u201326)', color: 'text-[#93C5FD]', dot: 'bg-[#93C5FD]' },
  ];

  const r1Deliverables = [
    'Official Pitch Deck (PPT)',
    'Working Software Prototype',
    'Source Code Repository & Demo Video',
    'Submission Closes: Feb 14, 7:07 PM IST',
  ];

  const r2Deliverables = [
    '24-Hour Live Build & Jury Pitch at KPRIET',
    'High-Speed Wi-Fi & Power Supply Provided',
    'Full Food & Refreshments Included',
  ];

  return (
    <section
      id="format"
      ref={sectionRef}
      className="section-contain relative z-20 pt-[76px] pb-6 sm:pb-8 lg:pb-10 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-hidden relative">
          {/* Centered Editorial Header */}
          <div className="shrink-0 relative z-10 text-center max-w-2xl mx-auto">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#FDE6B8] font-medium">
              {'02 \u2022 COMPETITION FORMAT'}
            </div>
            <h2
              className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: 'clamp(26px, 3vw, 40px)',
              }}
            >
              Round 1 online.{' '}
              <em className="not-italic text-[#C8DCEF]">Round 2 at KPRIET.</em>
            </h2>
          </div>

          <div className="w-full h-px bg-white/12 my-5 sm:my-6 relative z-10" aria-hidden="true" />

          {/* MOBILE & TABLET (< 1024px): Both Round 1 & Round 2 Visibly Stacked (Zero Hidden Tabs) */}
          <div className="lg:hidden relative z-10 flex flex-col items-center">
            <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Mobile/Tablet Round 01 Card */}
              <article className="rounded-[22px] border border-[#FFBE55]/45 p-5 sm:p-6 flex flex-col items-center text-center justify-between bg-gradient-to-br from-[#072138]/95 via-[#041526] to-[#020C17]">
                <div className="w-full flex flex-col items-center">
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#FFBE55]">
                    {'ROUND 01 \u2022 FEB 13\u201314 (ONLINE)'}
                  </div>
                  <h3
                    className="text-2xl sm:text-3xl text-white font-normal leading-tight mt-1.5"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    Preliminary Sprint
                  </h3>
                  <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.12em] px-3 py-1 rounded-full border bg-[#FFBE55]/15 border-[#FFD68C]/45 text-[#FFE8A3]">
                      {'\u20b9150 / Person (\u20b9300\u2013\u20b9600 Team)'}
                    </span>
                    <span className="font-mono text-xs uppercase tracking-[0.12em] px-3 py-1 rounded-full bg-[#061D33] border border-[#93C5FD]/30 text-[#DCE8F4]">
                      {'Same-College Teams (2\u20134)'}
                    </span>
                  </div>
                  <ul className="w-full mt-4 space-y-2.5 text-sm text-[#EDF3F9]">
                    {r1Deliverables.map((item) => (
                      <li
                        key={item}
                        className="rounded-xl bg-[#03111E]/85 border border-white/10 px-4 py-2.5 font-medium"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-5 w-full flex justify-center">
                  <RegisterButton className="liquid-glass liquid-glass-primary rounded-full px-7 min-h-[46px] text-sm font-medium text-white inline-flex items-center justify-center gap-2 hover:scale-[1.02]">
                    {'Register on Unstop \u2197'}
                  </RegisterButton>
                </div>
              </article>

              {/* Mobile/Tablet Round 02 Card */}
              <article className="rounded-[22px] border border-[#93C5FD]/45 p-5 sm:p-6 flex flex-col items-center text-center justify-between bg-gradient-to-br from-[#072138]/95 via-[#041526] to-[#020C17]">
                <div className="w-full flex flex-col items-center">
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#93C5FD]">
                    {'ROUND 02 \u2022 FEB 25\u201326 (KPRIET)'}
                  </div>
                  <h3
                    className="text-2xl sm:text-3xl text-white font-normal leading-tight mt-1.5"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    24-Hour Grand Finale
                  </h3>
                  <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.12em] px-3 py-1 rounded-full border bg-emerald-400/15 border-emerald-300/45 text-emerald-200">
                      {'\u20b90 Free Entry'}
                    </span>
                    <span className="font-mono text-xs uppercase tracking-[0.12em] px-3 py-1 rounded-full bg-[#061D33] border border-[#93C5FD]/30 text-[#DCE8F4]">
                      Shortlisted Finalists
                    </span>
                  </div>
                  <ul className="w-full mt-4 space-y-2.5 text-sm text-[#EDF3F9]">
                    {r2Deliverables.map((item) => (
                      <li
                        key={item}
                        className="rounded-xl bg-[#03111E]/85 border border-white/10 px-4 py-2.5 font-medium"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-5 w-full flex justify-center">
                  <a
                    href="#prizes"
                    onClick={(ev) => {
                      ev.preventDefault();
                      scrollToPrizes();
                    }}
                    className="liquid-glass liquid-glass-secondary rounded-full px-7 min-h-[46px] text-sm font-medium text-[#E8F1FA] hover:text-white inline-flex items-center justify-center gap-2 hover:scale-[1.02]"
                  >
                    <span>{'View Prize Vault \u2193'}</span>
                  </a>
                </div>
              </article>
            </div>

            <div className="mt-5 flex justify-center">
              {SITE_CONFIG.pptTemplateUrl ? (
                <a
                  href={SITE_CONFIG.pptTemplateUrl}
                  className="liquid-glass rounded-full px-4 min-h-[44px] text-xs uppercase tracking-[0.14em] text-[#FDE6B8] hover:text-white inline-flex items-center gap-2"
                >
                  {renderDocIcon()}
                  <span>Download Official PPT Template</span>
                </a>
              ) : (
                <span className="liquid-glass rounded-full px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#FDE6B8] inline-flex items-center gap-2 cursor-default">
                  {renderDocIcon()}
                  <span>{'Official PPT Template \u2022 Shared After Opening'}</span>
                </span>
              )}
            </div>
          </div>

          {/* DESKTOP (>= 1024px): Airy Interactive Format Scanner Belt */}
          {isDesktop ? (
            <div className="hidden lg:flex lg:flex-col relative z-10">
              <div
                ref={beltRef}
                className="h-[clamp(270px,44svh,360px)] relative w-full select-none overflow-hidden cursor-grab active:cursor-grabbing"
              >
                {/* Floating Scanner Pill Badge */}
                <div className="absolute top-0.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-0.5 pointer-events-none">
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#9FB8CE]">
                    STAGE FORMAT SCANNER
                  </div>
                  <div className="h-[24px] rounded-full overflow-hidden flex items-center font-mono text-xs shadow-[0_0_22px_rgba(255,190,85,0.35)]">
                    <span
                      ref={stageBadgeRef}
                      className="bg-[#FFBE55] text-[#041526] font-medium px-3 h-full flex items-center tabular-nums whitespace-nowrap"
                    >
                      {'ROUND 01 \u2022 ONLINE'}
                    </span>
                    <span
                      ref={pctBadgeRef}
                      className="bg-[#061D33] border-y border-r border-[#FFBE55]/45 text-[#FDE6B8] px-3 h-full flex items-center tabular-nums whitespace-nowrap"
                    >
                      52% SCANNED
                    </span>
                  </div>
                </div>

                {/* Vertical Glowing Scanner Line */}
                <div
                  ref={scannerLineRef}
                  aria-hidden="true"
                  className="absolute left-1/2 top-[44px] z-30 pointer-events-none"
                  style={{ height: 'calc(100% - 48px)' }}
                >
                  <div
                    className="absolute -left-[2px] w-[4px] h-full rounded-full"
                    style={{
                      background:
                        'linear-gradient(180deg, #FFE8A3 0%, #FFBE55 15%, #FFBE55 85%, #FFE8A3 100%)',
                      boxShadow:
                        '0 0 12px 2px rgba(255, 190, 85, 0.92), 0 0 36px 10px rgba(255, 190, 85, 0.42)',
                    }}
                  />
                  <div className="format-scanner-halo absolute left-0 top-[4%] h-[92%] w-[44px]" />
                </div>

                {/* Layer 1 (Bottom): Revealed Round Details Panels */}
                <div className="format-codes-mask absolute left-0 right-0 top-[52px] bottom-0 z-10">
                  {cards.map(renderDetailCard)}
                </div>

                {/* Layer 2 (Middle): Visual Stage Cards */}
                <div className="absolute left-0 right-0 top-[52px] bottom-0 z-20">
                  {cards.map(renderVisualCard)}
                </div>

                {/* Layer 3 (Top): 2D Canvas Particle Dissolve & Ember Sparks */}
                <canvas
                  ref={canvasRef}
                  aria-hidden="true"
                  className="fx absolute left-0 top-[52px] z-[25] pointer-events-none"
                />
              </div>

              {/* Compact Scanner Controls & Template Pill */}
              <div className="mt-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (glideActionRef.current) glideActionRef.current('round1');
                    }}
                    className="liquid-glass rounded-full px-4 py-1.5 text-xs text-[#FDE6B8] hover:text-white hover:scale-[1.03] cursor-pointer"
                  >
                    Scan Round 01
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (glideActionRef.current) glideActionRef.current('round2');
                    }}
                    className="liquid-glass rounded-full px-4 py-1.5 text-xs text-[#93C5FD] hover:text-white hover:scale-[1.03] cursor-pointer"
                  >
                    Scan Round 02
                  </button>
                </div>

                {SITE_CONFIG.pptTemplateUrl ? (
                  <a
                    href={SITE_CONFIG.pptTemplateUrl}
                    className="liquid-glass liquid-glass-primary rounded-full px-4 py-1.5 text-xs uppercase tracking-[0.14em] text-white inline-flex items-center gap-2 hover:scale-[1.03]"
                  >
                    {renderDocIcon()}
                    <span>Download Official PPT Template</span>
                  </a>
                ) : (
                  <span className="liquid-glass rounded-full px-4 py-1.5 text-xs uppercase tracking-[0.14em] text-[#FDE6B8] inline-flex items-center gap-2 cursor-default">
                    {renderDocIcon()}
                    <span>{'Official PPT Template \u2022 Shared via Unstop & WhatsApp'}</span>
                  </span>
                )}
              </div>

              {/* Slim Single-Line Horizontal 3-Dot Progress Stepper */}
              <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-5 font-mono text-xs">
                {stepperItems.map((step, sIdx) => (
                  <React.Fragment key={step.num}>
                    <div className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={'w-2 h-2 rounded-full shrink-0 ' + step.dot}
                      />
                      <span className={step.color}>{`${step.num} ${step.label}`}</span>
                    </div>
                    {sIdx < stepperItems.length - 1 ? (
                      <span aria-hidden="true" className="text-[#93C5FD]/45">
                        {'\u2192'}
                      </span>
                    ) : null}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
