import React, { useEffect, useRef, useState } from 'react';
import { TIMELINE_BADGES, TIMELINE_EVENTS } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import { createVisibilityGate, observeResize } from '../utils/canvasLifecycle';
import { expDamp, getCanvas2dDpr } from '../utils/perfProfile';
import {
  isProgrammaticScrollBypassed,
  setProgrammaticScrollBypass,
} from '../utils/scrollBypass';

function renderTimelineEmblem(id, isGold) {
  const stroke = isGold ? '#FFBE55' : '#93C5FD';
  const common = {
    width: 34,
    height: 34,
    viewBox: '0 0 36 36',
    fill: 'none',
    stroke,
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };
  if (id === 0) {
    return (
      <svg {...common}>
        <circle cx={18} cy={10} r={3.5} />
        <circle cx={10} cy={25} r={3.5} />
        <circle cx={26} cy={25} r={3.5} />
        <line x1={16} y1={13} x2={11.8} y2={22} />
        <line x1={20} y1={13} x2={24.2} y2={22} />
        <line x1={13.5} y1={25} x2={22.5} y2={25} />
      </svg>
    );
  }
  if (id === 1) {
    return (
      <svg {...common}>
        <circle cx={18} cy={19} r={10} />
        <polyline points="18,13 18,19 22,21" />
        <path d="M13,9.5 L15,7 L21,7 L23,9.5" />
      </svg>
    );
  }
  if (id === 2) {
    return (
      <svg {...common}>
        <rect x={6} y={8} width={24} height={17} rx={2.5} />
        <line x1={18} y1={25} x2={18} y2={30} />
        <line x1={12} y1={30} x2={24} y2={30} />
        <polyline points="11,19 15,15 19,17 25,12" />
      </svg>
    );
  }
  if (id === 3) {
    return (
      <svg {...common}>
        <path d="M11,24 H25.5 A4.5,4.5 0 0 0 26,15.1 A6.5,6.5 0 0 0 13.5,12.5 A5,5 0 0 0 11,24 Z" />
        <line x1={18} y1={28} x2={18} y2={18} />
        <polyline points="14.5,21 18,17.5 21.5,21" />
      </svg>
    );
  }
  if (id === 4) {
    return (
      <svg {...common}>
        <polygon points="18,6 21.2,13.6 29.4,14.4 23.2,19.8 25,27.8 18,23.6 11,27.8 12.8,19.8 6.6,14.4 14.8,13.6" />
      </svg>
    );
  }
  if (id === 5) {
    return (
      <svg {...common}>
        <path d="M7,29 V15 A11,11 0 0 1 29,15 V29" />
        <path d="M13,29 V19 A5,5 0 0 1 23,19 V29" />
        <line x1={5} y1={29} x2={31} y2={29} />
      </svg>
    );
  }
  if (id === 6) {
    return (
      <svg {...common}>
        <circle cx={18} cy={18} r={3} />
        <circle cx={18} cy={18} r={7.5} strokeDasharray="3 3" />
        <circle cx={18} cy={18} r={12} />
        <line x1={18} y1={3} x2={18} y2={6} />
        <line x1={18} y1={30} x2={18} y2={33} />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M11,8 H25 V14 A7,7 0 0 1 11,14 Z" />
      <path d="M11,10 H7 V13 A4,4 0 0 0 11,16" />
      <path d="M25,10 H29 V13 A4,4 0 0 1 25,16" />
      <line x1={18} y1={21} x2={18} y2={27} />
      <line x1={12} y1={27} x2={24} y2={27} />
    </svg>
  );
}

export default function TimelineSection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const roadCanvasRef = useRef(null);
  const cardRefs = useRef([]);
  const needleRef = useRef(null);
  const reducedMotion = prefersReducedMotion();

  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    function onChange() {
      setIsMobileView(mq.matches);
    }
    onChange();
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);

  const CARD_SPACING = 6.0;
  const START_Z = 5.4;
  const MAX_TRAVEL_Z = (TIMELINE_EVENTS.length - 1) * CARD_SPACING + 1.2;

  const physRef = useRef({
    targetTravelZ: 0,
    travelZ: 0,
    lastReportedActive: 0,
    wheelGating: false,
    lastSyncedSy: -1,
    endSettledAt: 0,
    startSettledAt: 0,
  });

  function skipToPrizes() {
    setProgrammaticScrollBypass(1800);
    physRef.current.wheelGating = false;
    const target = document.getElementById('prizes');
    if (target) {
      const top = Math.max(
        0,
        target.getBoundingClientRect().top +
          (window.scrollY || window.pageYOffset || 0)
      );
      window.scrollTo({
        top,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
  }

  function jumpToMilestone(idx) {
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    if (!sectionEl || !stageEl || reducedMotion || isMobileView) {
      setActiveIdx(idx);
      return;
    }
    setProgrammaticScrollBypass(1000);
    physRef.current.wheelGating = false;
    physRef.current.endSettledAt = 0;
    physRef.current.startSettledAt = 0;
    const clamped = Math.max(0, Math.min(TIMELINE_EVENTS.length - 1, idx));
    const desiredTravelZ = Math.max(
      0,
      Math.min(MAX_TRAVEL_Z, clamped * CARD_SPACING + (clamped === 0 ? 0 : 0.8))
    );
    const p = desiredTravelZ / MAX_TRAVEL_Z;
    const sectionTop =
      sectionEl.getBoundingClientRect().top +
      (window.scrollY || window.pageYOffset || 0);
    const maxScroll = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
    const targetScrollY = sectionTop + p * maxScroll;
    window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
  }

  useEffect(() => {
    if (reducedMotion || isMobileView) return undefined;
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    const canvas = roadCanvasRef.current;
    if (!sectionEl || !stageEl || !canvas) return undefined;

    function clamp(v, minV, maxV) {
      return Math.max(minV, Math.min(maxV, v));
    }

    function smoothstep(e0, e1, x) {
      const t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    }

    // Pre-render 128x128 micro-grain asphalt noise pattern once at startup
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = 128;
    grainCanvas.height = 128;
    const gCtx = grainCanvas.getContext('2d');
    if (gCtx) {
      const imgData = gCtx.createImageData(128, 128);
      const data = imgData.data;
      let seed = 1337;
      for (let gi = 0; gi < data.length; gi += 4) {
        seed = (seed * 16807) % 2147483647;
        const v = seed & 255;
        data[gi] = v;
        data[gi + 1] = Math.min(255, v + 14);
        data[gi + 2] = Math.min(255, v + 28);
        data[gi + 3] = 255;
      }
      gCtx.putImageData(imgData, 0, 0);
    }

    const ctx = canvas.getContext('2d');
    const grainPat = ctx ? ctx.createPattern(grainCanvas, 'repeat') : null;

    // Pre-generate 18 deterministic pinpoint stars above the horizon
    const stars = [];
    for (let si = 0; si < 18; si++) {
      stars.push({
        nx: (si * 0.6180339887) % 1,
        ny: 0.04 + ((si * 0.381966) % 0.16),
        r: 0.7 + (si % 3) * 0.35,
        a: 0.22 + (si % 4) * 0.06,
      });
    }

    let stageW = stageEl.clientWidth || 1280;
    let stageH = stageEl.clientHeight || 720;
    let dpr = getCanvas2dDpr();
    let cachedSectionTop = 0;
    let cachedMaxScroll = 1;

    function syncBounds() {
      stageW = stageEl.clientWidth || 1280;
      stageH = stageEl.clientHeight || 720;
      dpr = getCanvas2dDpr();
      canvas.width = Math.round(stageW * dpr);
      canvas.height = Math.round(stageH * dpr);
      const sy = window.scrollY || window.pageYOffset || 0;
      cachedSectionTop = sectionEl.getBoundingClientRect().top + sy;
      cachedMaxScroll = Math.max(
        1,
        sectionEl.offsetHeight - window.innerHeight
      );
    }
    syncBounds();
    const stopBodyResize = observeResize(document.body, syncBounds);

    // Exact Straight 1-Point Perspective Projection (Zero Left/Right Curve)
    function projectRoadPoint(worldX, relZ) {
      const horizonY = stageH * 0.22;
      const camY = 2.48;
      const focal = Math.min(stageW * 0.68, stageH * 0.82);
      const centerX = stageW * 0.5;
      const scale = focal / Math.max(0.45, relZ);
      const screenX = centerX + worldX * scale;
      const screenY = horizonY + camY * scale;
      return { x: screenX, y: screenY, scale };
    }

    let lastExternalSy = window.scrollY || window.pageYOffset || 0;
    function updateScrollTarget() {
      const sy = window.scrollY || window.pageYOffset || 0;
      const st = physRef.current;
      if (Math.abs(sy - st.lastSyncedSy) < 1.5) return;
      const jumpDist = Math.abs(sy - lastExternalSy);
      lastExternalSy = sy;
      syncBounds();
      st.wheelGating = false;
      st.endSettledAt = 0;
      st.startSettledAt = 0;
      const p = clamp((sy - cachedSectionTop) / cachedMaxScroll, 0, 1);
      st.targetTravelZ = p * MAX_TRAVEL_Z;
      if (
        isProgrammaticScrollBypassed() ||
        jumpDist > Math.max(420, window.innerHeight * 0.7)
      ) {
        st.travelZ = st.targetTravelZ;
      }
    }
    updateScrollTarget();

    function applyGatedRoadDelta(deltaPx) {
      const st = physRef.current;
      st.wheelGating = true;
      const stepP = clamp(deltaPx / 1000, -0.16, 0.16);
      const curTgtP = st.targetTravelZ / MAX_TRAVEL_Z;
      const nextTgtP = clamp(curTgtP + stepP, 0, 1);
      if (stepP > 0) st.startSettledAt = 0;
      if (stepP < 0) st.endSettledAt = 0;
      st.targetTravelZ = nextTgtP * MAX_TRAVEL_Z;
    }

    function onWindowWheel(ev) {
      if (reducedMotion || isMobileView || isProgrammaticScrollBypassed()) {
        return;
      }
      if (ev.target && ev.target.closest && ev.target.closest('[role="dialog"]')) {
        return;
      }

      let dx = ev.deltaX;
      let dy = ev.deltaY;
      if (ev.deltaMode === 1) {
        dx *= 32;
        dy *= 32;
      } else if (ev.deltaMode === 2) {
        dx *= window.innerHeight;
        dy *= window.innerHeight;
      }
      if (dy === 0 || Math.abs(dy) < Math.abs(dx)) return;

      syncBounds();
      const sectionBottom = cachedSectionTop + cachedMaxScroll;
      const sy = window.scrollY || window.pageYOffset || 0;
      const st = physRef.current;

      // Prevent rapid downward wheel flicks from skipping entry into Milestone 01
      if (
        dy > 0 &&
        sy < cachedSectionTop - 0.5 &&
        sy + dy > cachedSectionTop + 1 &&
        cachedSectionTop - sy <= Math.max(240, dy * 1.25)
      ) {
        ev.preventDefault();
        st.wheelGating = true;
        st.targetTravelZ = 0;
        st.travelZ = 0;
        st.endSettledAt = 0;
        st.startSettledAt = 0;
        st.lastSyncedSy = cachedSectionTop;
        lastExternalSy = cachedSectionTop;
        window.scrollTo({ top: cachedSectionTop, behavior: 'instant' });
        return;
      }

      // Prevent rapid upward wheel flicks from skipping entry back onto Milestone 08
      if (
        dy < 0 &&
        sy > sectionBottom + 0.5 &&
        sy + dy < sectionBottom - 1 &&
        sy - sectionBottom <= Math.max(240, Math.abs(dy) * 1.25)
      ) {
        ev.preventDefault();
        st.wheelGating = true;
        st.targetTravelZ = MAX_TRAVEL_Z;
        st.travelZ = MAX_TRAVEL_Z;
        st.endSettledAt = 0;
        st.startSettledAt = 0;
        st.lastSyncedSy = sectionBottom;
        window.scrollTo({ top: sectionBottom, behavior: 'instant' });
        return;
      }

      const inPinnedZone =
        sy >= cachedSectionTop - 2 && sy <= sectionBottom + 2;
      if (!inPinnedZone) return;

      const curP = st.travelZ / MAX_TRAVEL_Z;
      const tgtP = st.targetTravelZ / MAX_TRAVEL_Z;
      const now = performance.now();

      if (dy > 0) {
        if (tgtP >= 0.995 || curP >= 0.985) {
          st.wheelGating = false;
          return;
        }
        ev.preventDefault();
        applyGatedRoadDelta(dy);
      } else {
        if (tgtP <= 0.005 || curP <= 0.015) {
          st.wheelGating = false;
          return;
        }
        ev.preventDefault();
        applyGatedRoadDelta(dy);
      }
    }

    let touchStartX = 0;
    let touchStartY = 0;
    let lastTouchY = 0;
    let touchAxis = null;

    function onWindowTouchStart(ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      touchStartX = ev.touches[0].clientX;
      touchStartY = ev.touches[0].clientY;
      lastTouchY = touchStartY;
      touchAxis = null;
    }

    function onWindowTouchMove(ev) {
      if (
        reducedMotion ||
        isMobileView ||
        isProgrammaticScrollBypassed() ||
        !ev.touches ||
        ev.touches.length !== 1
      ) {
        return;
      }
      if (ev.target && ev.target.closest && ev.target.closest('[role="dialog"]')) {
        return;
      }
      const curX = ev.touches[0].clientX;
      const curY = ev.touches[0].clientY;
      if (touchAxis === null) {
        const adx = Math.abs(curX - touchStartX);
        const ady = Math.abs(curY - touchStartY);
        if (adx > 8 || ady > 8) {
          touchAxis = ady >= adx ? 'v' : 'h';
        }
      }
      if (touchAxis !== 'v') {
        lastTouchY = curY;
        return;
      }

      syncBounds();
      const sectionBottom = cachedSectionTop + cachedMaxScroll;
      const sy = window.scrollY || window.pageYOffset || 0;
      const inPinnedZone =
        sy >= cachedSectionTop - 2 && sy <= sectionBottom + 2;
      if (!inPinnedZone) {
        lastTouchY = curY;
        return;
      }

      const dy = lastTouchY - curY;
      lastTouchY = curY;
      if (Math.abs(dy) < 0.5) return;

      const st = physRef.current;
      const curP = st.travelZ / MAX_TRAVEL_Z;
      const tgtP = st.targetTravelZ / MAX_TRAVEL_Z;
      const now = performance.now();

      if (dy > 0) {
        if (tgtP >= 0.995 || curP >= 0.985) {
          st.wheelGating = false;
          return;
        }
        if (ev.cancelable) ev.preventDefault();
        applyGatedRoadDelta(dy * 1.45);
      } else {
        if (tgtP <= 0.005 || curP <= 0.015) {
          st.wheelGating = false;
          return;
        }
        if (ev.cancelable) ev.preventDefault();
        applyGatedRoadDelta(dy * 1.45);
      }
    }

    function onWindowTouchEnd() {
      touchAxis = null;
    }

    function onTimelineResize() {
      syncBounds();
      updateScrollTarget();
      renderFrame(performance.now());
    }

    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('wheel', onWindowWheel, { passive: false });
    window.addEventListener('touchstart', onWindowTouchStart, { passive: true });
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('touchend', onWindowTouchEnd, { passive: true });
    const stopResize = observeResize(stageEl, onTimelineResize);

    let lastFrameTime = performance.now();
    function renderFrame(now = performance.now()) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      const st = physRef.current;
      st.travelZ += (st.targetTravelZ - st.travelZ) * expDamp(8.5, dt);
      if (Math.abs(st.targetTravelZ - st.travelZ) < 0.0008) {
        st.travelZ = st.targetTravelZ;
      }

      const curP = clamp(st.travelZ / MAX_TRAVEL_Z, 0, 1);
      const tgtP = clamp(st.targetTravelZ / MAX_TRAVEL_Z, 0, 1);
      if (curP >= 0.99 && tgtP >= 0.995) {
        if (st.endSettledAt === 0) st.endSettledAt = now;
      } else {
        st.endSettledAt = 0;
      }
      if (curP <= 0.01 && tgtP <= 0.005) {
        if (st.startSettledAt === 0) st.startSettledAt = now;
      } else {
        st.startSettledAt = 0;
      }

      if (st.wheelGating && !isProgrammaticScrollBypassed()) {
        const desiredSy = cachedSectionTop + curP * cachedMaxScroll;
        const curSy = window.scrollY || window.pageYOffset || 0;
        if (Math.abs(curSy - desiredSy) >= 0.5) {
          st.lastSyncedSy = desiredSy;
          window.scrollTo({ top: desiredSy, behavior: 'instant' });
        }
      }

      // Determine active foreground milestone
      let frontIdx = 0;
      let bestRelZ = Infinity;
      for (let ai = 0; ai < TIMELINE_EVENTS.length; ai++) {
        const wz = START_Z + ai * CARD_SPACING;
        const rz = wz - st.travelZ;
        if (rz > 1.25 && rz < bestRelZ) {
          bestRelZ = rz;
          frontIdx = ai;
        }
      }
      if (bestRelZ === Infinity) {
        frontIdx = TIMELINE_EVENTS.length - 1;
      }
      if (frontIdx !== st.lastReportedActive) {
        st.lastReportedActive = frontIdx;
        setActiveIdx(frontIdx);
      }

      // Update bottom ruler needle
      if (needleRef.current) {
        const needlePct = clamp(st.travelZ / MAX_TRAVEL_Z, 0, 1) * 100;
        needleRef.current.style.left = `${needlePct.toFixed(2)}%`;
      }

      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, stageW, stageH);

        const horizonY = stageH * 0.22;
        const vanPt = projectRoadPoint(0, 28);

        // A. Atmospheric Twilight Sky, Stars, Horizon Ridge & Vanishing Mist
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
        skyGrad.addColorStop(0, '#000C17');
        skyGrad.addColorStop(0.75, '#031A2E');
        skyGrad.addColorStop(1, '#001220');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, stageW, horizonY + 30);

        for (let sti = 0; sti < stars.length; sti++) {
          const star = stars[sti];
          ctx.fillStyle = `rgba(220, 238, 255, ${star.a.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(star.nx * stageW, star.ny * stageH, star.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft distant horizon ridge silhouette
        ctx.fillStyle = 'rgba(1, 13, 24, 0.92)';
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 18);
        ctx.lineTo(0, horizonY + 4);
        ctx.quadraticCurveTo(stageW * 0.18, horizonY - 12, stageW * 0.36, horizonY + 2);
        ctx.quadraticCurveTo(stageW * 0.5, horizonY + 8, stageW * 0.66, horizonY - 6);
        ctx.quadraticCurveTo(stageW * 0.84, horizonY - 14, stageW, horizonY + 3);
        ctx.lineTo(stageW, horizonY + 18);
        ctx.closePath();
        ctx.fill();

        // Warm golden-cerulean atmospheric glow centered on vanishing point
        const hGlow = ctx.createRadialGradient(
          vanPt.x,
          horizonY,
          6,
          vanPt.x,
          horizonY,
          Math.max(stageW, stageH) * 0.42
        );
        hGlow.addColorStop(0, 'rgba(255, 190, 85, 0.20)');
        hGlow.addColorStop(0.32, 'rgba(16, 78, 120, 0.25)');
        hGlow.addColorStop(1, 'rgba(0, 18, 32, 0)');
        ctx.fillStyle = hGlow;
        ctx.fillRect(0, 0, stageW, stageH);

        // B. Textured Asphalt Highway Surface, Sheen Tracks & Dashed Lane Dividers
        const pNearL = projectRoadPoint(-2.95, 0.45);
        const pNearR = projectRoadPoint(2.95, 0.45);
        const pFarL = projectRoadPoint(-2.95, 28.0);
        const pFarR = projectRoadPoint(2.95, 28.0);

        const roadGrad = ctx.createLinearGradient(0, pFarL.y, 0, pNearL.y);
        roadGrad.addColorStop(0, '#010A14');
        roadGrad.addColorStop(0.42, '#061B2E');
        roadGrad.addColorStop(1, '#0B2740');
        ctx.fillStyle = roadGrad;
        ctx.beginPath();
        ctx.moveTo(pFarL.x, pFarL.y);
        ctx.lineTo(pNearL.x, pNearL.y);
        ctx.lineTo(pNearR.x, pNearR.y);
        ctx.lineTo(pFarR.x, pFarR.y);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.clip();

        if (grainPat) {
          ctx.globalAlpha = 0.055;
          ctx.fillStyle = grainPat;
          ctx.fillRect(0, pFarL.y, stageW, pNearL.y - pFarL.y);
          ctx.globalAlpha = 1;
        }

        const laneCenters = [-1.96, 0.0, 1.96];
        for (let lci = 0; lci < laneCenters.length; lci++) {
          const lcX = laneCenters[lci];
          const sFarL = projectRoadPoint(lcX - 0.42, 28.0);
          const sFarR = projectRoadPoint(lcX + 0.42, 28.0);
          const sNearL = projectRoadPoint(lcX - 0.42, 0.45);
          const sNearR = projectRoadPoint(lcX + 0.42, 0.45);
          const sheenGrad = ctx.createLinearGradient(0, pFarL.y, 0, pNearL.y);
          sheenGrad.addColorStop(0, 'rgba(147, 197, 253, 0)');
          sheenGrad.addColorStop(0.35, 'rgba(147, 197, 253, 0.05)');
          sheenGrad.addColorStop(1, 'rgba(255, 214, 140, 0.065)');
          ctx.fillStyle = sheenGrad;
          ctx.beginPath();
          ctx.moveTo(sFarL.x, sFarL.y);
          ctx.lineTo(sNearL.x, sNearL.y);
          ctx.lineTo(sNearR.x, sNearR.y);
          ctx.lineTo(sFarR.x, sFarR.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Perspective-foreshortened dashed highway lane dividers
        const dashPeriod = 1.6;
        const dashLen = 0.85;
        const firstDashW = Math.floor((st.travelZ + 0.45) / dashPeriod) * dashPeriod;
        const lastDashW = st.travelZ + 26.0;
        for (let dw = firstDashW; dw <= lastDashW; dw += dashPeriod) {
          const z0 = dw - st.travelZ;
          const z1 = z0 + dashLen;
          if (z1 < 0.45 || z0 > 26.0) continue;
          const cz0 = Math.max(0.45, z0);
          const cz1 = Math.min(26.0, z1);
          const dAlpha = smoothstep(26.0, 14.0, cz0) * 0.34;
          const dl0 = projectRoadPoint(-0.98, cz0);
          const dl1 = projectRoadPoint(-0.98, cz1);
          const dr0 = projectRoadPoint(0.98, cz0);
          const dr1 = projectRoadPoint(0.98, cz1);
          ctx.strokeStyle = `rgba(180, 218, 248, ${dAlpha.toFixed(3)})`;
          ctx.lineWidth = clamp(1.8 * (dl0.scale / 160), 0.7, 2.4);
          ctx.beginPath();
          ctx.moveTo(dl0.x, dl0.y);
          ctx.lineTo(dl1.x, dl1.y);
          ctx.moveTo(dr0.x, dr0.y);
          ctx.lineTo(dr1.x, dr1.y);
          ctx.stroke();
        }

        // Dual-line outer shoulder rails
        const railGrad = ctx.createLinearGradient(0, pFarL.y, 0, pNearL.y);
        railGrad.addColorStop(0, 'rgba(255, 190, 85, 0)');
        railGrad.addColorStop(0.18, 'rgba(255, 190, 85, 0.55)');
        railGrad.addColorStop(1, 'rgba(255, 190, 85, 0.55)');
        ctx.strokeStyle = railGrad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pFarL.x, pFarL.y);
        ctx.lineTo(pNearL.x, pNearL.y);
        ctx.moveTo(pFarR.x, pFarR.y);
        ctx.lineTo(pNearR.x, pNearR.y);
        ctx.stroke();

        const bNearL = projectRoadPoint(-2.87, 0.45);
        const bFarL = projectRoadPoint(-2.87, 28.0);
        const bNearR = projectRoadPoint(2.87, 0.45);
        const bFarR = projectRoadPoint(2.87, 28.0);
        ctx.strokeStyle = 'rgba(255, 224, 160, 0.22)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(bFarL.x, bFarL.y);
        ctx.lineTo(bNearL.x, bNearL.y);
        ctx.moveTo(bFarR.x, bFarR.y);
        ctx.lineTo(bNearR.x, bNearR.y);
        ctx.stroke();

        // Perspective ruler tick marks along both outer edges
        const tickStep = 0.42;
        const firstTickW = Math.floor((st.travelZ + 0.5) / tickStep) * tickStep;
        const lastTickW = st.travelZ + 22.0;
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.28)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        for (let tw = firstTickW; tw <= lastTickW; tw += tickStep) {
          const trz = tw - st.travelZ;
          if (trz < 0.5 || trz > 22.0) continue;
          const lEdge = projectRoadPoint(-2.95, trz);
          const rEdge = projectRoadPoint(2.95, trz);
          const tickLen = 10 * (lEdge.scale / 160);
          ctx.moveTo(lEdge.x, lEdge.y);
          ctx.lineTo(lEdge.x - tickLen, lEdge.y);
          ctx.moveTo(rEdge.x, rEdge.y);
          ctx.lineTo(rEdge.x + tickLen, rEdge.y);
        }
        ctx.stroke();

        // C. Grounded Contact Shadows & Ambient Light-Spill Pools
        for (let si2 = 0; si2 < TIMELINE_EVENTS.length; si2++) {
          const sev = TIMELINE_EVENTS[si2];
          const swz = START_Z + si2 * CARD_SPACING;
          const srz = swz - st.travelZ;
          if (srz < 1.2 || srz > 18.0) continue;

          const sp = projectRoadPoint(sev.lane * 1.96, srz);
          const sOp = smoothstep(18.0, 14.0, srz) * smoothstep(1.2, 2.5, srz);
          const poolRx = clamp(185 * (sp.scale / 126), 34, 210);
          const poolRy = poolRx * 0.24;

          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.scale(1, poolRy / poolRx);
          const spillGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, poolRx);
          if (sev.accent === 'gold') {
            spillGrad.addColorStop(0, `rgba(255, 190, 85, ${(0.22 * sOp).toFixed(3)})`);
          } else {
            spillGrad.addColorStop(0, `rgba(147, 197, 253, ${(0.18 * sOp).toFixed(3)})`);
          }
          spillGrad.addColorStop(1, 'rgba(0, 18, 32, 0)');
          ctx.fillStyle = spillGrad;
          ctx.beginPath();
          ctx.arc(0, 0, poolRx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          const shRx = poolRx * 0.72;
          const shRy = shRx * 0.22;
          ctx.save();
          ctx.translate(sp.x, sp.y + 2);
          ctx.scale(1, shRy / shRx);
          const shGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, shRx);
          shGrad.addColorStop(0, `rgba(0, 4, 10, ${(0.82 * sOp).toFixed(3)})`);
          shGrad.addColorStop(1, 'rgba(0, 4, 10, 0)');
          ctx.fillStyle = shGrad;
          ctx.beginPath();
          ctx.arc(0, 0, shRx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Right-Shoulder Side Date Callouts
        for (let mi = 0; mi < TIMELINE_EVENTS.length; mi++) {
          const ev = TIMELINE_EVENTS[mi];
          const mwz = START_Z + mi * CARD_SPACING;
          const mrz = mwz - st.travelZ;
          if (mrz < 1.5 || mrz > 16.0) continue;

          const dateAlpha =
            (1 - smoothstep(12.5, 16.0, mrz)) * smoothstep(1.4, 2.0, mrz);
          if (dateAlpha <= 0.01) continue;
          const isFront = mi === frontIdx;

          const rShoulder = projectRoadPoint(2.95, mrz);
          const lShoulder = projectRoadPoint(-2.95, mrz);
          const connLen = clamp(40 * (rShoulder.scale / 160), 22, 50);

          ctx.strokeStyle = isFront
            ? `rgba(255, 190, 85, ${(0.95 * dateAlpha).toFixed(3)})`
            : `rgba(255, 190, 85, ${(0.68 * dateAlpha).toFixed(3)})`;
          ctx.lineWidth = isFront ? 2.0 : 1.4;
          ctx.beginPath();
          ctx.moveTo(lShoulder.x, lShoulder.y);
          ctx.lineTo(lShoulder.x - connLen * 0.45, lShoulder.y);
          ctx.moveTo(rShoulder.x, rShoulder.y);
          ctx.lineTo(rShoulder.x + connLen, rShoulder.y);
          ctx.stroke();

          const fontPx = clamp(15 * (rShoulder.scale / 150), 11, 28);
          ctx.save();
          ctx.font = `500 ${fontPx.toFixed(1)}px 'IBM Plex Mono', monospace`;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          ctx.fillStyle = isFront
            ? `rgba(255, 190, 85, ${dateAlpha.toFixed(3)})`
            : `rgba(147, 197, 253, ${(0.9 * dateAlpha).toFixed(3)})`;
          ctx.fillText(ev.shortDate, rShoulder.x + connLen + 8, rShoulder.y);
          ctx.restore();
        }
      }

      // Position & Fade Standing 3-Lane Milestone Cards (respecting bottom ruler clear zone)
      const rulerCeilingY = stageH - 76;
      const scaleNorm = stageW < 1024 ? 142 : 126;
      for (let ci = 0; ci < TIMELINE_EVENTS.length; ci++) {
        const cardEl = cardRefs.current[ci];
        if (!cardEl) continue;
        const cev = TIMELINE_EVENTS[ci];
        const cwz = START_Z + ci * CARD_SPACING;
        const crz = cwz - st.travelZ;

        if (crz <= 1.2 || crz >= 22.0) {
          cardEl.style.visibility = 'hidden';
          cardEl.style.pointerEvents = 'none';
          cardEl.style.opacity = '0';
          continue;
        }

        const proj = projectRoadPoint(cev.lane * 1.96, crz);
        const cardScale = clamp(proj.scale / scaleNorm, 0.36, 0.98);
        const farOp = smoothstep(22.0, 14.0, crz);
        const frontOp = smoothstep(1.2, 2.5, crz);
        const rulerOp =
          proj.y > rulerCeilingY
            ? clamp(1 - (proj.y - rulerCeilingY) / 42, 0, 1)
            : 1;
        const cardOp = farOp * frontOp * rulerOp;

        cardEl.style.visibility = cardOp <= 0.01 ? 'hidden' : 'visible';
        cardEl.style.pointerEvents = cardOp <= 0.25 ? 'none' : 'auto';
        cardEl.style.opacity = cardOp.toFixed(3);
        cardEl.style.zIndex = String(Math.round(1000 - crz * 10));
        cardEl.style.transform = `translate3d(${proj.x.toFixed(1)}px, ${proj.y.toFixed(1)}px, 0) translate3d(-50%, -100%, 0) scale(${cardScale.toFixed(4)})`;
      }
    }

    let rafId = 0;
    let isActive = false;

    function tick(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }
      renderFrame(now);
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId === 0 && isActive) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    renderFrame(performance.now());

    const stopGate = createVisibilityGate(
      sectionEl,
      (active) => {
        isActive = active;
        if (active) {
          syncBounds();
          updateScrollTarget();
          startLoop();
        } else if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 }
    );

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopResize();
      stopBodyResize();
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('wheel', onWindowWheel);
      window.removeEventListener('touchstart', onWindowTouchStart);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowTouchEnd);
    };
  }, [reducedMotion, isMobileView]);

  const activeEvent = TIMELINE_EVENTS[activeIdx] || TIMELINE_EVENTS[0];

  // Clean Vertical Framed Timeline for Mobile (< 768px) & Reduced Motion
  if (reducedMotion || isMobileView) {
    return (
      <section
        id="timeline"
        ref={sectionRef}
        className="relative z-20 scroll-mt-24 pt-4 sm:pt-6 pb-6 sm:pb-8 bg-[#001220]"
      >
        <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
          <div className="rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 overflow-hidden relative">
            <div className="text-center max-w-xl mx-auto">
              <div className="font-mono text-xs uppercase tracking-[0.22em] text-[#FDE6B8]">
                {'04 \u2022 EVENT TIMELINE'}
              </div>
              <h2
                className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
                style={{
                  fontFamily: "'Instrument Serif', serif",
                  fontSize: 'clamp(26px, 3vw, 38px)',
                }}
              >
                Algo15{' '}
                <em className="not-italic text-[#C8DCEF]">Roadmap.</em>
              </h2>
              <p className="hidden sm:block text-[#B6C9DC] text-sm leading-relaxed mt-1.5">
                Key dates from squad registration to the 24-hour campus finale.
              </p>
            </div>
            <div className="w-full h-px bg-white/12 my-6" aria-hidden="true" />

            {/* Clean Airy Vertical Timeline Spine */}
            <div className="relative pl-6 sm:pl-0 md:grid md:grid-cols-2 md:gap-5 space-y-4 md:space-y-0">
              <div
                aria-hidden="true"
                className="md:hidden absolute left-[7px] top-4 bottom-4 w-[2px] rounded-full"
                style={{
                  background:
                    'linear-gradient(180deg, #FFBE55 0%, #93C5FD 55%, #FFBE55 100%)',
                }}
              />
              {TIMELINE_EVENTS.map((ev) => {
                const isGold = ev.accent === 'gold';
                return (
                  <article
                    key={ev.id}
                    className={
                      'relative rounded-2xl bg-[#041526]/90 border p-4 sm:p-5 ' +
                      (isGold ? 'border-[#FFD68C]/35' : 'border-[#93C5FD]/35')
                    }
                  >
                    {/* Mobile spine node dot */}
                    <span
                      aria-hidden="true"
                      className={
                        'md:hidden absolute -left-[22px] top-5 w-3 h-3 rounded-full border-2 border-[#001220] ' +
                        (isGold
                          ? 'bg-[#FFBE55] shadow-[0_0_10px_#FFBE55]'
                          : 'bg-[#93C5FD] shadow-[0_0_10px_#93C5FD]')
                      }
                    />
                    <div
                      className={
                        'font-mono text-xs uppercase tracking-[0.16em] font-medium ' +
                        (isGold ? 'text-[#FFBE55]' : 'text-[#93C5FD]')
                      }
                    >
                      {`0${ev.id + 1} \u2022 ${ev.date}`}
                    </div>
                    <h3
                      className="text-xl sm:text-2xl text-white font-normal leading-tight mt-1"
                      style={{ fontFamily: "'Instrument Serif', serif" }}
                    >
                      {ev.title}
                    </h3>
                    <p className="text-sm text-[#DCE8F4] leading-relaxed mt-1.5">
                      {ev.details}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="timeline"
      ref={sectionRef}
      className="relative h-[360vh] w-full z-20"
    >
      <div className="sticky top-0 h-[100svh] pt-[84px] pb-3 bg-[#001220] overflow-hidden">
        <div className="max-w-[1380px] w-full h-full mx-auto px-3 sm:px-5 flex flex-col">
          <div
            ref={stageRef}
            className="flex-1 min-h-0 rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 overflow-hidden relative flex flex-col"
          >
            {/* Top Subtle Section Header Bar */}
            <div className="px-5 sm:px-10 pt-4 sm:pt-5 pb-1.5 flex flex-wrap items-center justify-between gap-3 relative z-30 pointer-events-none">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.22em] text-[#FDE6B8]">
                  {'04 \u2022 EVENT TIMELINE'}
                </div>
                <h2
                  className="text-2xl sm:text-3xl lg:text-4xl text-white font-normal mt-0.5"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  Algo15 Roadmap
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden lg:block font-mono text-xs text-[#9FB8CE]">
                  {'Scroll to advance \u2022 Click card or marker to jump'}
                </div>
                <button
                  type="button"
                  onClick={skipToPrizes}
                  className="pointer-events-auto liquid-glass rounded-full px-3.5 min-h-[44px] md:min-h-0 md:py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#FDE6B8] hover:text-white hover:border-[#FFBE55]/70 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {'Skip section \u2193'}
                </button>
              </div>
            </div>

            {/* High-DPI Perspective Road Canvas */}
            <canvas
              ref={roadCanvasRef}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full z-10 pointer-events-none"
            />

            {/* Floating Top-Left Schedule Overview Card (clear of lane -1 milestones) */}
            <div
              className="absolute top-[86px] left-5 xl:left-7 z-30 w-[225px] xl:w-[258px] rounded-2xl bg-[#041526]/88 backdrop-blur-md border border-[#93C5FD]/25 shadow-[0_18px_45px_rgba(0,0,0,0.72)] overflow-hidden hidden lg:block"
              style={{ transform: 'rotate(-1.5deg)' }}
            >
              <div className="p-4">
                <h3
                  className="text-xl xl:text-2xl text-[#FFBE55] font-normal"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  Schedule Overview
                </h3>
                <p className="text-sm text-[#B6C9DC] leading-relaxed mt-1">
                  Eight milestones across Round 1 and the 24-hour finale.
                </p>
                <div className="mt-3 space-y-1 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#B6C9DC]">Total Milestones</span>
                    <span className="text-[#FDE6B8]">08</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#B6C9DC]">Round 1 Online</span>
                    <span className="text-[#FDE6B8]">{'Feb 13\u201314'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#B6C9DC]">Campus Finale</span>
                    <span className="text-[#93C5FD]">24 Hours</span>
                  </div>
                </div>
              </div>
              <div className="bg-[#FFBE55] text-[#041526] px-4 py-1.5 font-mono text-xs font-medium flex items-center justify-between gap-2">
                <span>Active:</span>
                <span className="truncate">{activeEvent.date}</span>
              </div>
            </div>

            {/* Standing 3-Lane Milestone Cards + Downward Road-Pin + Mirrored Floor Reflections */}
            <div className="absolute inset-0 z-20 pointer-events-none">
              {TIMELINE_EVENTS.map((ev, idx) => {
                const isGold = ev.accent === 'gold';
                const isFront = idx === activeIdx;
                return (
                  <div
                    key={ev.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    onClick={() => jumpToMilestone(idx)}
                    style={{
                      top: 0,
                      left: 0,
                      transformOrigin: '50% 100%',
                      willChange: 'transform, opacity',
                    }}
                    className="absolute w-[240px] lg:w-[310px] xl:w-[336px] cursor-pointer select-none"
                  >
                    {/* Main Standing Card */}
                    <div
                      style={{
                        background:
                          'linear-gradient(165deg, rgba(8, 32, 54, 0.96) 0%, rgba(3, 15, 28, 0.98) 100%)',
                        boxShadow: isFront
                          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 0 32px rgba(255, 190, 85, 0.28)'
                          : 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 18px 42px rgba(0, 0, 0, 0.82)',
                      }}
                      className={
                        'relative rounded-xl backdrop-blur-md border ' +
                        (isFront ? 'border-[#FFBE55]' : 'border-[#FFD68C]/35')
                      }
                    >
                      <div
                        className={
                          (isGold
                            ? 'bg-[#FFBE55] text-[#041526]'
                            : 'bg-[#93C5FD] text-[#041526]') +
                          ' px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.12em] flex items-center justify-between rounded-t-xl'
                        }
                      >
                        <span>{ev.phase}</span>
                        <span>{`MILESTONE 0${ev.id + 1} / 08`}</span>
                      </div>
                      <div className="px-4 pt-3 flex items-start justify-between gap-2.5">
                        <div className="text-left">
                          <div className="font-mono text-xs font-medium text-[#FFBE55]">
                            {ev.date}
                          </div>
                          <h3
                            className="text-xl lg:text-2xl text-white font-normal leading-[1.12] mt-0.5"
                            style={{ fontFamily: "'Instrument Serif', serif" }}
                          >
                            {ev.title}
                          </h3>
                        </div>
                        <div className="w-[36px] h-[36px] rounded-lg bg-[#08243E]/90 border border-white/12 p-1.5 shrink-0 flex items-center justify-center">
                          {renderTimelineEmblem(ev.id, isGold)}
                        </div>
                      </div>
                      <p className="px-4 pt-2 text-sm text-[#E4EEF7] leading-relaxed text-left">
                        {ev.details}
                      </p>
                      <div className="mx-4 mt-2.5 mb-3 pt-2.5 border-t border-white/12 grid grid-cols-2 gap-2 text-left">
                        <div>
                          <div className="font-mono text-xs uppercase tracking-[0.1em] text-[#93C5FD]">
                            {ev.spec1Label}
                          </div>
                          <div className="text-xs font-medium text-[#FDE6B8] mt-0.5">
                            {ev.spec1Value}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-xs uppercase tracking-[0.1em] text-[#93C5FD]">
                            {ev.spec2Label}
                          </div>
                          <div className="text-xs font-medium text-[#FDE6B8] mt-0.5">
                            {ev.spec2Value}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Downward Road-Pin Triangle */}
                    <div
                      aria-hidden="true"
                      className={
                        'w-3 h-3 bg-[#041424] border-r border-b rotate-45 mx-auto -mt-1.5 relative z-10 ' +
                        (isFront ? 'border-[#FFBE55]' : 'border-[#FFD68C]/35')
                      }
                    />

                    {/* Blurred Glossy Mirror Reflection on Road Surface */}
                    <div
                      aria-hidden="true"
                      className="absolute top-full left-0 right-0 h-[44px] pointer-events-none overflow-hidden opacity-[0.22]"
                      style={{
                        filter: 'blur(1.5px)',
                        WebkitMaskImage:
                          'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 100%)',
                        maskImage:
                          'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 100%)',
                      }}
                    >
                      <div
                        style={{ transform: 'scaleY(-1)' }}
                        className="rounded-xl overflow-hidden bg-[#041424]/95 border border-[#FFD68C]/35"
                      >
                        <div className="px-4 pt-2 pb-3 text-left">
                          <div
                            className="text-xl lg:text-2xl text-white font-normal leading-[1.12]"
                            style={{ fontFamily: "'Instrument Serif', serif" }}
                          >
                            {ev.title}
                          </div>
                          <div className="font-mono text-xs text-[#FFBE55] mt-0.5">
                            {ev.date}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Interactive Horizontal Timeline Ruler Bar */}
            <div className="absolute bottom-2.5 left-4 right-4 sm:left-8 sm:right-8 z-30 rounded-2xl bg-[#020B14]/94 backdrop-blur-md border border-white/15 px-4 sm:px-8 py-2">
              <div className="max-w-[1200px] mx-auto">
                <div className="grid grid-cols-4 font-mono text-xs uppercase tracking-[0.12em] text-[#93C5FD]/85 mb-1">
                  <span>REGISTRATION</span>
                  <span className="text-center">ROUND 01</span>
                  <span className="text-center">SHORTLIST</span>
                  <span className="text-right">24-HR FINALE</span>
                </div>

                <div className="relative h-6 flex items-center">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2.5 border-b border-white/20"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(to right, rgba(147,197,253,0.32) 0px, rgba(147,197,253,0.32) 1px, transparent 1px, transparent 16px)',
                    }}
                  />

                  <div
                    ref={needleRef}
                    aria-hidden="true"
                    style={{ left: '0%' }}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#FFBE55] shadow-[0_0_10px_#FFBE55] z-20 pointer-events-none -translate-x-1/2"
                  />

                  {TIMELINE_EVENTS.map((ev, idx) => {
                    const pct = ((idx * CARD_SPACING) / MAX_TRAVEL_Z) * 100;
                    const isCurrent = idx === activeIdx;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => jumpToMilestone(idx)}
                        aria-label={`Jump to ${ev.title}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        style={{ left: `${pct.toFixed(2)}%` }}
                        className={
                          'absolute -translate-x-1/2 z-10 px-2 py-0.5 rounded-full font-mono text-xs cursor-pointer transition-colors ' +
                          (isCurrent
                            ? 'bg-[#FFBE55] text-[#041526] font-medium'
                            : 'bg-[#041526] text-[#C8DCEF] border border-white/20 hover:border-[#FFBE55]/70')
                        }
                      >
                        {`0${idx + 1}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
