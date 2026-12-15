import React, { useEffect, useRef, useState } from 'react';
import { PIGGY_EMPTY_URL, PIGGY_FULL_URL } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import {
  createVisibilityGate,
  observeProximity,
  observeResize,
} from '../utils/canvasLifecycle';
import {
  expDamp,
  getCanvas2dDpr,
  getPerfProfile,
} from '../utils/perfProfile';

function createBanknoteSprite(variantIdx) {
  const w = 156;
  const h = 78;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return c;

  const palettes = [
    ['#FFF4D4', '#F3C873', '#AE7118'],
    ['#FCE7BE', '#E5A93D', '#8C5410'],
    ['#F7D98C', '#C9831E', '#6E3F0A'],
    ['#FFF6DF', '#DEB46A', '#936426'],
    ['#FFF8E6', '#FFD57C', '#9E6614'],
  ];
  const p = palettes[variantIdx % 5];

  g.save();
  // Distinct organic note silhouette per variant (flat, S-bent, folded, perspective curl, oblique strip)
  g.beginPath();
  if (variantIdx === 1) {
    // Gently curved air-flutter bend
    g.moveTo(4, 14);
    g.bezierCurveTo(w * 0.34, 2, w * 0.68, 22, w - 4, 8);
    g.quadraticCurveTo(w - 2, h * 0.5, w - 6, h - 10);
    g.bezierCurveTo(w * 0.66, h + 2, w * 0.34, h - 18, 6, h - 6);
    g.closePath();
  } else if (variantIdx === 2) {
    // Half-folded / angled crease bill
    g.moveTo(4, 6);
    g.lineTo(w * 0.52, 12);
    g.lineTo(w - 5, 4);
    g.lineTo(w - 3, h - 7);
    g.lineTo(w * 0.48, h - 3);
    g.lineTo(6, h - 11);
    g.closePath();
  } else if (variantIdx === 3) {
    // Perspective-skewed slightly curled note
    g.moveTo(10, 6);
    g.quadraticCurveTo(w * 0.5, 11, w - 6, 13);
    g.lineTo(w - 3, h - 11);
    g.quadraticCurveTo(w * 0.52, h - 2, 4, h - 6);
    g.closePath();
  } else if (variantIdx === 4) {
    // Oblique edge-on flutter note
    g.moveTo(6, 26);
    g.quadraticCurveTo(w * 0.5, 18, w - 6, 28);
    g.lineTo(w - 8, h - 24);
    g.quadraticCurveTo(w * 0.5, h - 32, 8, h - 22);
    g.closePath();
  } else {
    // Crisp flat engraved banknote
    const r = 4;
    g.moveTo(4 + r, 4);
    g.lineTo(w - 4 - r, 4);
    g.quadraticCurveTo(w - 4, 4, w - 4, 4 + r);
    g.lineTo(w - 4, h - 4 - r);
    g.quadraticCurveTo(w - 4, h - 4, w - 4 - r, h - 4);
    g.lineTo(4 + r, h - 4);
    g.quadraticCurveTo(4, h - 4, 4, h - 4 - r);
    g.lineTo(4, 4 + r);
    g.quadraticCurveTo(4, 4, 4 + r, 4);
    g.closePath();
  }
  g.clip();

  // Warm parchment-to-gold gradient paper fill
  const baseGrad = g.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0, p[0]);
  baseGrad.addColorStop(0.52, p[1]);
  baseGrad.addColorStop(1, p[2]);
  g.fillStyle = baseGrad;
  g.fillRect(0, 0, w, h);

  // Subtle horizontal cotton-linen paper-fiber micro-hatching
  g.strokeStyle = 'rgba(62, 38, 8, 0.08)';
  g.lineWidth = 0.65;
  for (let fy = 7; fy < h - 6; fy += 3.2) {
    g.beginPath();
    g.moveTo(6, fy);
    g.lineTo(w - 6, fy);
    g.stroke();
  }

  // Fold crease & curvature shading
  const crease = g.createLinearGradient(0, 0, w, 0);
  if (variantIdx === 2) {
    crease.addColorStop(0, 'rgba(255, 250, 232, 0.24)');
    crease.addColorStop(0.49, 'rgba(255, 250, 232, 0.10)');
    crease.addColorStop(0.51, 'rgba(28, 16, 4, 0.36)');
    crease.addColorStop(0.65, 'rgba(32, 18, 4, 0.14)');
    crease.addColorStop(1, 'rgba(255, 240, 196, 0.06)');
  } else {
    crease.addColorStop(0, 'rgba(42, 24, 5, 0.06)');
    crease.addColorStop(0.32, 'rgba(255, 248, 224, 0.22)');
    crease.addColorStop(0.54, 'rgba(46, 28, 6, 0.16)');
    crease.addColorStop(0.76, 'rgba(255, 242, 200, 0.15)');
    crease.addColorStop(1, 'rgba(42, 24, 5, 0.18)');
  }
  g.fillStyle = crease;
  g.fillRect(0, 0, w, h);

  // Metallic vertical security-thread glint stripe
  const secGrad = g.createLinearGradient(w * 0.64, 0, w * 0.68, h);
  secGrad.addColorStop(0, 'rgba(255, 252, 240, 0.65)');
  secGrad.addColorStop(0.35, 'rgba(184, 134, 42, 0.72)');
  secGrad.addColorStop(0.65, 'rgba(255, 252, 240, 0.8)');
  secGrad.addColorStop(1, 'rgba(140, 92, 22, 0.65)');
  g.fillStyle = secGrad;
  g.fillRect(w * 0.645, 0, 3.2, h);

  // Engraved double guilloche perimeter border & corner hash filigree
  g.strokeStyle = 'rgba(54, 32, 6, 0.68)';
  g.lineWidth = 1.4;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.strokeStyle = 'rgba(255, 246, 214, 0.55)';
  g.lineWidth = 0.75;
  g.strokeRect(11.5, 11.5, w - 23, h - 23);

  // Scalloped rosette dots along top & bottom engraved border
  g.fillStyle = 'rgba(54, 32, 6, 0.45)';
  for (let dx = 16; dx <= w - 16; dx += 7) {
    g.fillRect(dx, 9.5, 2, 1.5);
    g.fillRect(dx, h - 11, 2, 1.5);
  }

  // Fine horizontal engraved wavy lines on left & right panels
  g.strokeStyle = 'rgba(58, 34, 8, 0.28)';
  g.lineWidth = 0.65;
  for (let ly = 19; ly <= h - 19; ly += 5.5) {
    g.beginPath();
    g.moveTo(15, ly);
    g.quadraticCurveTo(32, ly + ((ly % 2) * 2 - 1) * 1.4, 48, ly);
    g.moveTo(w - 48, ly);
    g.quadraticCurveTo(w - 32, ly - ((ly % 2) * 2 - 1) * 1.4, w - 15, ly);
    g.stroke();
  }

  // Central elliptical engraved medallion (no cartoon currency icons)
  g.fillStyle = 'rgba(64, 38, 8, 0.14)';
  g.beginPath();
  g.ellipse(w * 0.46, h * 0.5, 21, 15, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(54, 32, 6, 0.72)';
  g.lineWidth = 1.1;
  g.stroke();

  g.strokeStyle = 'rgba(255, 244, 210, 0.48)';
  g.lineWidth = 0.7;
  g.beginPath();
  g.ellipse(w * 0.46, h * 0.5, 17, 11.5, 0, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = 'rgba(54, 32, 6, 0.55)';
  g.lineWidth = 0.8;
  g.beginPath();
  g.arc(w * 0.46, h * 0.5, 7.5, 0, Math.PI * 2);
  g.stroke();

  // Crisp engraved corner denominations ('500' rupee-style numeral watermark)
  g.fillStyle = 'rgba(52, 30, 6, 0.82)';
  g.font = 'bold 9.5px "IBM Plex Mono", monospace';
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.fillText('500', 14.5, 13.5);
  g.textAlign = 'right';
  g.textBaseline = 'bottom';
  g.fillText('500', w - 14.5, h - 13.5);

  // Outer curved highlight bevel rim
  g.strokeStyle = 'rgba(255, 248, 224, 0.45)';
  g.lineWidth = 1.2;
  g.strokeRect(2, 2, w - 4, h - 4);
  g.restore();

  return c;
}

export default function PrizesSection() {
  const sectionRef = useRef(null);
  const vaultRef = useRef(null);
  const titleCardRef = useRef(null);
  const stageSpacerRef = useRef(null);
  const beamCanvasRef = useRef(null);
  const canvasRef = useRef(null);
  const reducedMotion = prefersReducedMotion();

  const [digitState, setDigitState] = useState({
    digits: reducedMotion ? ['3', '0', '0', '0', '0'] : ['0', '0', '0', '0', '0'],
    flip: 0,
  });
  const digits = digitState.digits;
  const tickFlip = digitState.flip;

  const [isLocked, setIsLocked] = useState(reducedMotion);
  const [isRunning, setIsRunning] = useState(false);
  const perf = getPerfProfile();

  function createInitialVaultParticles() {
    let seed = 8087;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    const stars = [];
    for (let i = 0; i < 24; i++) {
      stars.push({
        nx: rand(),
        ny: 0.04 + rand() * 0.42,
        r: 0.65 + rand() * 0.9,
        a: 0.2 + rand() * 0.22,
        phase: rand() * Math.PI * 2,
      });
    }
    const heroRidgeBills = [];
    for (let hi = 0; hi < 32; hi++) {
      const layer = hi < 16 ? 0 : 1;
      const idx = hi % 16;
      const frac = -0.88 + (idx / 15) * 1.76;
      heroRidgeBills.push({
        nx: frac + (rand() - 0.5) * 0.05,
        dy: layer === 0 ? 11 + rand() * 8 : -1 + rand() * 7,
        angle: (rand() - 0.5) * 0.42,
        variant: hi % 5,
        scale: (layer === 0 ? 0.92 : 0.84) + rand() * 0.26,
        tiltScale: 0.65 + rand() * 0.32,
        z: layer === 0 ? 0.1 + rand() * 0.35 : 0.48 + rand() * 0.52,
      });
    }
    heroRidgeBills.sort((a, b) => a.z - b.z);
    const beamMotes = [];
    const maxMotes = Math.min(32, perf.piggyMaxDust);
    for (let di = 0; di < maxMotes; di++) {
      beamMotes.push({
        side: di % 2 === 0 ? -1 : 1,
        u: 0.08 + rand() * 0.84,
        v: 0.05 + rand() * 0.82,
        r: 0.8 + rand() * 0.85,
        phase: rand() * Math.PI * 2,
        speed: 0.016 + rand() * 0.022,
      });
    }
    return { stars, heroRidgeBills, beamMotes };
  }

  const animRef = useRef(null);
  if (!animRef.current) {
    const initParticles = createInitialVaultParticles();
    animRef.current = {
      started: reducedMotion,
      locked: reducedMotion,
      startTime: 0,
      pausedAt: 0,
      lastFrameTime: 0,
      elapsed: reducedMotion ? 10.0 : 0.0,
      lastDigitUpdate: 0,
      lastSpawnTime: 0,
      crestImpactTime: -10,
      crestImpactX: 0,
      fallingNotes: [],
      heroRidgeBills: initParticles.heroRidgeBills,
      beamMotes: initParticles.beamMotes,
      stars: initParticles.stars,
      parallaxTargetX: 0,
      parallaxTargetY: 0,
      parallaxX: 0,
      parallaxY: 0,
      texEmpty: null,
      texFull: null,
      compCanvas: null,
    };
  }

  function triggerReplay() {
    const st = animRef.current;
    const now = performance.now();
    st.started = true;
    st.locked = false;
    st.elapsed = 0;
    st.startTime = now;
    st.pausedAt = 0;
    st.lastFrameTime = now;
    st.lastDigitUpdate = 0;
    st.lastSpawnTime = 0;
    st.fallingNotes = [];
    setDigitState({ digits: ['0', '0', '0', '0', '0'], flip: 0 });
    setIsLocked(false);
    setIsRunning(true);
  }

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const vaultEl = vaultRef.current;
    const stageEl = stageSpacerRef.current;
    const beamCanvas = beamCanvasRef.current;
    const canvas = canvasRef.current;
    if (!sectionEl || !vaultEl || !stageEl || !beamCanvas || !canvas)
      return undefined;

    const DURATION = 10.0;
    let rafId = 0;
    let isActive = false;

    const sprites = [
      createBanknoteSprite(0),
      createBanknoteSprite(1),
      createBanknoteSprite(2),
      createBanknoteSprite(3),
      createBanknoteSprite(4),
    ];

    function clamp(v, minV, maxV) {
      return Math.max(minV, Math.min(maxV, v));
    }

    // Cache layout metrics outside rAF loop to avoid per-frame getBoundingClientRect() thrashing
    const layoutMetrics = {
      vw: 1280,
      vh: 900,
      sw: 600,
      sh: 400,
      stageOffsetX: 340,
      stageOffsetY: 90,
      vLeft: 0,
      vTop: 0,
      ropeTopY: 0,
      hasTitleCard: false,
    };

    function measureLayout() {
      const vRect = vaultEl.getBoundingClientRect();
      const sRect = stageEl.getBoundingClientRect();
      const tEl = titleCardRef.current;
      layoutMetrics.vw = vaultEl.clientWidth || 1280;
      layoutMetrics.vh = vaultEl.clientHeight || 900;
      layoutMetrics.sw = stageEl.clientWidth || 600;
      layoutMetrics.sh = stageEl.clientHeight || 400;
      layoutMetrics.stageOffsetX = sRect.left - vRect.left;
      layoutMetrics.stageOffsetY = sRect.top - vRect.top;
      layoutMetrics.vLeft = vRect.left;
      layoutMetrics.vTop = vRect.top;
      if (tEl) {
        const tRect = tEl.getBoundingClientRect();
        layoutMetrics.ropeTopY = clamp(tRect.bottom - vRect.top, 0, layoutMetrics.vh * 0.45);
        layoutMetrics.hasTitleCard = tRect.height > 0;
      }
    }
    measureLayout();

    // Clean pure-black keying with soft outer radial safety feather (preserves glass ears, snout & eyelets)
    function processPiggyTexture(img) {
      const size = perf.piggyTexSize;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const oCtx = off.getContext('2d');
      if (!oCtx) return img;
      oCtx.drawImage(img, 0, 0, size, size);

      const cx = size * 0.5;
      const cy = size * 0.505;
      const rSafe = size * 0.318;
      const rFade = size * 0.36;

      try {
        const imgData = oCtx.getImageData(0, 0, size, size);
        const d = imgData.data;
        for (let y = 0; y < size; y++) {
          const dy = y - cy;
          for (let x = 0; x < size; x++) {
            const dx = x - cx;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const idx = (y * size + x) * 4;
            const r = d[idx];
            const g = d[idx + 1];
            const b = d[idx + 2];
            const maxCh = Math.max(r, g, b);

            let alpha = clamp((maxCh - 5) / 24, 0, 1);
            if (dist > rSafe) {
              const t = clamp((dist - rSafe) / (rFade - rSafe), 0, 1);
              alpha *= Math.pow(1 - t, 2.6);
            }
            d[idx + 3] = Math.round(d[idx + 3] * alpha);
          }
        }
        oCtx.putImageData(imgData, 0, 0);
        return off;
      } catch (err) {
        oCtx.save();
        oCtx.globalCompositeOperation = 'destination-in';
        const rad = oCtx.createRadialGradient(cx, cy, rSafe * 0.9, cx, cy, rFade);
        rad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        rad.addColorStop(0.55, 'rgba(255, 255, 255, 0.45)');
        rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        oCtx.fillStyle = rad;
        oCtx.fillRect(0, 0, size, size);
        oCtx.restore();
        return off;
      }
    }

    const imgEmpty = new Image();
    const imgFull = new Image();
    let piggyImagesRequested = false;

    function loadPiggyImages() {
      if (piggyImagesRequested) return;
      piggyImagesRequested = true;
      imgEmpty.decoding = 'async';
      imgFull.decoding = 'async';
      imgEmpty.src = PIGGY_EMPTY_URL;
      imgFull.src = PIGGY_FULL_URL;
    }

    function drawSpriteNote(
      ctx,
      sprite,
      x,
      y,
      w,
      h,
      angle,
      scaleX,
      scaleY,
      skewX,
      shade,
      sheen,
      alpha
    ) {
      if (Math.abs(scaleX) < 0.06 && Math.abs(scaleY) < 0.06) return;
      ctx.save();
      if (alpha !== undefined && alpha < 0.995) {
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      }
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.transform(scaleX, 0, skewX || 0, scaleY, 0, 0);
      ctx.fillStyle = 'rgba(4, 2, 0, 0.36)';
      ctx.fillRect(-w * 0.5 + 1.5, -h * 0.5 + 2.5, w, h);
      ctx.drawImage(sprite, -w * 0.5, -h * 0.5, w, h);
      if (shade < 0.96) {
        ctx.fillStyle = `rgba(14, 7, 1, ${((1 - shade) * 0.68).toFixed(3)})`;
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      } else if (sheen > 0.04) {
        ctx.fillStyle = `rgba(255, 246, 206, ${(sheen * 0.34).toFixed(3)})`;
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      }
      ctx.restore();
    }

    function onPointerMove(ev) {
      if (reducedMotion) return;
      const rw = Math.max(1, layoutMetrics.vw);
      const rh = Math.max(1, layoutMetrics.vh);
      const nx = (ev.clientX - layoutMetrics.vLeft) / rw - 0.5;
      const ny = (ev.clientY - layoutMetrics.vTop) / rh - 0.5;
      animRef.current.parallaxTargetX = clamp(-nx * 8, -4, 4);
      animRef.current.parallaxTargetY = clamp(-ny * 8, -4, 4);
    }

    function onPointerLeave() {
      animRef.current.parallaxTargetX = 0;
      animRef.current.parallaxTargetY = 0;
    }

    vaultEl.addEventListener('pointermove', onPointerMove, { passive: true });
    vaultEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

    function drawStageHeadlight(bCtx, hx, hy, targetX, targetY) {
      const dx = targetX - hx;
      const dy = targetY - hy;
      const aimAngle = Math.atan2(dy, dx);

      bCtx.save();
      bCtx.fillStyle = '#263342';
      bCtx.fillRect(hx - 18, 0, 36, 4);

      bCtx.strokeStyle = '#334252';
      bCtx.lineWidth = 4;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.moveTo(hx - 14, 0);
      bCtx.lineTo(hx - 14, hy - 4);
      bCtx.arc(hx, hy - 4, 14, Math.PI, 0, true);
      bCtx.lineTo(hx + 14, 0);
      bCtx.stroke();

      bCtx.strokeStyle = 'rgba(255, 232, 163, 0.28)';
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(hx - 12, 0);
      bCtx.lineTo(hx - 12, hy - 4);
      bCtx.stroke();
      bCtx.restore();

      const lensX = hx + Math.cos(aimAngle) * 26;
      const lensY = hy + Math.sin(aimAngle) * 26;

      bCtx.save();
      bCtx.translate(hx, hy);
      bCtx.rotate(aimAngle);

      function drawRoundedRectPath(ctx2d, rx, ry, rw, rh, rad) {
        const rr = Math.min(rad, rw * 0.5, rh * 0.5);
        ctx2d.beginPath();
        ctx2d.moveTo(rx + rr, ry);
        ctx2d.arcTo(rx + rw, ry, rx + rw, ry + rh, rr);
        ctx2d.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
        ctx2d.arcTo(rx, ry + rh, rx, ry, rr);
        ctx2d.arcTo(rx, ry, rx + rw, ry, rr);
        ctx2d.closePath();
      }

      const bodyGrad = bCtx.createLinearGradient(-34, -22, -34, 22);
      bodyGrad.addColorStop(0, '#263342');
      bodyGrad.addColorStop(0.28, '#1A2430');
      bodyGrad.addColorStop(0.65, '#090E14');
      bodyGrad.addColorStop(1, '#1A2430');
      bCtx.fillStyle = bodyGrad;
      drawRoundedRectPath(bCtx, -34, -22, 58, 44, 7);
      bCtx.fill();

      bCtx.strokeStyle = 'rgba(255, 232, 163, 0.16)';
      bCtx.lineWidth = 1;
      bCtx.stroke();

      bCtx.strokeStyle = 'rgba(5, 10, 16, 0.85)';
      bCtx.lineWidth = 2;
      for (let f = -24; f <= -6; f += 6) {
        bCtx.beginPath();
        bCtx.moveTo(f, -20);
        bCtx.lineTo(f, 20);
        bCtx.stroke();
      }

      bCtx.fillStyle = '#070C12';
      bCtx.strokeStyle = 'rgba(120, 145, 170, 0.25)';
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(22, -22);
      bCtx.lineTo(38, -29);
      bCtx.lineTo(35, -16);
      bCtx.lineTo(22, -14);
      bCtx.closePath();
      bCtx.fill();
      bCtx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(22, 22);
      bCtx.lineTo(38, 29);
      bCtx.lineTo(35, 16);
      bCtx.lineTo(22, 14);
      bCtx.closePath();
      bCtx.fill();
      bCtx.stroke();

      const lensGrad = bCtx.createRadialGradient(25, 0, 2, 25, 0, 19);
      lensGrad.addColorStop(0, '#FFFDF2');
      lensGrad.addColorStop(0.45, '#FFF8DC');
      lensGrad.addColorStop(0.85, '#FFBE55');
      lensGrad.addColorStop(1, 'rgba(255, 190, 85, 0.25)');
      bCtx.fillStyle = lensGrad;
      bCtx.beginPath();
      bCtx.ellipse(25, 0, 6, 17, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.restore();

      bCtx.save();
      bCtx.globalCompositeOperation = 'screen';

      const bloom = bCtx.createRadialGradient(lensX, lensY, 2, lensX, lensY, 110);
      bloom.addColorStop(0, 'rgba(255, 190, 85, 0.16)');
      bloom.addColorStop(0.55, 'rgba(255, 190, 85, 0.06)');
      bloom.addColorStop(1, 'rgba(255, 190, 85, 0)');
      bCtx.fillStyle = bloom;
      bCtx.beginPath();
      bCtx.arc(lensX, lensY, 110, 0, Math.PI * 2);
      bCtx.fill();

      const innerFlare = bCtx.createRadialGradient(
        lensX,
        lensY,
        1,
        lensX,
        lensY,
        36
      );
      innerFlare.addColorStop(0, 'rgba(255, 214, 128, 0.65)');
      innerFlare.addColorStop(0.5, 'rgba(255, 200, 100, 0.22)');
      innerFlare.addColorStop(1, 'rgba(255, 190, 85, 0)');
      bCtx.fillStyle = innerFlare;
      bCtx.beginPath();
      bCtx.arc(lensX, lensY, 36, 0, Math.PI * 2);
      bCtx.fill();

      const coreGlare = bCtx.createRadialGradient(
        lensX,
        lensY,
        0,
        lensX,
        lensY,
        14
      );
      coreGlare.addColorStop(0, '#FFFDF4');
      coreGlare.addColorStop(0.55, 'rgba(255, 248, 218, 0.65)');
      coreGlare.addColorStop(1, 'rgba(255, 232, 175, 0)');
      bCtx.fillStyle = coreGlare;
      bCtx.beginPath();
      bCtx.arc(lensX, lensY, 14, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.restore();

      const perpX = -Math.sin(aimAngle);
      const perpY = Math.cos(aimAngle);
      return {
        cx: lensX,
        cy: lensY,
        angle: aimAngle,
        perpX,
        perpY,
      };
    }

    function createSpotlightBeamCanvas() {
      const bw = 600;
      const bh = 900;
      const raw = document.createElement('canvas');
      raw.width = bw;
      raw.height = bh;
      const rCtx = raw.getContext('2d');
      if (!rCtx) return raw;

      const layers = [
        {
          halfDeg: 26,
          yEnd: 820,
          topColor: 'rgba(255, 196, 92, 0.06)',
          midColor: 'rgba(255, 196, 92, 0.025)',
        },
        {
          halfDeg: 19,
          yEnd: 760,
          topColor: 'rgba(255, 210, 115, 0.11)',
          midColor: 'rgba(255, 210, 115, 0.045)',
        },
        {
          halfDeg: 13,
          yEnd: 680,
          topColor: 'rgba(255, 224, 148, 0.18)',
          midColor: 'rgba(255, 224, 148, 0.07)',
        },
        {
          halfDeg: 8,
          yEnd: 580,
          topColor: 'rgba(255, 238, 186, 0.28)',
          midColor: 'rgba(255, 238, 186, 0.10)',
        },
        {
          halfDeg: 4,
          yEnd: 320,
          topColor: 'rgba(255, 250, 228, 0.45)',
          midColor: 'rgba(255, 250, 228, 0.16)',
        },
      ];

      for (let li = 0; li < layers.length; li++) {
        const lyr = layers[li];
        const rad = (lyr.halfDeg * Math.PI) / 180;
        const halfW = Math.tan(rad) * lyr.yEnd;
        const g = rCtx.createLinearGradient(300, 0, 300, lyr.yEnd);
        g.addColorStop(0, lyr.topColor);
        g.addColorStop(0.45, lyr.midColor);
        g.addColorStop(1, 'rgba(255, 190, 85, 0)');
        rCtx.fillStyle = g;
        rCtx.beginPath();
        rCtx.moveTo(286, 0);
        rCtx.lineTo(314, 0);
        rCtx.lineTo(300 + halfW, lyr.yEnd);
        rCtx.lineTo(300 - halfW, lyr.yEnd);
        rCtx.closePath();
        rCtx.fill();
      }

      const out = document.createElement('canvas');
      out.width = bw;
      out.height = bh;
      const oCtx = out.getContext('2d');
      if (!oCtx) return raw;

      oCtx.save();
      if (typeof oCtx.filter !== 'undefined') oCtx.filter = 'blur(26px)';
      oCtx.drawImage(raw, 0, 0);
      oCtx.restore();

      oCtx.save();
      oCtx.globalCompositeOperation = 'destination-in';
      const falloff = oCtx.createLinearGradient(0, 0, 0, bh);
      for (let si = 0; si <= 10; si++) {
        const t = si / 10;
        const d = t * bh;
        const invSq = 1 / (1 + 5.5 * Math.pow(d / bh, 2));
        const edgeTaper = t > 0.85 ? clamp((1 - t) / 0.15, 0, 1) : 1;
        falloff.addColorStop(
          t,
          `rgba(255, 255, 255, ${(invSq * edgeTaper).toFixed(4)})`
        );
      }
      oCtx.fillStyle = falloff;
      oCtx.fillRect(0, 0, bw, bh);
      oCtx.restore();

      return out;
    }

    const spotlightBeamSprite = createSpotlightBeamCanvas();

    function drawOpticalBeamSprite(bCtx, lens, targetX, targetY) {
      const distToPig = Math.max(
        80,
        Math.hypot(targetX - lens.cx, targetY - lens.cy)
      );
      const beamLen = clamp(distToPig * 2.05, 680, 1020);
      const beamW = beamLen * (600 / 900);

      bCtx.save();
      bCtx.translate(lens.cx, lens.cy);
      bCtx.rotate(lens.angle - Math.PI * 0.5);
      bCtx.drawImage(spotlightBeamSprite, -beamW * 0.5, 0, beamW, beamLen);
      bCtx.restore();

      return beamLen;
    }

    const staticBeamCanvas = document.createElement('canvas');
    const staticBeamCache = {
      vw: 0,
      vh: 0,
      dpr: 0,
      tx: -9999,
      ty: -9999,
      r: 0,
      leftLens: null,
      rightLens: null,
      leftLen: 0,
      rightLen: 0,
    };

    function drawCornerBeams(now, dt, targetX, targetY, R) {
      const st = animRef.current;
      const dpr = getCanvas2dDpr();
      const vw = layoutMetrics.vw;
      const vh = layoutMetrics.vh;
      const pw = Math.round(vw * dpr);
      const ph = Math.round(vh * dpr);
      if (beamCanvas.width !== pw || beamCanvas.height !== ph) {
        beamCanvas.width = pw;
        beamCanvas.height = ph;
      }
      const bCtx = beamCanvas.getContext('2d');
      if (!bCtx) return;

      const needsRebuild =
        staticBeamCache.vw !== vw ||
        staticBeamCache.vh !== vh ||
        staticBeamCache.dpr !== dpr ||
        Math.abs(staticBeamCache.tx - targetX) > 0.35 ||
        Math.abs(staticBeamCache.ty - targetY) > 0.35 ||
        Math.abs(staticBeamCache.r - R) > 0.35;

      if (needsRebuild) {
        if (staticBeamCanvas.width !== pw || staticBeamCanvas.height !== ph) {
          staticBeamCanvas.width = pw;
          staticBeamCanvas.height = ph;
        }
        const sbCtx = staticBeamCanvas.getContext('2d');
        if (sbCtx) {
          sbCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          sbCtx.clearRect(0, 0, vw, vh);

          const leftX = vw < 640 ? 28 : 34;
          const rightX = vw - leftX;
          const headY = 24;

          const leftLens = drawStageHeadlight(
            sbCtx,
            leftX,
            headY,
            targetX,
            targetY
          );
          const rightLens = drawStageHeadlight(
            sbCtx,
            rightX,
            headY,
            targetX,
            targetY
          );

          sbCtx.save();
          sbCtx.globalCompositeOperation = 'screen';
          const leftLen = drawOpticalBeamSprite(
            sbCtx,
            leftLens,
            targetX,
            targetY
          );
          const rightLen = drawOpticalBeamSprite(
            sbCtx,
            rightLens,
            targetX,
            targetY
          );

          const poolGrad = sbCtx.createRadialGradient(
            targetX,
            targetY,
            R * 0.14,
            targetX,
            targetY,
            R * 1.32
          );
          poolGrad.addColorStop(0, 'rgba(255, 210, 115, 0.18)');
          poolGrad.addColorStop(0.58, 'rgba(255, 190, 85, 0.06)');
          poolGrad.addColorStop(1, 'rgba(255, 190, 85, 0)');
          sbCtx.fillStyle = poolGrad;
          sbCtx.beginPath();
          sbCtx.arc(targetX, targetY, R * 1.32, 0, Math.PI * 2);
          sbCtx.fill();

          const floorY = vh * 0.72;
          const floorGrad = sbCtx.createRadialGradient(
            vw * 0.5,
            floorY,
            20,
            vw * 0.5,
            floorY,
            vw * 0.44
          );
          floorGrad.addColorStop(0, 'rgba(255, 190, 85, 0.09)');
          floorGrad.addColorStop(0.55, 'rgba(255, 190, 85, 0.03)');
          floorGrad.addColorStop(1, 'rgba(255, 190, 85, 0)');
          sbCtx.fillStyle = floorGrad;
          sbCtx.beginPath();
          sbCtx.arc(vw * 0.5, floorY, vw * 0.44, 0, Math.PI * 2);
          sbCtx.fill();
          sbCtx.restore();

          staticBeamCache.vw = vw;
          staticBeamCache.vh = vh;
          staticBeamCache.dpr = dpr;
          staticBeamCache.tx = targetX;
          staticBeamCache.ty = targetY;
          staticBeamCache.r = R;
          staticBeamCache.leftLens = leftLens;
          staticBeamCache.rightLens = rightLens;
          staticBeamCache.leftLen = leftLen;
          staticBeamCache.rightLen = rightLen;
        }
      }

      bCtx.setTransform(1, 0, 0, 1, 0, 0);
      bCtx.clearRect(0, 0, pw, ph);
      bCtx.drawImage(staticBeamCanvas, 0, 0);
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cachedLeftLens = staticBeamCache.leftLens;
      const cachedRightLens = staticBeamCache.rightLens;
      const cachedLeftLen = staticBeamCache.leftLen;
      const cachedRightLen = staticBeamCache.rightLen;
      if (!cachedLeftLens || !cachedRightLens) return;

      const moteHalfAngle = (17 * Math.PI) / 180;
      for (let mi = 0; mi < st.beamMotes.length; mi++) {
        const m = st.beamMotes[mi];
        if (!reducedMotion) {
          m.v += m.speed * dt;
          if (m.v > 0.88) m.v = 0.04;
        }
        const uOsc = clamp(
          m.u + Math.sin(now * 0.0007 + m.phase) * 0.06,
          0.04,
          0.96
        );
        const lens = m.side === -1 ? cachedLeftLens : cachedRightLens;
        const bLen =
          (m.side === -1 ? cachedLeftLen : cachedRightLen) * 0.88;
        const axialDist = bLen * m.v;
        const coneHalfW = 14 + Math.tan(moteHalfAngle) * axialDist;
        const lateralOffset = (uOsc * 2 - 1) * coneHalfW;

        const mx =
          lens.cx +
          Math.cos(lens.angle) * axialDist +
          lens.perpX * lateralOffset;
        const my =
          lens.cy +
          Math.sin(lens.angle) * axialDist +
          lens.perpY * lateralOffset;
        const dLamp = Math.hypot(mx - lens.cx, my - lens.cy);

        const lateralNorm = Math.abs(uOsc * 2 - 1);
        const penumbraFade = Math.max(0, 1 - lateralNorm * lateralNorm);
        const invAlpha =
          clamp(160 / (dLamp + 55), 0.06, 0.78) *
          penumbraFade *
          Math.sin(m.v * Math.PI);

        bCtx.fillStyle = `rgba(255, 240, 196, ${invAlpha.toFixed(3)})`;
        bCtx.beginPath();
        bCtx.arc(mx, my, m.r, 0, Math.PI * 2);
        bCtx.fill();
      }
    }

    function drawPiggyScene(now) {
      const st = animRef.current;
      const dt = st.lastFrameTime
        ? clamp((now - st.lastFrameTime) / 1000, 0.001, 0.05)
        : 0.016;
      st.lastFrameTime = now;

      const dpr = getCanvas2dDpr();
      const w = layoutMetrics.vw;
      const h = layoutMetrics.vh;
      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const pAlpha = expDamp(5.0, dt);
      st.parallaxX += (st.parallaxTargetX - st.parallaxX) * pAlpha;
      st.parallaxY += (st.parallaxTargetY - st.parallaxY) * pAlpha;

      const sw = layoutMetrics.sw;
      const sh = layoutMetrics.sh;
      const stageOffsetX = layoutMetrics.stageOffsetX;
      const stageOffsetY = layoutMetrics.stageOffsetY;

      const drawSize = Math.min(sw * 1.12, sh * 1.24);
      const imgX = stageOffsetX + (sw - drawSize) * 0.5 + st.parallaxX;
      const imgY = stageOffsetY + (sh - drawSize) * 0.5 + st.parallaxY;
      const centerX = imgX + drawSize * 0.5;
      const centerY = imgY + drawSize * 0.51;
      const R = drawSize * 0.295;

      drawCornerBeams(now, dt, centerX, centerY, R);

      if (st.started && !st.locked) {
        const elapsedSec = Math.max(0, (now - st.startTime) / 1000);
        st.elapsed = elapsedSec;

        if (elapsedSec >= DURATION) {
          st.elapsed = DURATION;
          st.locked = true;
          st.fallingNotes = [];
          setDigitState({ digits: ['3', '0', '0', '0', '0'], flip: 0 });
          setIsLocked(true);
          setIsRunning(false);
        } else {
          if (now - st.lastDigitUpdate >= 55) {
            st.lastDigitUpdate = now;
            const randomAmount = Math.floor(10000 + Math.random() * 10001);
            const nextDigits = String(randomAmount).split('');
            setDigitState((prev) => ({
              digits: nextDigits,
              flip: prev.flip === 0 ? 1 : 0,
            }));
          }

          if (
            now - st.lastSpawnTime >= 140 &&
            st.fallingNotes.length < perf.piggyMaxNotes
          ) {
            st.lastSpawnTime = now;
            const zDepth = 0.18 + Math.random() * 0.82;
            st.fallingNotes.push({
              x: centerX + (Math.random() - 0.5) * (R * 0.28),
              y: centerY - R * 0.78,
              z: zDepth,
              vx: (Math.random() - 0.5) * 42,
              vy: 108 + Math.random() * 68,
              flutterFreq: 2.3 + Math.random() * 2.1,
              flutterAmp: 34 + Math.random() * 34,
              phase: Math.random() * Math.PI * 2,
              rx: Math.random() * Math.PI * 2,
              ry: Math.random() * Math.PI * 2,
              rz: (Math.random() - 0.5) * 0.9,
              vrx: 2.6 + Math.random() * 3.4,
              vry: (Math.random() - 0.5) * 3.6,
              vrz: (Math.random() - 0.5) * 2.4,
              variant: Math.floor(Math.random() * 5),
              settled: false,
              settleAge: 0,
            });
          }
        }
      }

      const progress = clamp(st.elapsed / DURATION, 0, 1);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Minimal sparse pinpoint stars in upper background
      for (let si = 0; si < st.stars.length; si++) {
        const star = st.stars[si];
        const twinkle = 0.65 + 0.35 * Math.sin(now * 0.0018 + star.phase);
        ctx.fillStyle = `rgba(220, 238, 255, ${(star.a * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.nx * w, star.ny * h * 0.72, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4 taut metallic steel suspension ropes suspended cleanly from bottom of centered Title Card
      const ropeY0 = layoutMetrics.hasTitleCard
        ? Math.min(layoutMetrics.ropeTopY, centerY - R * 0.55)
        : 0;
      const cableSpecs = [
        { x: imgX + drawSize * 0.246, yEnd: imgY + drawSize * 0.327 },
        { x: imgX + drawSize * 0.456, yEnd: imgY + drawSize * 0.273 },
        { x: imgX + drawSize * 0.560, yEnd: imgY + drawSize * 0.358 },
        { x: imgX + drawSize * 0.766, yEnd: imgY + drawSize * 0.347 },
      ];
      for (let ci = 0; ci < cableSpecs.length; ci++) {
        const cab = cableSpecs[ci];
        const yStart = Math.min(ropeY0, cab.yEnd - 8);
        const ropeGrad = ctx.createLinearGradient(cab.x, yStart, cab.x, cab.yEnd);
        ropeGrad.addColorStop(0, 'rgba(147, 197, 253, 0.55)');
        ropeGrad.addColorStop(0.28, '#6D839A');
        ropeGrad.addColorStop(0.62, 'rgba(255, 232, 178, 0.56)');
        ropeGrad.addColorStop(1, '#9EB2C6');

        ctx.strokeStyle = ropeGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cab.x, yStart);
        ctx.lineTo(cab.x, cab.yEnd);
        ctx.stroke();

        const specGrad = ctx.createLinearGradient(cab.x, yStart, cab.x, cab.yEnd);
        specGrad.addColorStop(0, 'rgba(255, 232, 178, 0.22)');
        specGrad.addColorStop(0.45, 'rgba(255, 232, 178, 0.55)');
        specGrad.addColorStop(1, 'rgba(255, 244, 210, 0.68)');
        ctx.strokeStyle = specGrad;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cab.x - 0.65, yStart);
        ctx.lineTo(cab.x - 0.65, cab.yEnd);
        ctx.stroke();

        if (layoutMetrics.hasTitleCard) {
          ctx.fillStyle = '#0D2235';
          ctx.strokeStyle = '#9EB2C6';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(cab.x, yStart + 1.5, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.strokeStyle = '#FFBE55';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cab.x, cab.yEnd, 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      function getWavyPileY(x, baseCenterX, baseCenterY, baseR, prog, elapsedSec) {
        const envelope = Math.sin(Math.PI * prog);
        const baseY = baseCenterY + baseR * 1.1 - prog * (baseR * 2.16);
        const dx = x - baseCenterX;
        const wave1 =
          Math.sin(dx * 0.02 + elapsedSec * 1.2) * (baseR * 0.1) * envelope;
        const wave2 =
          Math.cos(dx * 0.042 - elapsedSec * 1.65) * (baseR * 0.055) * envelope;
        const moundCenter = Math.sin(elapsedSec * 0.95) * (baseR * 0.22);
        const heapBulge =
          -Math.exp(-Math.pow((dx - moundCenter) / (baseR * 0.52), 2)) *
          (baseR * 0.14) *
          envelope;
        const crinkle =
          (Math.sin(dx * 0.18 + elapsedSec * 2.1) * 2.2 +
            Math.cos(dx * 0.31 - elapsedSec * 1.5) * 1.5) *
          envelope;
        return baseY + wave1 + wave2 + heapBulge + crinkle;
      }

      const emptyReady = imgEmpty.complete && imgEmpty.naturalWidth > 0;
      const fullReady = imgFull.complete && imgFull.naturalWidth > 0;
      const texEmpty = st.texEmpty || imgEmpty;
      const texFull = st.texFull || imgFull;

      if (emptyReady) {
        const compSize = Math.max(256, Math.round(drawSize));
        if (!st.compCanvas) {
          st.compCanvas = document.createElement('canvas');
        }
        if (
          st.compCanvas.width !== compSize ||
          st.compCanvas.height !== compSize
        ) {
          st.compCanvas.width = compSize;
          st.compCanvas.height = compSize;
        }
        const cCtx = st.compCanvas.getContext('2d');
        if (cCtx) {
          cCtx.clearRect(0, 0, compSize, compSize);
          cCtx.globalCompositeOperation = 'source-over';
          cCtx.drawImage(texEmpty, 0, 0, compSize, compSize);

          const cCenterX = compSize * 0.5;
          const cCenterY = compSize * 0.51;
          const cR = compSize * 0.292;

          if (fullReady && progress > 0.005) {
            cCtx.save();
            cCtx.beginPath();
            cCtx.arc(cCenterX, cCenterY, cR * 0.94, 0, Math.PI * 2);
            cCtx.clip();

            cCtx.beginPath();
            const cLeft = cCenterX - cR * 1.05;
            const cRight = cCenterX + cR * 1.05;
            cCtx.moveTo(cLeft, cCenterY + cR * 1.15);
            for (let ux = cLeft; ux <= cRight; ux += 4) {
              cCtx.lineTo(
                ux,
                getWavyPileY(ux, cCenterX, cCenterY, cR, progress, st.elapsed)
              );
            }
            cCtx.lineTo(cRight, cCenterY + cR * 1.15);
            cCtx.closePath();
            cCtx.clip();

            cCtx.drawImage(texFull, 0, 0, compSize, compSize);
            cCtx.restore();
          }

          ctx.drawImage(st.compCanvas, imgX, imgY, drawSize, drawSize);
        }
      }

      // Layer 3: Strictly Inside-Only Glass Cavity (wavy surface + tumbling banknotes)
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, R * 0.94, 0, Math.PI * 2);
      ctx.clip();

      if (progress > 0.03 && progress < 0.97) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        const wLeft = centerX - R * 1.05;
        const wRight = centerX + R * 1.05;
        for (let wx = wLeft; wx <= wRight; wx += 4) {
          const wy = getWavyPileY(wx, centerX, centerY, R, progress, st.elapsed);
          if (wx === wLeft) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.strokeStyle = 'rgba(255, 226, 152, 0.14)';
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 240, 196, 0.34)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        // Layered double-shingle crest of 32 overlapping bills along the wavy mound edge
        const heroW = clamp(R * 0.31, 30, 48);
        const heroH = heroW * 0.5;
        for (let hi = 0; hi < st.heroRidgeBills.length; hi++) {
          const hb = st.heroRidgeBills[hi];
          const hx = centerX + hb.nx * R * 0.88;
          const impactAge = st.elapsed - st.crestImpactTime;
          let crestBob = 0;
          if (impactAge >= 0 && impactAge < 0.45) {
            const distImpact = Math.abs(hb.nx - st.crestImpactX);
            if (distImpact < 0.36) {
              crestBob =
                Math.sin((impactAge / 0.45) * Math.PI) *
                (1 - distImpact / 0.36) *
                4.2;
            }
          }
          const hy =
            getWavyPileY(hx, centerX, centerY, R, progress, st.elapsed) +
            hb.dy * 0.48 +
            crestBob;
          const yLeft = getWavyPileY(
            hx - 6,
            centerX,
            centerY,
            R,
            progress,
            st.elapsed
          );
          const yRight = getWavyPileY(
            hx + 6,
            centerX,
            centerY,
            R,
            progress,
            st.elapsed
          );
          const slopeAngle = Math.atan2(yRight - yLeft, 12) + hb.angle;
          const crestShade = 0.66 + 0.34 * hb.z;
          const crestSheen = Math.max(0, hb.z - 0.55) * 0.55;
          drawSpriteNote(
            ctx,
            sprites[hb.variant],
            hx,
            hy,
            heroW * hb.scale,
            heroH * hb.scale,
            slopeAngle,
            1.0,
            hb.tiltScale,
            0,
            crestShade,
            crestSheen,
            0.96
          );
        }
      }

      const fallW = clamp(R * 0.26, 25, 40);
      const fallH = fallW * 0.5;
      const moundX = centerX + Math.sin(st.elapsed * 1.05) * (R * 0.26);
      st.fallingNotes.sort((a, b) => a.z - b.z);

      for (let fi = st.fallingNotes.length - 1; fi >= 0; fi--) {
        const fn = st.fallingNotes[fi];
        if (!fn.settled) {
          fn.vx = fn.vx * Math.pow(0.92, dt * 60);
          fn.y += fn.vy * dt;
          fn.x +=
            (fn.vx +
              (moundX - fn.x) * 0.3 +
              Math.sin(st.elapsed * fn.flutterFreq + fn.phase) *
                fn.flutterAmp) *
            dt;
          fn.x = clamp(fn.x, centerX - R * 0.8, centerX + R * 0.8);
          fn.rx += fn.vrx * dt;
          fn.ry += fn.vry * dt;
          fn.rz += fn.vrz * dt;

          const surfaceY = getWavyPileY(
            fn.x,
            centerX,
            centerY,
            R,
            progress,
            st.elapsed
          );
          if (fn.y >= surfaceY) {
            fn.settled = true;
            fn.y = surfaceY;
            fn.vy = -(22 + Math.random() * 24);
            fn.vrx *= 0.28;
            fn.vry *= 0.28;
            fn.vrz *= 0.28;
            st.crestImpactTime = st.elapsed;
            st.crestImpactX = (fn.x - centerX) / R;
          } else if (fn.y > centerY + R * 0.96) {
            st.fallingNotes.splice(fi, 1);
            continue;
          }
        } else {
          fn.settleAge += dt;
          fn.vy += 180 * dt;
          fn.y += fn.vy * dt;
          const surfaceY = getWavyPileY(
            fn.x,
            centerX,
            centerY,
            R,
            progress,
            st.elapsed
          );
          if (fn.y > surfaceY + 4) {
            fn.y = surfaceY + 4;
            fn.vy = 0;
          }
          fn.rz += fn.vrz * dt;
          if (fn.settleAge >= 0.5) {
            st.fallingNotes.splice(fi, 1);
            continue;
          }
        }

        const scaleY =
          (0.24 + 0.76 * Math.abs(Math.cos(fn.rx))) *
          Math.sign(Math.cos(fn.rx) || 1);
        const scaleX = 0.48 + 0.52 * Math.cos(fn.ry);
        const skewX = Math.sin(fn.rx) * Math.sin(fn.ry) * 0.26;
        const lightFacing = Math.abs(Math.cos(fn.rx) * Math.cos(fn.ry));
        const depthFactor = 0.74 + 0.34 * fn.z;
        const edgeShade = (0.48 + 0.52 * lightFacing) * (0.72 + 0.28 * fn.z);
        const sheen =
          Math.max(0, lightFacing - 0.65) * (0.4 + 0.6 * fn.z);
        const settleAlpha = fn.settled ? Math.max(0, 1 - fn.settleAge / 0.5) : 1;

        drawSpriteNote(
          ctx,
          sprites[fn.variant],
          fn.x,
          fn.y,
          fallW * depthFactor,
          fallH * depthFactor,
          fn.rz,
          scaleX,
          scaleY,
          skewX,
          edgeShade,
          sheen,
          settleAlpha
        );
      }
      ctx.restore();

      // Layer 4: Translucent Glass-Enclosure Shading, Specular Reflections & Golden Fresnel Rim
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, R * 0.94, 0, Math.PI * 2);
      ctx.clip();

      const innerRefract = ctx.createRadialGradient(
        centerX - R * 0.14,
        centerY - R * 0.18,
        R * 0.22,
        centerX,
        centerY,
        R * 0.95
      );
      innerRefract.addColorStop(0, 'rgba(255, 250, 232, 0.04)');
      innerRefract.addColorStop(0.68, 'rgba(6, 20, 34, 0.04)');
      innerRefract.addColorStop(1, 'rgba(2, 10, 18, 0.42)');
      ctx.fillStyle = innerRefract;
      ctx.fillRect(centerX - R, centerY - R, R * 2, R * 2);

      // Soft translucent crystal highlight curve over enclosed currency
      const domeGlaze = ctx.createLinearGradient(
        centerX - R * 0.72,
        centerY - R * 0.85,
        centerX + R * 0.25,
        centerY + R * 0.12
      );
      domeGlaze.addColorStop(0, 'rgba(255, 250, 232, 0.15)');
      domeGlaze.addColorStop(0.45, 'rgba(255, 232, 170, 0.05)');
      domeGlaze.addColorStop(1, 'rgba(255, 232, 170, 0)');
      ctx.fillStyle = domeGlaze;
      ctx.beginPath();
      ctx.ellipse(
        centerX - R * 0.2,
        centerY - R * 0.34,
        R * 0.64,
        R * 0.36,
        -0.42,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.lineCap = 'round';

      // Soft outer halo stroke
      ctx.strokeStyle = 'rgba(255, 190, 85, 0.22)';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, R, 0, Math.PI * 2);
      ctx.stroke();

      const rimGrad = ctx.createLinearGradient(
        centerX - R,
        centerY - R,
        centerX + R,
        centerY + R
      );
      rimGrad.addColorStop(0, '#FFF8DC');
      rimGrad.addColorStop(0.28, '#FFBE55');
      rimGrad.addColorStop(0.55, '#D9821E');
      rimGrad.addColorStop(0.82, '#FFBE55');
      rimGrad.addColorStop(1, '#FFF8DC');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(centerX, centerY, R, 0, Math.PI * 2);
      ctx.stroke();

      const leftRimGrad = ctx.createLinearGradient(
        centerX + Math.cos((-158 * Math.PI) / 180) * R,
        centerY + Math.sin((-158 * Math.PI) / 180) * R,
        centerX + Math.cos((-102 * Math.PI) / 180) * R,
        centerY + Math.sin((-102 * Math.PI) / 180) * R
      );
      leftRimGrad.addColorStop(0, 'rgba(255, 250, 224, 0)');
      leftRimGrad.addColorStop(0.5, 'rgba(255, 248, 214, 0.92)');
      leftRimGrad.addColorStop(1, 'rgba(255, 190, 85, 0)');
      ctx.strokeStyle = leftRimGrad;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(
        centerX,
        centerY,
        R,
        (-158 * Math.PI) / 180,
        (-102 * Math.PI) / 180
      );
      ctx.stroke();

      const rightRimGrad = ctx.createLinearGradient(
        centerX + Math.cos((-78 * Math.PI) / 180) * R,
        centerY + Math.sin((-78 * Math.PI) / 180) * R,
        centerX + Math.cos((-22 * Math.PI) / 180) * R,
        centerY + Math.sin((-22 * Math.PI) / 180) * R
      );
      rightRimGrad.addColorStop(0, 'rgba(255, 190, 85, 0)');
      rightRimGrad.addColorStop(0.5, 'rgba(255, 248, 214, 0.92)');
      rightRimGrad.addColorStop(1, 'rgba(255, 250, 224, 0)');
      ctx.strokeStyle = rightRimGrad;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, R, (-78 * Math.PI) / 180, (-22 * Math.PI) / 180);
      ctx.stroke();

      // Inner crystal glass specular streaks
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(
        centerX,
        centerY,
        R * 0.87,
        (-148 * Math.PI) / 180,
        (-112 * Math.PI) / 180
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 240, 196, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(
        centerX,
        centerY,
        R * 0.87,
        (-68 * Math.PI) / 180,
        (-32 * Math.PI) / 180
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 224, 0.14)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(
        centerX,
        centerY + R * 0.04,
        R * 0.72,
        (-132 * Math.PI) / 180,
        (-48 * Math.PI) / 180
      );
      ctx.stroke();
      ctx.restore();
    }

    function tick(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }
      drawPiggyScene(now);
      if (isActive) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    }

    function startLoop() {
      if (rafId === 0 && isActive) {
        animRef.current.lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    imgEmpty.onload = () => {
      animRef.current.texEmpty = processPiggyTexture(imgEmpty);
      drawPiggyScene(performance.now());
    };
    imgEmpty.onerror = () => {
      animRef.current.texEmpty = null;
    };
    imgFull.onload = () => {
      animRef.current.texFull = processPiggyTexture(imgFull);
      drawPiggyScene(performance.now());
    };
    imgFull.onerror = () => {
      animRef.current.texFull = null;
    };
    const stopProximity = observeProximity(sectionEl, loadPiggyImages, '600px 0px');
    drawPiggyScene(performance.now());

    const stopResize = observeResize(vaultEl, () => {
      measureLayout();
      drawPiggyScene(performance.now());
    });
    window.addEventListener('scroll', measureLayout, { passive: true });

    const stopGate = createVisibilityGate(
      sectionEl,
      (active) => {
        isActive = active;
        const st = animRef.current;
        const now = performance.now();
        if (active) {
          measureLayout();
          if (!st.started && !reducedMotion) {
            st.started = true;
            st.startTime = now;
            st.lastFrameTime = now;
            setIsRunning(true);
          } else if (st.pausedAt > 0 && st.started && !st.locked) {
            const pauseDelta = now - st.pausedAt;
            st.startTime += pauseDelta;
            st.lastDigitUpdate += pauseDelta;
            st.lastSpawnTime += pauseDelta;
            st.pausedAt = 0;
          }
          startLoop();
        } else {
          if (st.started && !st.locked && st.pausedAt === 0) {
            st.pausedAt = now;
          }
          if (rafId !== 0) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { threshold: 0.15 }
    );

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopProximity();
      stopGate();
      stopResize();
      window.removeEventListener('scroll', measureLayout);
      vaultEl.removeEventListener('pointermove', onPointerMove);
      vaultEl.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [reducedMotion]);

  return (
    <section
      id="prizes"
      ref={sectionRef}
      className="section-contain relative z-20 pt-[76px] pb-6 sm:pb-8 lg:pb-10 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div
          ref={vaultRef}
          className="vault-section lg:h-[calc(100svh-104px)] min-h-0 rounded-[24px] sm:rounded-[30px] border border-[#93C5FD]/22 p-5 sm:p-7 lg:py-6 lg:px-9 flex flex-col justify-between overflow-hidden relative"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, #0c1f33 0%, #061321 55%, #030a12 100%)',
            isolation: 'isolate',
          }}
        >
          {/* Full-Vault Piggy Bank Canvas */}
          <canvas
            ref={canvasRef}
            aria-label="Suspended crystal glass piggy bank filling with golden currency over 10 seconds"
            className="absolute inset-0 w-full h-full z-10 pointer-events-none block"
          />

          {/* Physical Corner Stage Headlights & Volumetric Cones */}
          <canvas
            ref={beamCanvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full z-20 pointer-events-none"
          />

          {/* Centered Overhead Mounting Title Card (keeps corner spotlights unobstructed) */}
          <div className="shrink-0 flex justify-center relative z-30 mt-5 sm:mt-0">
            <div
              ref={titleCardRef}
              className="mx-auto w-fit max-w-[228px] sm:max-w-[92%] text-center px-4 py-2 sm:px-8 sm:py-3 rounded-2xl bg-[#021220]/92 border border-[#93C5FD]/25 shadow-[0_12px_32px_rgba(0,6,14,0.68)] backdrop-blur-md"
            >
              <div className="font-mono text-[9.5px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.22em] text-[#FDE6B8]">
                {'05 \u2022 PRIZE POOL & HONORS'}
              </div>
              <h2
                className="text-xl sm:text-3xl lg:text-[2.1rem] leading-tight tracking-[-0.025em] text-white font-normal mt-0.5"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                The Grand Prize Vault
              </h2>
            </div>
          </div>

          {/* 12-Column Vault Stage (Large Piggy Bank + 2 Crisp Centered Stat Cards) */}
          <div className="flex-1 min-h-0 grid grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-5 items-center px-0 sm:px-4 pb-1 relative z-20 mt-1 sm:mt-0">
            {/* Left Side Card */}
            <div className="col-span-1 lg:col-span-3 order-2 lg:order-1 rounded-2xl bg-[#041424]/82 border border-white/12 p-4 sm:p-5 backdrop-blur-md text-center flex flex-col items-center justify-center">
              <div className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.18em] text-[#FFBE55]">
                MERIT PRIZE POOL
              </div>
              <h3
                className="text-xl sm:text-2xl text-white font-normal mt-1 tabular-nums"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                {'\u20b930,000'}
              </h3>
              <p className="hidden sm:block text-xs text-[#DCE8F4] leading-relaxed mt-1.5">
                Cash awards for top finalists &amp; standout SDG builds.
              </p>
            </div>

            {/* Center Column: Large Piggy Bank + Compact 5-Card 30000 Displayer + Replay Button */}
            <div className="col-span-2 lg:col-span-6 order-1 lg:order-2 flex flex-col items-center justify-between h-full min-h-0">
              <div
                ref={stageSpacerRef}
                aria-hidden="true"
                className="flex-1 min-h-[220px] sm:min-h-[260px] lg:min-h-[190px] w-full relative z-10 pointer-events-none"
              />
              <div className="shrink-0 relative z-20 -mt-1 pb-0.5 flex flex-col items-center">
                <div className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#FDE6B8] px-3 py-0.5 rounded-full bg-[#041526]/90 border border-[#FFBE55]/45 mb-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.6)]">
                  {'INR \u2022 \u20b9 PRIZE POOL'}
                </div>
                <div className="flex items-center justify-center gap-2 sm:gap-2.5">
                  {digits.map((digit, dIdx) => {
                    const tickY =
                      isRunning && !isLocked
                        ? tickFlip === 0
                          ? '-1.5px'
                          : '1.5px'
                        : '0px';
                    return (
                      <div
                        key={dIdx}
                        style={{
                          background:
                            'linear-gradient(180deg, #061A2E 0%, #020C17 50%, #051628 100%)',
                          boxShadow: isLocked
                            ? 'inset 0 1px 0 rgba(255, 240, 196, 0.35), 0 14px 32px rgba(0, 0, 0, 0.88), 0 0 36px rgba(255, 190, 85, 0.48)'
                            : 'inset 0 1px 0 rgba(255, 240, 196, 0.35), 0 14px 32px rgba(0, 0, 0, 0.88), 0 0 24px rgba(255, 190, 85, 0.24)',
                        }}
                        className={
                          'w-[42px] h-[52px] sm:w-[50px] sm:h-[60px] md:w-[56px] md:h-[66px] rounded-2xl relative overflow-hidden flex items-center justify-center border-[1.5px] transition-all duration-300 ' +
                          (isLocked ? 'border-[#FFE8A3]' : 'border-[#FFBE55]/75')
                        }
                      >
                        {isLocked ? (
                          <span className="prize-sheen-bar" aria-hidden="true" />
                        ) : null}
                        <div
                          aria-hidden="true"
                          className="absolute inset-x-0 top-1/2 h-px bg-black/45 pointer-events-none"
                        />
                        <span
                          className="relative z-10 text-2xl sm:text-3xl md:text-[34px] leading-none font-normal tabular-nums prize-gradient-text select-none"
                          style={{
                            fontFamily: "'Instrument Serif', serif",
                            transform: `translate3d(0, ${tickY}, 0)`,
                          }}
                        >
                          {digit}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div
                  className={
                    'font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.16em] text-[#FDE6B8] mt-1.5 text-center transition-opacity duration-500 ' +
                    (isLocked ? 'opacity-100' : 'opacity-0')
                  }
                >
                  {'INR 30,000 TOTAL CASH PRIZE POOL \u2022 MERIT & TRACK HONORS'}
                </div>
                <button
                  type="button"
                  onClick={triggerReplay}
                  className="mt-1.5 liquid-glass rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#FDE6B8] hover:text-white cursor-pointer"
                >
                  Replay Vault Drop
                </button>
              </div>
            </div>

            {/* Right Side Card */}
            <div className="col-span-1 lg:col-span-3 order-3 rounded-2xl bg-[#041424]/82 border border-white/12 p-4 sm:p-5 backdrop-blur-md text-center flex flex-col items-center justify-center">
              <div className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.18em] text-[#FFBE55]">
                ROUND 2 FINALE
              </div>
              <h3
                className="text-xl sm:text-2xl text-white font-normal mt-1 tabular-nums"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                {'\u20b90 Free Entry'}
              </h3>
              <p className="hidden sm:block text-xs text-[#DCE8F4] leading-relaxed mt-1.5">
                24-hr campus sprint with Wi-Fi, power &amp; food.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
