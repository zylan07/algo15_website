import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import RegisterButton from './RegisterButton';
import {
  HERO_BACKDROP_MOBILE_URL,
  HERO_BACKDROP_URL,
  MACRO_DESK_URL,
  SITE_CONFIG,
  isRegistrationLive,
} from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import {
  createVisibilityGate,
  observeProximity,
  observeResize,
} from '../utils/canvasLifecycle';
import { getCanvas2dDpr, getPerfProfile } from '../utils/perfProfile';

const HeroMeadowCanvas = lazy(() => import('./HeroMeadowCanvas'));
// =========================================================================
// LAYER 1: SPARSE BLINKING SKY STARS (UPPER 60% ONLY)
// =========================================================================
function SkyStarsCanvas({ hostRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hostEl = hostRef.current || canvas?.parentElement;
    if (!canvas || !hostEl) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = prefersReducedMotion();

    let dpr = getCanvas2dDpr();
    let width = 0;
    let height = 0;

    function resize() {
      dpr = getCanvas2dDpr();
      width = hostEl.clientWidth || window.innerWidth;
      height = Math.floor((hostEl.clientHeight || window.innerHeight) * 0.6);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();

    const starCount = 12;
    const stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: 0.06 + Math.random() * 0.88,
        y: 0.06 + Math.random() * 0.82,
        radius: 0.9 + Math.random() * 0.9,
        hue: Math.random() > 0.45 ? '220, 238, 255' : '255, 255, 255',
        phase: 'idle',
        progress: 0,
        nextTrigger: 1.0 + Math.random() * 4.5,
        duration: 1.6 + Math.random() * 1.1,
      });
    }

    let rafId = 0;
    let isActive = true;
    let lastTime = performance.now();
    let lastDrawTime = 0;

    function render(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }

      if (!reduced && lastDrawTime !== 0 && now - lastDrawTime < 42) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      lastDrawTime = now;

      ctx.clearRect(0, 0, width, height);

      let activeCount = 0;
      for (let k = 0; k < stars.length; k++) {
        if (stars[k].phase !== 'idle') activeCount++;
      }

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!reduced) {
          if (s.phase === 'idle') {
            s.nextTrigger -= dt;
            if (s.nextTrigger <= 0 && activeCount < 2) {
              s.phase = 'in';
              s.progress = 0;
              activeCount++;
            } else if (s.nextTrigger <= 0) {
              s.nextTrigger = 0.8 + Math.random() * 1.5;
            }
          } else if (s.phase === 'in') {
            s.progress += dt / (s.duration * 0.45);
            if (s.progress >= 1) {
              s.progress = 1;
              s.phase = 'out';
            }
          } else if (s.phase === 'out') {
            s.progress -= dt / (s.duration * 0.55);
            if (s.progress <= 0) {
              s.progress = 0;
              s.phase = 'idle';
              s.nextTrigger = 2.5 + Math.random() * 3.0;
            }
          }
        }

        const ease = s.progress * s.progress * (3 - 2 * s.progress);
        const a = reduced ? 0.18 : 0.06 + ease * 0.82;

        const sx = s.x * width;
        const sy = s.y * height;

        ctx.fillStyle = `rgba(${s.hue}, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
        ctx.fill();

        if (ease > 0.15 && !reduced) {
          const arm = (3.5 + s.radius * 2.2) * ease;
          ctx.strokeStyle = `rgba(${s.hue}, ${(ease * 0.65).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }

      if (!reduced && isActive) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    }

    const stopResize = observeResize(hostEl, () => {
      resize();
      if (reduced || !isActive) {
        const prev = isActive;
        isActive = true;
        render(performance.now());
        isActive = prev;
      }
    });

    const stopGate = createVisibilityGate(
      hostEl,
      (active) => {
        isActive = active;
        if (active) {
          lastTime = performance.now();
          if (reduced) {
            render(lastTime);
          } else if (rafId === 0) {
            rafId = requestAnimationFrame(render);
          }
        } else if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.01 }
    );

    if (reduced) {
      render(performance.now());
    }

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopResize();
    };
  }, [hostRef]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-[60%] z-[1] pointer-events-none"
      aria-hidden="true"
    />
  );
}

// =========================================================================
// LAYER 3: 2D FLOATING GOLDEN PETALS & WARM POLLEN MOTES
// =========================================================================
function PetalsCanvas({ registerHovered, hostRef }) {
  const canvasRef = useRef(null);
  const hoverRegisterRef = useRef(false);
  hoverRegisterRef.current = !!registerHovered;

  useEffect(() => {
    const canvas = canvasRef.current;
    const hostEl = hostRef.current || canvas?.parentElement;
    if (!canvas || !hostEl) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = prefersReducedMotion();
    const perf = getPerfProfile();

    let dpr = getCanvas2dDpr();
    let width = 0;
    let height = 0;
    let hostRect = hostEl.getBoundingClientRect();

    function resize() {
      dpr = getCanvas2dDpr();
      hostRect = hostEl.getBoundingClientRect();
      width = hostEl.clientWidth || window.innerWidth;
      height = hostEl.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();

    const gradients = [
      ['#d98218', '#ffe999'],
      ['#e8a832', '#fff4cc'],
      ['#c46b1a', '#ffd480'],
      ['#b88628', '#fff0b8'],
    ];
    const blurLevels = [0, 1.5, 4, 8];

    const sprites = [];
    for (let g = 0; g < gradients.length; g++) {
      const row = [];
      for (let b = 0; b < blurLevels.length; b++) {
        const sSize = 64;
        const off = document.createElement('canvas');
        off.width = sSize;
        off.height = sSize;
        const octx = off.getContext('2d');
        octx.save();
        if (blurLevels[b] > 0 && typeof octx.filter !== 'undefined') {
          octx.filter = `blur(${blurLevels[b]}px)`;
        }
        octx.translate(sSize * 0.5, sSize * 0.5);

        const grad = octx.createLinearGradient(0, 16, 0, -16);
        grad.addColorStop(0, gradients[g][0]);
        grad.addColorStop(1, gradients[g][1]);
        octx.fillStyle = grad;

        octx.beginPath();
        octx.moveTo(0, 14);
        octx.bezierCurveTo(-11, 6, -10, -8, -2.5, -14);
        octx.lineTo(0, -11.5);
        octx.lineTo(2.5, -14);
        octx.bezierCurveTo(10, -8, 11, 6, 0, 14);
        octx.closePath();
        octx.fill();
        octx.restore();
        row.push(off);
      }
      sprites.push(row);
    }

    const petalCount =
      perf.isMobile || perf.isLowPower
        ? Math.min(20, Math.max(12, Math.floor((width * height) / 36000)))
        : Math.min(52, Math.max(22, Math.floor((width * height) / 22000)));
    const petals = [];
    for (let i = 0; i < petalCount; i++) {
      const z = Math.random();
      const blurIdx = z < 0.25 ? 0 : z < 0.55 ? 1 : z < 0.82 ? 2 : 3;
      petals.push({
        x: Math.random() * width,
        y: height * (0.28 + Math.random() * 0.72),
        z,
        gradIdx: Math.floor(Math.random() * gradients.length),
        blurIdx,
        scale: 0.36 + z * 0.5,
        vx: 10 + Math.random() * 18,
        vy: -(6 + Math.random() * 14),
        swayFreq: 0.6 + Math.random() * 0.9,
        swayAmp: 12 + Math.random() * 20,
        flipSpeed: 1.0 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        rot: (Math.random() - 0.5) * 0.9,
      });
    }

    const moteCount = 14;
    const motes = [];
    for (let m = 0; m < moteCount; m++) {
      motes.push({
        x: width * (0.36 + Math.random() * 0.28),
        y: height * (0.58 + Math.random() * 0.36),
        radius: 1.5 + Math.random() * 1.5,
        vy: -(10 + Math.random() * 14),
        vx: (Math.random() - 0.5) * 6,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: 0.16 + Math.random() * 0.26,
      });
    }

    let mx = 0.5;
    let my = 0.5;
    let targetMx = 0.5;
    let targetMy = 0.5;
    let gustBoost = 0;

    function onPointerMove(ev) {
      targetMx = (ev.clientX - hostRect.left) / Math.max(1, hostRect.width);
      targetMy = (ev.clientY - hostRect.top) / Math.max(1, hostRect.height);
    }

    function onPointerLeave() {
      targetMx = 0.5;
      targetMy = 0.5;
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let isActive = true;

    function render(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!reduced) {
        elapsed += dt;
      }

      const petalPtrAlpha = 1 - Math.exp(-5.0 * dt);
      mx += (targetMx - mx) * petalPtrAlpha;
      my += (targetMy - my) * petalPtrAlpha;

      if (hoverRegisterRef.current && !reduced) {
        gustBoost = Math.min(1.0, gustBoost + dt * 2.5);
      } else {
        gustBoost = Math.max(0.0, gustBoost - dt * 3.0);
      }

      ctx.clearRect(0, 0, width, height);

      const repelX = -(mx - 0.5) * 55;
      const repelY = -(my - 0.5) * 30;

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        if (!reduced) {
          const speedMult = 1.0 + gustBoost * 1.4;
          p.x +=
            (p.vx * speedMult +
              Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp) *
            dt;
          p.y +=
            (p.vy * speedMult +
              Math.cos(elapsed * p.swayFreq * 0.7 + p.phase) * 6) *
            dt;

          if (p.x > width + 40) p.x = -40;
          if (p.x < -40) p.x = width + 40;
          if (p.y < -40) {
            p.y = height + 30;
            p.x = Math.random() * width;
          }
        }

        const px = p.x + repelX * (0.2 + p.z);
        const py = p.y + repelY * (0.2 + p.z);
        const flipScaleX =
          0.25 + 0.75 * Math.abs(Math.cos(elapsed * p.flipSpeed + p.phase));

        const skyFade =
          py < height * 0.45 ? Math.max(0.18, py / (height * 0.45)) : 1.0;

        // Clear center headline + spotlight zone so floating petals never obscure typography
        const zoneHalfW = Math.min(360, width * 0.44);
        const dxZone = Math.abs(px - width * 0.5);
        const maskX =
          dxZone < zoneHalfW
            ? Math.min(
                1,
                Math.max(0, (dxZone - zoneHalfW * 0.58) / (zoneHalfW * 0.42))
              )
            : 1.0;
        const zoneTop = height * 0.08;
        const zoneBot = height * 0.65;
        let maskY =
          py > zoneTop && py < zoneBot
            ? Math.min(py < zoneTop + 50 ? 1 - (py - zoneTop) / 50 : 0, 1)
            : 1.0;
        if (py > zoneTop + 50 && py < zoneBot - 50) maskY = 0.0;
        else if (py >= zoneBot - 50 && py < zoneBot)
          maskY = (py - (zoneBot - 50)) / 50;
        const centerMask = Math.max(maskX, maskY);
        let finalAlpha = Math.min(1.0, (0.38 + p.z * 0.36) * skyFade);
        finalAlpha = finalAlpha * (0.10 + 0.90 * centerMask);
        if (centerMask < 0.05) finalAlpha = Math.min(finalAlpha, 0.10);

        ctx.save();
        ctx.globalAlpha = finalAlpha;
        ctx.translate(px, py);
        ctx.rotate(p.rot + Math.sin(elapsed * 0.6 + p.phase) * 0.22);
        ctx.scale(p.scale * flipScaleX, p.scale);
        const sprite = sprites[p.gradIdx][p.blurIdx];
        ctx.drawImage(sprite, -32, -32);
        ctx.restore();
      }

      for (let m = 0; m < motes.length; m++) {
        const mt = motes[m];
        if (!reduced) {
          mt.y += mt.vy * dt;
          mt.x += (mt.vx + Math.sin(elapsed * 0.9 + mt.phase) * 8) * dt;
          if (mt.y < height * 0.4) {
            mt.y = height * (0.72 + Math.random() * 0.22);
            mt.x = width * (0.36 + Math.random() * 0.28);
          }
        }

        const heightFade = Math.max(
          0,
          Math.min(1, (mt.y - height * 0.42) / (height * 0.2))
        );
        const twinkle = 0.75 + 0.25 * Math.sin(elapsed * 1.8 + mt.phase);
        const mAlpha = mt.baseAlpha * heightFade * twinkle;
        if (mAlpha > 0.01) {
          const mxPos = mt.x + repelX * 0.35;
          const myPos = mt.y + repelY * 0.35;
          const mg = ctx.createRadialGradient(
            mxPos,
            myPos,
            0,
            mxPos,
            myPos,
            mt.radius * 3.2
          );
          mg.addColorStop(0, `rgba(255, 224, 153, ${mAlpha.toFixed(3)})`);
          mg.addColorStop(
            0.45,
            `rgba(255, 210, 125, ${(mAlpha * 0.4).toFixed(3)})`
          );
          mg.addColorStop(1, 'rgba(255, 210, 125, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mxPos, myPos, mt.radius * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduced && isActive) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    }

    const stopResize = observeResize(hostEl, () => {
      resize();
      if (reduced) render(performance.now());
    });

    const stopGate = createVisibilityGate(
      hostEl,
      (active) => {
        isActive = active;
        if (active) {
          hostRect = hostEl.getBoundingClientRect();
          lastTime = performance.now();
          if (reduced) {
            render(lastTime);
          } else if (rafId === 0) {
            rafId = requestAnimationFrame(render);
          }
        } else if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.01 }
    );

    if (reduced) {
      render(performance.now());
    }

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopResize();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [hostRef]);

  return (
    <canvas
      id="petals"
      ref={canvasRef}
      className="absolute inset-0 z-[3] pointer-events-none"
      aria-hidden="true"
    />
  );
}

// =========================================================================
// LIVING DESK COUNTDOWN INSTRUMENT (PINNED CAMERA ZOOM + REDUCED FALLBACK)
// =========================================================================
function useCountdownRemaining() {
  function calcRemaining() {
    const targetMs = new Date(SITE_CONFIG.countdownTargetISO).getTime();
    const diff = targetMs - Date.now();
    if (isNaN(diff) || diff <= 0) {
      return {
        days: '00',
        hours: '00',
        minutes: '00',
        seconds: '00',
        closed: true,
      };
    }
    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    function pad(n) {
      return n < 10 ? `0${n}` : String(n);
    }
    return {
      days: pad(d),
      hours: pad(h),
      minutes: pad(m),
      seconds: pad(s),
      closed: false,
    };
  }

  const [timeLeft, setTimeLeft] = useState(calcRemaining);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calcRemaining());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  return timeLeft;
}

function DeskCountdownInstrument({
  timerRef,
  chassisRef,
  shadowBaseRef,
  headerRef,
  footerRef,
}) {
  const timeLeft = useCountdownRemaining();
  const chambers = [
    { val: timeLeft.days, label: 'DAYS', gold: false },
    { val: timeLeft.hours, label: 'HRS', gold: false },
    { val: timeLeft.minutes, label: 'MIN', gold: false },
    { val: timeLeft.seconds, label: 'SEC', gold: true },
  ];

  return (
    <div
      ref={timerRef}
      className="absolute z-20 w-[92vw] sm:w-[90vw] max-w-[680px] will-change-transform"
      style={{
        left: `${SITE_CONFIG.deskAnchorX}%`,
        top: `${SITE_CONFIG.deskAnchorY}%`,
        transformOrigin: 'center bottom',
        transform:
          'translate3d(-50%, -100%, 0) perspective(900px) rotateX(7deg) rotateY(-15deg) rotateZ(0.3deg) scale(0.068)',
        '--clock-cell-bg': 'rgba(22, 13, 7, 0.88)',
        '--clock-cell-border': 'rgba(245, 183, 89, 0.22)',
        '--clock-digit-col': '#F5B759',
        '--clock-sec-col': '#FFD58A',
        '--clock-colon-col': 'rgba(245, 183, 89, 0.55)',
        '--clock-label-col': '#E6C28A',
      }}
    >
      {/* Floating Header above chassis (out of flow so bottom edge aligns strictly with surface anchor) */}
      <div
        ref={headerRef}
        className="pointer-events-none absolute left-0 right-0 bottom-full text-center mb-3.5 sm:mb-6"
        style={{ opacity: 0 }}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[#05111D]/88 border border-[#FFD68C]/40 shadow-[0_6px_20px_rgba(0,0,0,0.45)]">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#FFBE55] countdown-dot-pulse"
          />
          <span
            className="text-xs uppercase text-[#FDE6B8] font-medium"
            style={{ letterSpacing: '0.15em' }}
          >
            {timeLeft.closed
              ? 'REGISTRATIONS CLOSED'
              : isRegistrationLive()
                ? 'REGISTRATIONS OPEN \u2022 CLOSES FEB 12, 2027'
                : 'REGISTRATION OPENS SOON \u2022 CLOSES FEB 12, 2027'}
          </span>
        </div>
        <h2
          className="text-2xl sm:text-4xl lg:text-5xl text-white mt-2.5 sm:mt-3.5 leading-tight font-normal sky-text-shadow"
          style={{ fontFamily: "'Instrument Serif', serif" }}
        >
          Registration closes{' '}
          <em className="not-italic text-[#FDE6B8]">Feb 12, 11:59 PM IST</em>
        </h2>
      </div>

      {/* Main Instrument Chassis */}
      <div
        ref={chassisRef}
        className="relative z-10 rounded-2xl sm:rounded-3xl px-3 py-4 sm:px-8 sm:py-7"
        style={{
          background:
            'linear-gradient(95deg, #2d1d11 0%, #19110b 55%, #0e0a07 100%)',
          backdropFilter: 'none',
          WebkitBackdropFilter: 'none',
          borderTop: '1px solid rgba(255, 198, 108, 0.34)',
          borderRight: '1px solid rgba(10, 6, 3, 0.92)',
          borderBottom: '1px solid rgba(10, 6, 3, 0.95)',
          borderLeft: '2px solid rgba(255, 204, 120, 0.78)',
          boxShadow:
            'inset 20px 6px 26px rgba(255, 200, 110, 0.52), -14px 0 28px rgba(255, 184, 72, 0.28), 0 18px 42px rgba(14, 7, 2, 0.88)',
          filter: 'blur(5px) contrast(0.92) saturate(0.9) brightness(0.88)',
          opacity: 0.94,
        }}
      >
        <div className="grid grid-cols-4 sm:flex sm:items-center sm:justify-center gap-1.5 sm:gap-3.5">
          {chambers.map((ch, idx) => (
            <React.Fragment key={ch.label}>
              {idx > 0 ? (
                <span
                  aria-hidden="true"
                  className="hidden sm:flex items-center justify-center text-3xl pb-5 font-light select-none"
                  style={{ color: 'var(--clock-colon-col)' }}
                >
                  :
                </span>
              ) : null}
              <div
                className="rounded-xl sm:rounded-2xl px-1.5 py-3 sm:px-5 sm:py-5 sm:min-w-[120px] text-center"
                style={{
                  background: 'var(--clock-cell-bg)',
                  border: '1px solid var(--clock-cell-border)',
                  boxShadow: 'inset 0 1px 1px rgba(255, 220, 165, 0.14)',
                }}
              >
                <div
                  className="tabular-nums text-2xl sm:text-4xl lg:text-5xl leading-none font-normal"
                  style={{
                    fontFamily: "'Instrument Serif', serif",
                    color: ch.gold
                      ? 'var(--clock-sec-col)'
                      : 'var(--clock-digit-col)',
                    textShadow: ch.gold
                      ? '0 0 12px rgba(255, 195, 96, 0.42)'
                      : '0 1px 10px rgba(245, 183, 89, 0.30)',
                  }}
                >
                  {ch.val}
                </div>
                <div
                  className="text-xs uppercase tracking-[0.18em] mt-1.5 sm:mt-2.5"
                  style={{ color: 'var(--clock-label-col)' }}
                >
                  {ch.label}
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Grounded Physical Contact Shadow & Subtle Warm Book Bounce directly beneath bottom seam */}
      <div
        ref={shadowBaseRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-[22px] w-[116%] h-[44px]"
        style={{ opacity: 1 }}
      >
        <div
          className="absolute inset-x-0 top-0 h-[34px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(14, 7, 2, 0.88) 0%, rgba(14, 7, 2, 0.58) 54%, transparent 86%)',
            filter: 'blur(18px)',
          }}
        />
        <div
          className="absolute left-[10%] right-[14%] bottom-0 h-[24px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at 32% 50%, rgba(255, 178, 72, 0.20) 0%, rgba(255, 160, 56, 0.08) 55%, transparent 85%)',
            filter: 'blur(12px)',
          }}
        />
      </div>

      {/* Floating Footer below chassis (out of flow) */}
      <div
        ref={footerRef}
        className="absolute left-0 right-0 top-full mt-4 sm:mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 px-2"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        <p className="rounded-full bg-[#001220]/85 border border-[#93C5FD]/25 px-4 py-2 text-sm text-white shadow-[0_8px_24px_rgba(0,8,18,0.65)] text-center sm:text-left">
          {'Round 1 online Feb 13\u201314 \u2022 \u20b9150/person (\u20b9300\u2013\u20b9600/team)'}
        </p>
        <RegisterButton className="liquid-glass liquid-glass-primary rounded-full px-8 min-h-[44px] sm:min-h-0 sm:py-2.5 text-sm font-medium text-white hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center shrink-0" />
      </div>
    </div>
  );
}

export function ReducedMotionCountdownSection() {
  const timeLeft = useCountdownRemaining();
  const chambers = [
    { val: timeLeft.days, label: 'DAYS', gold: false },
    { val: timeLeft.hours, label: 'HRS', gold: false },
    { val: timeLeft.minutes, label: 'MIN', gold: false },
    { val: timeLeft.seconds, label: 'SEC', gold: true },
  ];

  return (
    <section
      id="countdown"
      className="relative z-20 pt-16 sm:pt-20 pb-6 px-3 sm:px-5 bg-[#001220]"
    >
      <div className="max-w-[1380px] mx-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 px-6 py-8 sm:px-12 sm:py-10 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 lg:gap-10">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#041B2E] border border-amber-200/30">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-[#FFBE55]"
              />
              <span
                className="text-xs uppercase text-[#FDE6B8] font-medium"
                style={{ letterSpacing: '0.16em' }}
              >
                {timeLeft.closed
                  ? 'REGISTRATIONS CLOSED'
                  : isRegistrationLive()
                    ? 'REGISTRATIONS OPEN \u2022 CLOSES FEB 12, 2027'
                    : 'REGISTRATION OPENS SOON \u2022 CLOSES FEB 12, 2027'}
              </span>
            </div>
            <h2
              className="text-3xl sm:text-4xl text-white mt-4 leading-tight font-normal"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Registration closes{' '}
              <em className="not-italic text-[#C8DCEF]">Feb 12, 11:59 PM IST</em>
            </h2>
            <p className="text-sm text-[#C8DCEF] mt-2">
              {'Round 1 online Feb 13\u201314 \u2022 \u20b9150/person (\u20b9300\u2013\u20b9600/team)'}
            </p>
            <div className="mt-4">
              <RegisterButton className="liquid-glass liquid-glass-primary rounded-full px-7 min-h-[44px] text-sm font-medium text-white hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center" />
            </div>
          </div>
          <div className="grid grid-cols-4 sm:flex sm:items-center gap-2 sm:gap-3 w-full lg:w-auto">
            {chambers.map((ch, idx) => (
              <React.Fragment key={ch.label}>
                {idx > 0 ? (
                  <span
                    aria-hidden="true"
                    className="hidden sm:flex items-center justify-center text-2xl text-[#93C5FD]/45 pb-4 font-light select-none"
                  >
                    :
                  </span>
                ) : null}
                <div className="rounded-2xl bg-[#031829]/90 border border-[#93C5FD]/25 px-2 py-3.5 sm:px-6 sm:py-5 sm:min-w-[96px] text-center">
                  <div
                    className={
                      'tabular-nums text-2xl sm:text-5xl leading-none font-normal ' +
                      (ch.gold ? 'text-[#FFBE55]' : 'text-[#FDE6B8]')
                    }
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    {ch.val}
                  </div>
                  <div className="text-xs uppercase tracking-[0.18em] text-[#93C5FD] mt-1.5">
                    {ch.label}
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HeroCountdownSection({
  isReady,
  entranceDone,
  canvasesReady,
  reducedMotion,
}) {
  const [registerHovered, setRegisterHovered] = useState(false);
  const [macroDeskReady, setMacroDeskReady] = useState(false);
  const [meadowNear, setMeadowNear] = useState(false);
  const [isMobileBackdrop, setIsMobileBackdrop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 767 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileBackdrop(mq.matches);
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync);
    else if (mq.addListener) mq.addListener(sync);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', sync);
      else if (mq.removeListener) mq.removeListener(sync);
    };
  }, []);

  const sectionRef = useRef(null);
  const cardStageRef = useRef(null);
  const backdropRef = useRef(null);
  const heroFloatGroupRef = useRef(null);
  const wideStageRef = useRef(null);
  const macroDeskRef = useRef(null);
  const heroUiRef = useRef(null);
  const deskTimerRef = useRef(null);
  const timerChassisRef = useRef(null);
  const timerShadowBaseRef = useRef(null);
  const timerHeaderRef = useRef(null);
  const timerFooterRef = useRef(null);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const anchorRef = useRef({
    x: SITE_CONFIG.deskAnchorX,
    y: SITE_CONFIG.deskAnchorY,
    restScale: 0.068,
    restRotX: 7,
    restRotY: -15,
    restRotZ: 0.3,
  });
  const timerTransformRef = useRef({
    rotX: 7,
    rotY: -15,
    rotZ: 0.3,
    scale: 0.068,
    ease: 0,
  });
  const applyScrollRef = useRef(null);

  useEffect(() => {
    if (!canvasesReady) return undefined;
    const host = cardStageRef.current;
    if (!host) return undefined;
    let idleId = 0;
    let timerId = 0;
    const stopProx = observeProximity(
      host,
      () => {
        if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
          idleId = window.requestIdleCallback(
            () => setMeadowNear(true),
            { timeout: 650 }
          );
        } else {
          timerId = setTimeout(() => setMeadowNear(true), 220);
        }
      },
      '150px 0px'
    );
    return () => {
      stopProx();
      if (idleId && window.cancelIdleCallback) window.cancelIdleCallback(idleId);
      if (timerId) clearTimeout(timerId);
    };
  }, [canvasesReady]);

  useEffect(() => {
    if (!canvasesReady || reducedMotion || macroDeskReady) return undefined;
    const t = setTimeout(() => setMacroDeskReady(true), 2200);
    return () => clearTimeout(t);
  }, [canvasesReady, reducedMotion, macroDeskReady]);

  function syncDeskTimerTransform() {
    if (!deskTimerRef.current) return;
    const st = timerTransformRef.current;
    const px = parallaxRef.current.x * 1.035 * (1 - st.ease);
    const py = parallaxRef.current.y * 1.035 * (1 - st.ease);
    const translateYPct = -100 + 56 * st.ease;
    deskTimerRef.current.style.transform =
      `translate3d(calc(-50% + ${px.toFixed(2)}px), calc(${translateYPct.toFixed(2)}% + ${py.toFixed(2)}px), 0) ` +
      `perspective(900px) rotateX(${st.rotX.toFixed(2)}deg) rotateY(${st.rotY.toFixed(2)}deg) rotateZ(${st.rotZ.toFixed(2)}deg) scale(${st.scale.toFixed(4)})`;
  }

  // Exact object-cover coordinate projection locking the miniature desk clock flush atop the stacked books across all viewports
  useEffect(() => {
    const cardEl = cardStageRef.current;
    if (!cardEl) return undefined;

    function computeAnchor() {
      const bw = Math.max(1, cardEl.clientWidth);
      const bh = Math.max(1, cardEl.clientHeight);
      const imgW = 1920;
      const imgH = 1072;
      const backdropScale = 1.035;
      const coverScale = Math.max(bw / imgW, bh / imgH) * backdropScale;

      const u = SITE_CONFIG.deskAnchorX / 100;
      const v = SITE_CONFIG.deskAnchorY / 100;
      const ax = 50 + (((u - 0.5) * imgW * coverScale) / bw) * 100;
      const ay = 50 + (((v - 0.5) * imgH * coverScale) / bh) * 100;

      // Match miniature clock width cleanly to the flat top cover of the stack of books (3.78% of source width)
      const bookRenderW = 0.0378 * imgW * coverScale;
      const chassisW = deskTimerRef.current
        ? Math.max(200, deskTimerRef.current.offsetWidth || Math.min(680, bw * 0.9))
        : Math.min(680, bw * 0.9);
      const targetClockW = Math.min(60, Math.max(36, bookRenderW * 0.86));
      const restScale = targetClockW / chassisW;
      const isNarrow = bw < 768;

      anchorRef.current = {
        x: ax,
        y: ay,
        restScale,
        restRotX: isNarrow ? 5 : 7,
        restRotY: isNarrow ? -11 : -15,
        restRotZ: isNarrow ? 0.2 : 0.3,
      };

      if (wideStageRef.current) {
        wideStageRef.current.style.transformOrigin = `${ax.toFixed(2)}% ${ay.toFixed(2)}%`;
      }
      if (applyScrollRef.current) {
        applyScrollRef.current(window.scrollY || window.pageYOffset || 0);
      }
    }

    computeAnchor();
    const stopResize = observeResize(cardEl, computeAnchor);
    return () => stopResize();
  }, []);

  // Unified single-group rAF floating gated on visibility + reducedMotion
  useEffect(() => {
    const hostEl = cardStageRef.current;
    if (!entranceDone || reducedMotion || !hostEl) return undefined;

    let rafId = 0;
    let isActive = true;
    let startTime = null;

    function floatTick(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }
      if (startTime === null) startTime = now;
      const t = Math.max(0, (now - startTime) / 1000);
      const linearRamp = Math.min(1, t / 1.2);
      const ramp = 1 - Math.pow(1 - linearRamp, 3);

      if (heroFloatGroupRef.current) {
        const y = -Math.sin(t * 0.85) * 3.0 * ramp;
        heroFloatGroupRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }

      rafId = requestAnimationFrame(floatTick);
    }

    const stopGate = createVisibilityGate(hostEl, (active) => {
      isActive = active;
      if (active && rafId === 0) {
        rafId = requestAnimationFrame(floatTick);
      } else if (!active && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
    };
  }, [entranceDone, reducedMotion]);

  // Synchronized micro-parallax on Layer 0 backdrop gated on visibility
  useEffect(() => {
    const img = backdropRef.current;
    const hostEl = cardStageRef.current;
    if (!img || !hostEl || reducedMotion) return undefined;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;
    let isActive = true;
    let lastTime = performance.now();
    let vpW = Math.max(1, window.innerWidth);
    let vpH = Math.max(1, window.innerHeight);

    function onPointerMove(ev) {
      const nx = ev.clientX / vpW - 0.5;
      const ny = ev.clientY / vpH - 0.5;
      targetX = -nx * 10;
      targetY = -ny * 6;
    }

    function onPointerLeave() {
      targetX = 0;
      targetY = 0;
    }

    function tick(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const alpha = 1 - Math.exp(-3.8 * dt);
      curX += (targetX - curX) * alpha;
      curY += (targetY - curY) * alpha;
      img.style.transform = `scale(1.035) translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
      parallaxRef.current.x = curX;
      parallaxRef.current.y = curY;
      syncDeskTimerTransform();
      rafId = requestAnimationFrame(tick);
    }

    const stopGate = createVisibilityGate(hostEl, (active) => {
      isActive = active;
      if (active && rafId === 0) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!active && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });

    const stopVpResize = observeResize(hostEl, () => {
      vpW = Math.max(1, window.innerWidth);
      vpH = Math.max(1, window.innerHeight);
    });

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopVpResize();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [reducedMotion]);

  // Damped rAF Pinned Camera Zoom into Desk Countdown
  useEffect(() => {
    let targetSy = window.scrollY || window.pageYOffset || 0;
    let curSy = targetSy;
    let rafId = 0;

    function clamp(v, minVal, maxVal) {
      return Math.max(minVal, Math.min(maxVal, v));
    }

    function smoothstep(edge0, edge1, x) {
      const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    }

    function applyScrollState(syVal) {
      if (reducedMotion) return;
      const sy = Math.max(0, syVal);
      const vh = Math.max(1, window.innerHeight);
      const p = clamp(sy / (0.48 * vh), 0, 1);
      const anch = anchorRef.current;

      if (wideStageRef.current) {
        const wideScale = 1 + p * 2.45;
        const wideOp = 1 - smoothstep(0.54, 0.74, p);
        wideStageRef.current.style.transform = `scale(${wideScale.toFixed(4)})`;
        wideStageRef.current.style.opacity = wideOp.toFixed(3);
        wideStageRef.current.style.visibility =
          wideOp <= 0.005 ? 'hidden' : 'visible';
      }

      if (heroUiRef.current) {
        const uiY = -p * 95;
        const uiScale = 1 + p * 0.12;
        const uiOp = 1 - smoothstep(0.0, 0.34, p);
        heroUiRef.current.style.transform = `translate3d(0, ${uiY.toFixed(2)}px, 0) scale(${uiScale.toFixed(4)})`;
        heroUiRef.current.style.opacity = uiOp.toFixed(3);
        heroUiRef.current.style.pointerEvents = uiOp < 0.15 ? 'none' : 'auto';
      }

      if (macroDeskRef.current) {
        const macroOp = smoothstep(0.24, 0.58, p);
        const macroScale = 1.14 - 0.14 * smoothstep(0.25, 0.85, p);
        macroDeskRef.current.style.opacity = macroOp.toFixed(3);
        macroDeskRef.current.style.transform = `scale(${macroScale.toFixed(4)})`;
        macroDeskRef.current.style.visibility =
          macroOp <= 0.005 ? 'hidden' : 'visible';
      }

      if (deskTimerRef.current) {
        const ease = smoothstep(0, 0.76, p);
        const curX = anch.x + (50 - anch.x) * ease;
        const curY = anch.y + (52 - anch.y) * ease;
        const rotX = (1 - ease) * anch.restRotX;
        const rotY = (1 - ease) * anch.restRotY;
        const rotZ = (1 - ease) * anch.restRotZ;
        const timerScale = anch.restScale + ease * (1 - anch.restScale);

        deskTimerRef.current.style.left = `${curX.toFixed(3)}%`;
        deskTimerRef.current.style.top = `${curY.toFixed(3)}%`;
        timerTransformRef.current.rotX = rotX;
        timerTransformRef.current.rotY = rotY;
        timerTransformRef.current.rotZ = rotZ;
        timerTransformRef.current.scale = timerScale;
        timerTransformRef.current.ease = ease;
        syncDeskTimerTransform();

        const blend = smoothstep(0.05, 0.45, p);
        const lerp = (a, b) => a + (b - a) * blend;

        const cR = Math.round(lerp(22, 9));
        const cG = Math.round(lerp(13, 24));
        const cB = Math.round(lerp(7, 39));
        const cA = lerp(0.88, 0.85).toFixed(2);
        const cbA = lerp(0.22, 0.24).toFixed(2);
        deskTimerRef.current.style.setProperty(
          '--clock-cell-bg',
          `rgba(${cR}, ${cG}, ${cB}, ${cA})`
        );
        deskTimerRef.current.style.setProperty(
          '--clock-cell-border',
          `rgba(${Math.round(lerp(245, 255))}, ${Math.round(lerp(183, 214))}, ${Math.round(lerp(89, 140))}, ${cbA})`
        );
        deskTimerRef.current.style.setProperty(
          '--clock-digit-col',
          `rgb(${Math.round(lerp(245, 255))}, ${Math.round(lerp(183, 230))}, ${Math.round(lerp(89, 163))})`
        );
        deskTimerRef.current.style.setProperty(
          '--clock-sec-col',
          `rgb(255, ${Math.round(lerp(213, 190))}, ${Math.round(lerp(138, 85))})`
        );
        deskTimerRef.current.style.setProperty(
          '--clock-colon-col',
          `rgba(255, ${Math.round(lerp(183, 204))}, ${Math.round(lerp(89, 122))}, 0.55)`
        );
        deskTimerRef.current.style.setProperty(
          '--clock-label-col',
          `rgb(${Math.round(lerp(230, 253))}, ${Math.round(lerp(194, 230))}, ${Math.round(lerp(138, 184))})`
        );

        if (timerChassisRef.current) {
          const blurPx = (1 - blend) * 5.0;
          const contrastV = lerp(0.92, 1.0);
          const satV = lerp(0.9, 1.0);
          const brightV = lerp(0.88, 1.0);
          const opV = lerp(0.94, 1.0);

          if (blend >= 0.995) {
            timerChassisRef.current.style.filter = 'none';
            timerChassisRef.current.style.opacity = '1';
          } else {
            timerChassisRef.current.style.filter = `blur(${blurPx.toFixed(2)}px) contrast(${contrastV.toFixed(3)}) saturate(${satV.toFixed(3)}) brightness(${brightV.toFixed(3)})`;
            timerChassisRef.current.style.opacity = opV.toFixed(3);
          }

          const l0 = `rgba(${Math.round(lerp(45, 6))}, ${Math.round(lerp(29, 20))}, ${Math.round(lerp(17, 34))}, ${lerp(0.97, 0.88).toFixed(2)})`;
          const l1 = `rgba(${Math.round(lerp(25, 4))}, ${Math.round(lerp(17, 15))}, ${Math.round(lerp(11, 26))}, ${lerp(0.97, 0.86).toFixed(2)})`;
          const l2 = `rgba(${Math.round(lerp(14, 3))}, ${Math.round(lerp(10, 12))}, ${Math.round(lerp(7, 22))}, ${lerp(0.98, 0.88).toFixed(2)})`;
          timerChassisRef.current.style.background = `linear-gradient(95deg, ${l0} 0%, ${l1} 55%, ${l2} 100%)`;

          const blurBg = blend < 0.25 ? 'none' : 'blur(12px)';
          timerChassisRef.current.style.backdropFilter = blurBg;
          timerChassisRef.current.style.WebkitBackdropFilter = blurBg;

          if (blend < 0.5) {
            timerChassisRef.current.style.borderTop = '1px solid rgba(255, 198, 108, 0.34)';
            timerChassisRef.current.style.borderRight = '1px solid rgba(10, 6, 3, 0.92)';
            timerChassisRef.current.style.borderBottom = '1px solid rgba(10, 6, 3, 0.95)';
            timerChassisRef.current.style.borderLeft = '2px solid rgba(255, 204, 120, 0.78)';
            timerChassisRef.current.style.boxShadow =
              'inset 20px 6px 26px rgba(255, 200, 110, 0.52), -14px 0 28px rgba(255, 184, 72, 0.28), 0 18px 42px rgba(14, 7, 2, 0.88)';
          } else {
            const macBorder = '1.5px solid rgba(255, 214, 140, 0.42)';
            timerChassisRef.current.style.borderTop = macBorder;
            timerChassisRef.current.style.borderRight = macBorder;
            timerChassisRef.current.style.borderBottom = macBorder;
            timerChassisRef.current.style.borderLeft = macBorder;
            timerChassisRef.current.style.boxShadow =
              '0 24px 60px rgba(0, 8, 18, 0.78), 0 0 36px rgba(255, 186, 82, 0.16)';
          }
        }

        if (timerShadowBaseRef.current) {
          timerShadowBaseRef.current.style.opacity = Math.max(
            0,
            1 - ease
          ).toFixed(3);
        }
      }

      const detailsOp = smoothstep(0.48, 0.82, p);
      if (timerHeaderRef.current) {
        timerHeaderRef.current.style.opacity = detailsOp.toFixed(3);
      }
      if (timerFooterRef.current) {
        timerFooterRef.current.style.opacity = detailsOp.toFixed(3);
        timerFooterRef.current.style.pointerEvents =
          detailsOp < 0.25 ? 'none' : 'auto';
      }
    }

    let lastTickTime = performance.now();
    function scrollTick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTickTime) / 1000));
      lastTickTime = now;
      const diff = targetSy - curSy;
      if (Math.abs(diff) <= 0.08) {
        curSy = targetSy;
        applyScrollState(curSy);
        rafId = 0;
        return;
      }
      const alpha = 1 - Math.exp(-10.5 * dt);
      curSy += diff * alpha;
      applyScrollState(curSy);
      rafId = requestAnimationFrame(scrollTick);
    }

    function onScroll() {
      targetSy = window.scrollY || window.pageYOffset || 0;
      if (targetSy > 2) setMacroDeskReady(true);
      if (!reducedMotion && rafId === 0) {
        lastTickTime = performance.now();
        rafId = requestAnimationFrame(scrollTick);
      }
    }

    applyScrollRef.current = applyScrollState;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    if (!reducedMotion) {
      applyScrollState(curSy);
    }

    return () => {
      applyScrollRef.current = null;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  function handleHowItWorksClick(ev) {
    ev.preventDefault();
    const target = document.getElementById('format');
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }

  return (
    <>
      <section
        id="home"
        ref={sectionRef}
        className={
          reducedMotion
            ? 'relative h-[100svh] w-full overflow-hidden bg-[#001220]'
            : 'relative h-[148vh] w-full bg-[#001220]'
        }
      >
        {!reducedMotion ? (
          <div
            id="countdown"
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '48vh',
              left: 0,
              width: '1px',
              height: '1px',
              pointerEvents: 'none',
            }}
          />
        ) : null}

        <div
          className={
            (reducedMotion ? 'relative ' : 'sticky top-0 ') +
            'h-[100svh] w-full pt-[76px] pb-3 bg-[#001220] overflow-hidden'
          }
        >
          <div className="max-w-[1380px] w-full h-full mx-auto px-3 sm:px-5 flex flex-col">
            <div
              ref={cardStageRef}
              className="flex-1 min-h-0 rounded-[24px] sm:rounded-[30px] border border-[#93C5FD]/22 overflow-hidden relative bg-[#001220]"
            >
              {/* Plane A (z-0): Wide Hero Scene */}
              <div
                ref={wideStageRef}
                className="absolute inset-0 z-0 will-change-transform"
                style={{
                  transformOrigin: `${SITE_CONFIG.deskAnchorX}% ${SITE_CONFIG.deskAnchorY}%`,
                }}
              >
                <img
                  ref={backdropRef}
                  src={
                    isMobileBackdrop
                      ? HERO_BACKDROP_MOBILE_URL
                      : HERO_BACKDROP_URL
                  }
                  alt="Single builder seated at a glowing wooden desk inside a golden wildflower meadow beneath a deep twilight starry sky"
                  decoding="async"
                  loading="eager"
                  onError={(ev) => {
                    ev.currentTarget.style.opacity = '0';
                  }}
                  className="hero-backdrop-img absolute inset-0 z-0 w-full h-full object-cover object-center will-change-transform pointer-events-none select-none transition-opacity duration-300"
                />

                <SkyStarsCanvas hostRef={cardStageRef} />

                {canvasesReady && meadowNear ? (
                  <Suspense fallback={null}>
                    <HeroMeadowCanvas
                      registerHovered={registerHovered}
                      hostRef={cardStageRef}
                    />
                  </Suspense>
                ) : null}

                {canvasesReady ? (
                  <PetalsCanvas
                    registerHovered={registerHovered}
                    hostRef={cardStageRef}
                  />
                ) : null}
              </div>

              {/* Plane B (z-[5]): High-Resolution Macro Wooden Desk Scene */}
              {!reducedMotion ? (
                <div
                  ref={macroDeskRef}
                  aria-hidden="true"
                  className="absolute inset-0 z-[5] pointer-events-none will-change-transform bg-gradient-to-b from-[#04182B] to-[#001220]"
                  style={{
                    opacity: 0,
                    visibility: 'hidden',
                    transform: 'scale(1.14)',
                  }}
                >
                  {macroDeskReady ? (
                    <img
                      src={MACRO_DESK_URL}
                      alt=""
                      decoding="async"
                      onError={(ev) => {
                        ev.currentTarget.style.opacity = '0';
                      }}
                      className="w-full h-full object-cover object-center select-none"
                    />
                  ) : null}
                  <div
                    className="pointer-events-none absolute left-0 right-0 bottom-0 h-[18%]"
                    style={{
                      background:
                        'linear-gradient(to bottom, transparent 0%, #001220 100%)',
                    }}
                  />
                </div>
              ) : null}

              {/* Layer 4 (z-10): Centered Hero Content Stack */}
              <div
                ref={heroUiRef}
                className="ui relative z-10 flex flex-col min-h-full will-change-transform"
              >
                <main className="relative z-10 flex flex-col items-center text-center px-4 sm:px-6 pt-[clamp(48px,7.5svh,70px)] md:pt-[clamp(10px,2.1svh,24px)] pb-4">
                  <div
                    ref={heroFloatGroupRef}
                    className="flex flex-col items-center text-center w-full will-change-transform"
                  >
                    {/* 1. Edition Pill & Primary Headline */}
                    <div
                      className={
                        entranceDone
                          ? 'opacity-100 flex flex-col items-center'
                          : isReady
                            ? 'animate-fade-rise flex flex-col items-center'
                            : 'opacity-0 flex flex-col items-center'
                      }
                    >
                      <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#FDE6B8] border border-[#FDE6B8]/30 bg-[#041222]/45 rounded-full px-3.5 py-1 mb-2 sm:mb-2.5">
                        {'SOFTWARE EDITION \u2022 2027'}
                      </div>
                      <h1
                        className="leading-[0.9] tracking-[-2px] sm:tracking-[-2.46px] font-normal text-white hero-h1-shadow"
                        style={{
                          fontFamily: "'Instrument Serif', serif",
                          fontSize: 'clamp(44px, 6.2vw, 94px)',
                        }}
                      >
                        ALGO15
                      </h1>
                    </div>

                    {/* 2. Smaller Tagline */}
                    <div
                      className={
                        entranceDone
                          ? 'opacity-100'
                          : isReady
                            ? 'animate-fade-rise-h2'
                            : 'opacity-0'
                      }
                    >
                      <h2
                        className="leading-[1.06] tracking-[-0.5px] max-w-3xl font-normal text-white sky-text-shadow mt-1.5 sm:mt-2"
                        style={{
                          fontFamily: "'Instrument Serif', serif",
                          fontSize: 'clamp(20px, 2.3vw, 32px)',
                        }}
                      >
                        Build software for{' '}
                        <em className="not-italic text-[#C8DCEF]">
                          real-world goals,
                        </em>{' '}
                        in 24 hours.
                      </h2>
                    </div>

                    {/* 3. Concise Scannable Event Summary */}
                    <div
                      className={
                        entranceDone
                          ? 'opacity-100'
                          : isReady
                            ? 'animate-fade-rise-delay'
                            : 'opacity-0'
                      }
                    >
                      <div className="text-[#EDF3F9] sky-text-shadow text-sm sm:text-base font-normal max-w-2xl mt-2 sm:mt-2.5 leading-snug space-y-1">
                        <p>
                          {'Online round Feb 13\u201314 \u2022 Finale Feb 25\u201326 \u2022 Teams of 2\u20134 \u2022 \u20b9150/person, finale free'}
                        </p>
                        <p className="text-[#C8DCEF]">
                          {'Same-college teams (inter-department allowed) \u2022 CSE, KPRIET, Coimbatore'}
                        </p>
                      </div>
                    </div>

                    {/* 4. Two Side-by-Side Action Buttons */}
                    <div
                      className={
                        (entranceDone
                          ? 'opacity-100 '
                          : isReady
                            ? 'animate-fade-rise-delay-2 '
                            : 'opacity-0 ') +
                        'mt-[clamp(10px,1.6svh,16px)] flex flex-wrap items-center justify-center gap-3 sm:gap-4'
                      }
                    >
                      <RegisterButton
                        onMouseEnter={() => setRegisterHovered(true)}
                        onMouseLeave={() => setRegisterHovered(false)}
                        className="liquid-glass liquid-glass-primary rounded-full px-7 sm:px-10 min-h-[44px] sm:py-2.5 text-sm sm:text-base text-white font-medium hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center whitespace-nowrap"
                      />
                      <a
                        href="#format"
                        onClick={handleHowItWorksClick}
                        className="liquid-glass liquid-glass-secondary rounded-full px-7 sm:px-10 min-h-[44px] sm:py-2.5 text-sm sm:text-base text-[#E6EFF8] hover:text-white sky-text-shadow hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center whitespace-nowrap"
                      >
                        How it works
                      </a>
                    </div>

                    {/* 5. High-Visibility Prize Pool Spotlight Card */}
                    <div
                      className={
                        (entranceDone
                          ? 'opacity-100 '
                          : isReady
                            ? 'animate-fade-rise-delay-3 '
                            : 'opacity-0 ') +
                        'mt-[clamp(10px,1.6svh,16px)] max-w-full'
                      }
                    >
                      <div className="prize-monolith rounded-2xl px-4 py-2 sm:px-7 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5 sm:gap-5">
                        <span className="prize-sheen-bar" aria-hidden="true" />
                        <span className="relative z-10 text-xs font-medium uppercase tracking-[0.16em] text-[#FDE6B8] whitespace-nowrap">
                          Prize pool
                        </span>
                        <span
                          className="relative z-10 hidden sm:inline-block w-px h-7 bg-amber-200/35 shrink-0"
                          aria-hidden="true"
                        />
                        <span
                          className="relative z-10 prize-gradient-text text-2xl sm:text-4xl lg:text-[40px] leading-none font-normal tabular-nums whitespace-nowrap"
                          style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                          {'\u20b930,000'}
                        </span>
                        <span className="relative z-10 text-sm font-medium text-[#F5F7FA] whitespace-nowrap">
                          Cash prize pool
                        </span>
                      </div>
                    </div>
                  </div>
                </main>
              </div>

              {/* Living Desk Countdown Timer (z-20) */}
              {!reducedMotion ? (
                <DeskCountdownInstrument
                  timerRef={deskTimerRef}
                  chassisRef={timerChassisRef}
                  shadowBaseRef={timerShadowBaseRef}
                  headerRef={timerHeaderRef}
                  footerRef={timerFooterRef}
                />
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {reducedMotion ? <ReducedMotionCountdownSection /> : null}
    </>
  );
}
