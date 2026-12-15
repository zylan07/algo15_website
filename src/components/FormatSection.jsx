import React, { useEffect, useRef } from 'react';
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

  const isRound1Highlighted =
    Date.now() < new Date(SITE_CONFIG.round1HighlightUntilISO).getTime();
  const cards = ['round1', 'round2', 'round1', 'round2'];

  useEffect(() => {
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
  }, []);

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

  function renderDetailCard(kind, idx) {
    const isR1 = kind === 'round1';
    const rows = isR1
      ? [
          {
            label: 'Pitch Deck (PPT):',
            desc: 'Explain your UN SDG problem, architecture, and impact using the official template.',
          },
          {
            label: 'Working Prototype:',
            desc: 'Build a functional MVP demonstrating core features (no slide-only entries).',
          },
          {
            label: 'Code & Video Proof:',
            desc: 'Submit your source repository link plus a short live demo walkthrough video.',
          },
          {
            label: 'Merit Shortlisting:',
            desc: 'Jury evaluates all entries; top squads qualify for the on-campus finale.',
          },
        ]
      : [
          {
            label: '24-Hour Live Build:',
            desc: 'Code, iterate, and refine your working solution across a 24-hour sprint.',
          },
          {
            label: 'Campus Facilities:',
            desc: 'High-speed Wi-Fi, dedicated power supply, and full food & refreshments provided on campus.',
          },
          {
            label: 'Mentor & Jury Pitch:',
            desc: 'Receive mentor guidance and present a live working demonstration to the judging panel.',
          },
          {
            label: 'Awards & Prize Pool:',
            desc: 'Top teams win merit honors and share the \u20b930,000 cash prize pool.',
          },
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
          ' rounded-[22px] p-3.5 sm:p-4 lg:p-[clamp(12px,1.7svh,18px)] flex flex-col justify-between overflow-hidden will-change-transform'
        }
      >
        <div className="min-h-0">
          <div
            className={
              'font-mono text-[10px] uppercase tracking-[0.16em] ' +
              (isR1 ? 'text-[#FFBE55]' : 'text-[#93C5FD]')
            }
          >
            {isR1
              ? 'ROUND 01 \u2022 WHAT HAPPENS & DELIVERABLES'
              : 'ROUND 02 \u2022 ON-CAMPUS FINALE EXPERIENCE'}
          </div>
          <div className="text-[10.5px] sm:text-[11px] text-[#C8DCEF] mt-0.5">
            {isR1
              ? 'Closes Feb 12, 2027 \u2022 Teams of 2\u20134 students'
              : '24 Hours Non-Stop \u2022 Feb 25\u201326, 2027 at KPRIET, Coimbatore'}
          </div>
          <div className="space-y-1 sm:space-y-1.5 mt-1.5 text-[10.5px] sm:text-[11.5px] leading-[1.28] text-[#E4EEF7]">
            {rows.map((r) => (
              <div key={r.label}>
                <strong
                  className={
                    'font-semibold ' +
                    (isR1 ? 'text-[#FDE6B8]' : 'text-[#93C5FD]') +
                    ' mr-1'
                  }
                >
                  {r.label}
                </strong>
                <span>{r.desc}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="pt-1.5 border-t border-white/12 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span
            className={
              'text-[11px] font-medium min-w-0 ' +
              (isR1 ? 'text-[#FDE6B8]' : 'text-[#93C5FD]')
            }
          >
            {isR1
              ? 'Entry Fee: \u20b9150 per participant'
              : 'Finale Entry: Free (\u20b90) for Qualifiers'}
          </span>
          <a
            href={SITE_CONFIG.unstopUrl}
            onPointerDown={(ev) => ev.stopPropagation()}
            className="liquid-glass liquid-glass-primary rounded-full px-3.5 min-h-[44px] md:min-h-0 md:py-1 text-[11px] font-medium text-white hover:scale-[1.03] shrink-0 inline-flex items-center justify-center"
          >
            {isR1 ? 'Register Team' : 'Register for Round 1'}
          </a>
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
          className="absolute top-0 left-0 rounded-[22px] bg-gradient-to-br from-[#072138] via-[#041526] to-[#0A141E] p-3.5 sm:p-4 lg:p-[clamp(12px,1.8svh,20px)] flex flex-col justify-between overflow-hidden will-change-transform"
          style={{
            border: isRound1Highlighted
              ? '1.5px solid rgba(255, 214, 140, 0.72)'
              : '1.5px solid rgba(255, 214, 140, 0.42)',
          }}
        >
          {isRound1Highlighted ? (
            <span className="prize-sheen-bar" aria-hidden="true" />
          ) : null}
          <div className="relative z-10 flex items-center justify-between gap-2 shrink-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#FDE6B8]">
              {'ROUND 01 \u2022 QUALIFIER STAGE'}
            </span>
            <span
              className={
                isRound1Highlighted
                  ? 'font-mono text-[9.5px] uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full bg-[#FFBE55]/18 border border-[#FFD68C]/55 text-[#FDE6B8] whitespace-nowrap'
                  : 'font-mono text-[10px] tracking-[0.14em] text-[#DCE8F4] whitespace-nowrap'
              }
            >
              {isRound1Highlighted
                ? 'ROUND 1 \u2022 OPEN TO ALL TEAMS'
                : 'FEB 13 \u2013 14, 2027'}
            </span>
          </div>
          <div className="relative z-10 my-auto py-1">
            <h3
              className="text-xl sm:text-2xl lg:text-[26px] text-white font-normal leading-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Online Prototype &amp; Deck Sprint
            </h3>
            <p className="text-[11px] sm:text-xs text-[#DCE8F4] leading-[1.34] mt-1.5">
              Participate remotely from anywhere. Submit your SDG solution deck,
              working prototype, and demo video online for merit evaluation.
            </p>
          </div>
          <div className="relative z-10 pt-2 border-t border-white/15 grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#FDE6B8]">
                DATES
              </div>
              <div className="text-xs sm:text-sm text-white font-medium mt-0.5">
                {'Feb 13\u201314, 2027'}
              </div>
            </div>
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#FDE6B8]">
                MODE
              </div>
              <div className="text-xs sm:text-sm text-white font-medium mt-0.5">
                100% Online
              </div>
            </div>
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#FDE6B8]">
                FEE
              </div>
              <div className="text-xs sm:text-sm text-[#FFE8A3] font-medium mt-0.5 tabular-nums">
                {'\u20b9150 / Head'}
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
        className="absolute top-0 left-0 rounded-[22px] bg-gradient-to-br from-[#082642] via-[#041628] to-[#020C17] border border-[#93C5FD]/40 p-3.5 sm:p-4 lg:p-[clamp(12px,1.8svh,20px)] flex flex-col justify-between overflow-hidden will-change-transform"
      >
        <div className="relative z-10 flex items-center justify-between gap-2 shrink-0">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#93C5FD]">
            {'ROUND 02 \u2022 CHAMPIONSHIP STAGE'}
          </span>
          <span className="font-mono text-[10px] tracking-[0.14em] text-[#DCE8F4] whitespace-nowrap">
            FINALIST SQUADS
          </span>
        </div>
        <div className="relative z-10 my-auto py-1">
          <h3
            className="text-xl sm:text-2xl lg:text-[26px] text-white font-normal leading-tight"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            24-Hour On-Campus Grand Finale
          </h3>
          <p className="text-[11px] sm:text-xs text-[#DCE8F4] leading-[1.34] mt-1.5">
            Shortlisted squads travel to KPRIET, Coimbatore for a non-stop
            24-hour overnight build, live mentoring, and final jury pitch.
          </p>
        </div>
        <div className="relative z-10 pt-2 border-t border-white/15 grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
          <div>
            <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#93C5FD]">
              DATES
            </div>
            <div className="text-xs sm:text-sm text-white font-medium mt-0.5">
              {'Feb 25\u201326, 2027'}
            </div>
          </div>
          <div>
            <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#93C5FD]">
              VENUE
            </div>
            <div className="text-xs sm:text-sm text-white font-medium mt-0.5">
              KPRIET, Coimbatore
            </div>
          </div>
          <div>
            <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#93C5FD]">
              FINALE FEE
            </div>
            <div className="text-xs sm:text-sm text-[#93C5FD] font-medium mt-0.5 tabular-nums">
              {'Free (\u20b90)'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const journeySteps = [
    {
      kicker: 'STEP 01 \u2022 BY FEB 12, 2027',
      title: 'Form a Squad & Register',
      desc: 'Enroll a team of 2\u20134 engineering students online at \u20b9150 per participant.',
      accent: 'text-[#FDE6B8]',
    },
    {
      kicker: 'STEP 02 \u2022 FEB 13\u201314, 2027',
      title: 'Compete in Round 1 Online',
      desc: 'Submit your SDG deck, working prototype, repo, and demo video for merit screening.',
      accent: 'text-[#FFBE55]',
    },
    {
      kicker: 'STEP 03 \u2022 FEB 25\u201326, 2027',
      title: 'Build at the 24-Hr Finale',
      desc: 'Shortlisted teams join free on campus at KPRIET, Coimbatore to compete for \u20b930,000.',
      accent: 'text-[#93C5FD]',
    },
  ];

  return (
    <section
      id="format"
      ref={sectionRef}
      className="relative z-20 pt-[76px] pb-3 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="lg:h-[calc(100svh-88px)] min-h-0 rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 py-3.5 sm:py-4 flex flex-col justify-between overflow-hidden relative">
          {/* 12-Column Editorial Header */}
          <div className="shrink-0 px-5 sm:px-10 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-8 items-end">
              <div className="lg:col-span-7">
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                  {'02 \u2022 TWO-STAGE SOFTWARE SPRINT'}
                </div>
                <h2
                  className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1"
                  style={{
                    fontFamily: "'Instrument Serif', serif",
                    fontSize: 'clamp(22px, 2.7vw, 38px)',
                  }}
                >
                  Two stages from{' '}
                  <em className="not-italic text-[#C8DCEF]">
                    concept to campus finale.
                  </em>
                </h2>
              </div>
              <div className="lg:col-span-5 lg:pb-0.5">
                <p className="text-[#B6C9DC] text-xs sm:text-sm leading-snug">
                  {
                    'Watch each stage pass through the live scanner\u2014or drag the belt manually to inspect Round 1 online deliverables and Round 2 on-campus finale rules.'
                  }
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  {SITE_CONFIG.pptTemplateUrl ? (
                    <a
                      href={SITE_CONFIG.pptTemplateUrl}
                      className="liquid-glass liquid-glass-primary rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-1.5 text-[11px] uppercase tracking-[0.16em] text-white inline-flex items-center gap-2 hover:scale-[1.03]"
                    >
                      {renderDocIcon()}
                      <span>Download Official PPT Template</span>
                    </a>
                  ) : (
                    <span className="liquid-glass rounded-full px-4 py-1 text-[10.5px] uppercase tracking-[0.15em] text-[#FDE6B8]/85 inline-flex items-center gap-2 cursor-default">
                      {renderDocIcon()}
                      <span>{'Official PPT Template \u2022 Releasing Soon'}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="w-full h-px bg-white/15 mt-2" aria-hidden="true" />
          </div>

          {/* Interactive Full-Bleed Format Scanner Belt */}
          <div
            ref={beltRef}
            className="lg:flex-1 min-h-[340px] lg:min-h-[225px] relative w-full select-none overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y mt-1.5"
          >
            {/* Floating Scanner Pill Badge */}
            <div className="absolute top-0.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-0.5 pointer-events-none">
              <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#9FB8CE]">
                STAGE FORMAT SCANNER
              </div>
              <div className="h-[22px] rounded-full overflow-hidden flex items-center font-mono text-[10px] shadow-[0_0_22px_rgba(255,190,85,0.35)]">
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
              className="absolute left-1/2 top-[38px] z-30 pointer-events-none"
              style={{ height: 'calc(100% - 42px)' }}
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
            <div className="format-codes-mask absolute left-0 right-0 top-[46px] bottom-0 z-10">
              {cards.map(renderDetailCard)}
            </div>

            {/* Layer 2 (Middle): Visual Stage Cards */}
            <div className="absolute left-0 right-0 top-[46px] bottom-0 z-20">
              {cards.map(renderVisualCard)}
            </div>

            {/* Layer 3 (Top): 2D Canvas Particle Dissolve & Ember Sparks */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="fx absolute left-0 top-[46px] z-[25] pointer-events-none"
            />
          </div>

          {/* Quick-Focus Controls Below Belt */}
          <div className="shrink-0 px-5 sm:px-10 mt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9FB8CE]">
            <span>Drag belt to scrub or hover to pause</span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (glideActionRef.current) glideActionRef.current('round1');
                }}
                className="liquid-glass rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-1 text-xs text-[#FDE6B8] hover:text-white hover:scale-[1.03] cursor-pointer"
              >
                Scan Round 01
              </button>
              <button
                type="button"
                onClick={() => {
                  if (glideActionRef.current) glideActionRef.current('round2');
                }}
                className="liquid-glass rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-1 text-xs text-[#93C5FD] hover:text-white hover:scale-[1.03] cursor-pointer"
              >
                Scan Round 02
              </button>
            </div>
          </div>

          {/* At-a-Glance 3-Step Participant Journey Strip */}
          <div className="shrink-0 px-5 sm:px-10 mt-1.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
              {journeySteps.map((step) => (
                <div
                  key={step.kicker}
                  className="rounded-2xl bg-[#041526]/80 border border-white/12 p-2.5 sm:p-3 flex flex-col justify-between"
                >
                  <div
                    className={
                      'font-mono text-[9.5px] uppercase tracking-[0.15em] ' +
                      step.accent
                    }
                  >
                    {step.kicker}
                  </div>
                  <h3
                    className="text-sm sm:text-base text-white font-normal leading-snug mt-0.5"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    {step.title}
                  </h3>
                  <p className="text-[11px] text-[#DCE8F4] leading-snug mt-0.5">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
