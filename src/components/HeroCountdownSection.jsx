import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { TexturePass } from 'three/examples/jsm/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  HERO_BACKDROP_MOBILE_URL,
  HERO_BACKDROP_URL,
  MACRO_DESK_URL,
  MEADOW_SPRITE_ATLAS_URL,
  SITE_CONFIG,
  UNSTOP_URL,
} from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import { createVisibilityGate, observeResize } from '../utils/canvasLifecycle';
import { getCanvas2dDpr, getPerfProfile, getWebglDpr } from '../utils/perfProfile';

function applySrgbTexture(tex) {
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else if (THREE.sRGBEncoding) {
    tex.encoding = THREE.sRGBEncoding;
  }
  return tex;
}

function disposeShaderPass(pass) {
  if (!pass) return;
  if (typeof pass.dispose === 'function') {
    pass.dispose();
  } else {
    if (pass.material && typeof pass.material.dispose === 'function') {
      pass.material.dispose();
    }
    if (pass.fsQuad && typeof pass.fsQuad.dispose === 'function') {
      pass.fsQuad.dispose();
    }
  }
}

// =========================================================================
// PROCEDURAL 8x7 BOTANICAL SPRITE ATLAS GENERATOR (1024x896 RGBA ALPHA)
// =========================================================================
function createBotanicalSpriteAtlas() {
  const cols = 8;
  const rows = 7;
  const cellW = 128;
  const cellH = 128;
  const width = cols * cellW; // 1024
  const height = rows * cellH; // 896

  const canvasA = document.createElement('canvas');
  canvasA.width = width;
  canvasA.height = height;
  const ctx = canvasA.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  function mulberry32(seedInit) {
    let seed = seedInit;
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawCurvedStem(c, x0, y0, x1, y1, color1, color2, baseWidth, tipWidth, bend) {
    const w0 = baseWidth || 1.8;
    const w1 = tipWidth || 0.65;
    const cx = (x0 + x1) * 0.5 + (bend !== undefined ? bend : (x1 - x0) * 0.24);
    const cy = (y0 + y1) * 0.5 - Math.abs(y1 - y0) * 0.08;
    const steps = 8;
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const px0 = (1 - t0) * (1 - t0) * x0 + 2 * (1 - t0) * t0 * cx + t0 * t0 * x1;
      const py0 = (1 - t0) * (1 - t0) * y0 + 2 * (1 - t0) * t0 * cy + t0 * t0 * y1;
      const px1 = (1 - t1) * (1 - t1) * x0 + 2 * (1 - t1) * t1 * cx + t1 * t1 * x1;
      const py1 = (1 - t1) * (1 - t1) * y0 + 2 * (1 - t1) * t1 * cy + t1 * t1 * y1;
      const grad = c.createLinearGradient(px0, py0, px1, py1);
      grad.addColorStop(0, t0 < 0.45 ? color1 : color2);
      grad.addColorStop(1, color2);
      c.strokeStyle = grad;
      c.lineWidth = w0 + (w1 - w0) * ((t0 + t1) * 0.5);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(px0, py0);
      c.lineTo(px1, py1);
      c.stroke();
    }
  }

  function drawLeafBract(c, x, y, len, ang, colDark, colLight) {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    const lg = c.createLinearGradient(0, 0, len, 0);
    lg.addColorStop(0, colDark);
    lg.addColorStop(0.7, colLight);
    lg.addColorStop(1, colDark);
    c.fillStyle = lg;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.45, -len * 0.28, len, 0);
    c.quadraticCurveTo(len * 0.45, len * 0.28, 0, 0);
    c.fill();
    c.restore();
  }

  function drawLayeredBlossom(
    c,
    cx,
    cy,
    radius,
    petalCount,
    outerCol,
    innerCol,
    centerCol,
    rng,
    softMode
  ) {
    c.save();
    const halo = c.createRadialGradient(
      cx,
      cy,
      radius * 0.08,
      cx,
      cy,
      radius * (softMode ? 1.85 : 1.4)
    );
    halo.addColorStop(0, `${innerCol}${softMode ? '66' : '44'}`);
    halo.addColorStop(0.55, `${outerCol}${softMode ? '2E' : '18'}`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(cx, cy, radius * (softMode ? 1.85 : 1.4), 0, Math.PI * 2);
    c.fill();

    const droop = (rng() - 0.5) * 0.35;
    for (let layer = 0; layer < 2; layer++) {
      const count =
        layer === 0 ? petalCount : Math.max(4, Math.floor(petalCount * 0.72));
      const rScale = layer === 0 ? 1.0 : 0.66;
      for (let p = 0; p < count; p++) {
        const ang =
          (p / count) * Math.PI * 2 +
          layer * 0.39 +
          (rng() - 0.5) * 0.26 +
          droop * 0.25;
        const len = radius * rScale * (0.72 + rng() * 0.44);
        const wid = radius * rScale * (0.21 + rng() * 0.17);
        const curve = (rng() - 0.5) * wid * 0.9;

        c.save();
        c.translate(cx, cy);
        c.rotate(ang);

        const pGrad = c.createRadialGradient(len * 0.35, 0, 0.5, len * 0.5, 0, len);
        pGrad.addColorStop(0, innerCol);
        pGrad.addColorStop(0.65, outerCol);
        pGrad.addColorStop(1, `${outerCol}${softMode ? '22' : '55'}`);

        c.fillStyle = pGrad;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(
          len * 0.32,
          -wid + curve,
          len * 0.85,
          -wid * 0.72 + curve * 0.6,
          len,
          curve * 0.3
        );
        c.bezierCurveTo(
          len * 0.85,
          wid * 0.72 + curve * 0.6,
          len * 0.32,
          wid + curve,
          0,
          0
        );
        c.fill();
        c.restore();
      }
    }

    const cGrad = c.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.34);
    cGrad.addColorStop(0, centerCol);
    cGrad.addColorStop(0.75, outerCol);
    cGrad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = cGrad;
    c.beginPath();
    c.arc(cx, cy, radius * 0.34, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawTinyFlorets(c, ox, oy, baseX, baseY, count, outerCol, innerCol, rng) {
    for (let f = 0; f < count; f++) {
      const fx = ox + 22 + rng() * 84;
      const fy = oy + 18 + rng() * 62;
      drawCurvedStem(
        c,
        baseX + (rng() - 0.5) * 18,
        baseY,
        fx,
        fy,
        '#14120A',
        '#5E4B20',
        1.4,
        0.55,
        (rng() - 0.5) * 14
      );
      drawLayeredBlossom(
        c,
        fx,
        fy,
        4.5 + rng() * 4.5,
        5,
        outerCol,
        innerCol,
        '#6B3B0E',
        rng,
        false
      );
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const ox = col * cellW;
      const oy = row * cellH;
      const rng = mulberry32(row * 101 + col * 37 + 1337);

      ctx.save();
      ctx.beginPath();
      ctx.rect(ox + 2, oy + 2, cellW - 4, cellH - 4);
      ctx.clip();

      const baseX = ox + cellW * 0.5;
      const baseY = oy + cellH - 4;

      if (row === 0 || row === 1) {
        const heads = 2 + Math.floor(rng() * 3);
        for (let h = 0; h < heads; h++) {
          const hx = ox + 28 + rng() * 72;
          const hy = oy + 18 + rng() * 52;
          const sx0 = baseX + (rng() - 0.5) * 14;
          drawCurvedStem(
            ctx,
            sx0,
            baseY,
            hx,
            hy,
            '#121108',
            '#6E581E',
            1.8,
            0.65,
            (rng() - 0.5) * 16
          );
          if (rng() > 0.35) {
            drawLeafBract(
              ctx,
              (sx0 + hx) * 0.5,
              (baseY + hy) * 0.5 + 8,
              10 + rng() * 7,
              (rng() > 0.5 ? -0.45 : -2.65),
              '#202112',
              '#594B20'
            );
          }
          drawLayeredBlossom(
            ctx,
            hx,
            hy,
            11 + rng() * 9,
            7 + Math.floor(rng() * 4),
            '#F5C451',
            '#FFE89E',
            '#8A4E10',
            rng,
            false
          );
        }
        drawTinyFlorets(
          ctx,
          ox,
          oy,
          baseX,
          baseY,
          2 + Math.floor(rng() * 2),
          '#E8B339',
          '#FFF0B3',
          rng
        );
      } else if (row === 2) {
        const aHeads = 2 + Math.floor(rng() * 2);
        for (let ah = 0; ah < aHeads; ah++) {
          const ax = ox + 26 + rng() * 76;
          const ay = oy + 20 + rng() * 50;
          const sx0 = baseX + (rng() - 0.5) * 12;
          drawCurvedStem(
            ctx,
            sx0,
            baseY,
            ax,
            ay,
            '#141008',
            '#724B18',
            1.7,
            0.65,
            (rng() - 0.5) * 16
          );
          drawLayeredBlossom(
            ctx,
            ax,
            ay,
            13 + rng() * 10,
            8 + Math.floor(rng() * 4),
            '#E8922D',
            '#FFBE55',
            '#7A380A',
            rng,
            false
          );
        }
        drawTinyFlorets(
          ctx,
          ox,
          oy,
          baseX,
          baseY,
          2 + Math.floor(rng() * 3),
          '#D9821E',
          '#FFD27D',
          rng
        );
      } else if (row === 3 || row === 4) {
        const cHeads = 2 + Math.floor(rng() * 3);
        for (let ch = 0; ch < cHeads; ch++) {
          const chx = ox + 26 + rng() * 76;
          const chy = oy + 20 + rng() * 54;
          drawCurvedStem(
            ctx,
            baseX + (rng() - 0.5) * 14,
            baseY,
            chx,
            chy,
            '#14130B',
            '#665B34',
            1.6,
            0.65,
            (rng() - 0.5) * 14
          );
          drawLayeredBlossom(
            ctx,
            chx,
            chy,
            10 + rng() * 8,
            9 + Math.floor(rng() * 4),
            '#FFF4D6',
            '#FFFFFF',
            '#E5A328',
            rng,
            false
          );
        }
        drawTinyFlorets(
          ctx,
          ox,
          oy,
          baseX,
          baseY,
          2,
          '#F7E7B8',
          '#FFFFFF',
          rng
        );
      } else if (row === 5) {
        if (col === 7) {
          const sx = ox + cellW * 0.5;
          const sy = oy + cellH * 0.5;
          const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 44);
          sg.addColorStop(0, '#FFFFFF');
          sg.addColorStop(0.18, '#FFD98C');
          sg.addColorStop(0.5, 'rgba(255, 217, 140, 0.28)');
          sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 44, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Organic dark olive-bronze meadow grass blades & wheat-like seed plumes
          const blades = 8 + Math.floor(rng() * 5);
          const grassPalette = ['#3B3519', '#5A4A1E', '#2A2918', '#6B5624', '#4B3E1B'];
          for (let b = 0; b < blades; b++) {
            const bx0 = ox + 32 + rng() * 64;
            const bx1 = ox + 14 + rng() * 100;
            const by1 = oy + 12 + rng() * 62;
            const col1 = grassPalette[Math.floor(rng() * grassPalette.length)];
            const col2 = grassPalette[Math.floor(rng() * grassPalette.length)];
            drawCurvedStem(
              ctx,
              bx0,
              baseY,
              bx1,
              by1,
              '#14130B',
              col1,
              2.1,
              0.45,
              (bx1 - bx0) * 0.45
            );
            ctx.fillStyle = col2;
            ctx.beginPath();
            ctx.ellipse(bx1, by1, 1.9, 4.4, (bx1 - bx0) * 0.015, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (row === 6) {
        // Soft-focus foreground bokeh golden blooms
        const bkX = ox + 32 + rng() * 64;
        const bkY = oy + 26 + rng() * 44;
        drawCurvedStem(
          ctx,
          baseX,
          baseY,
          bkX,
          bkY,
          '#151109',
          '#523E16',
          2.6,
          1.1,
          (rng() - 0.5) * 18
        );
        drawLayeredBlossom(
          ctx,
          bkX,
          bkY,
          24 + rng() * 9,
          8,
          '#E89B2D',
          '#FFE28A',
          '#8F4D12',
          rng,
          true
        );
      }

      // Dark twilight root-shadow gradient anchored into real alpha via source-atop
      if (!(row === 5 && col === 7)) {
        const shadowTop = oy + cellH * 0.64;
        const shadowGrad = ctx.createLinearGradient(0, shadowTop, 0, oy + cellH);
        shadowGrad.addColorStop(0, 'rgba(10, 14, 16, 0)');
        shadowGrad.addColorStop(1, 'rgba(10, 14, 16, 0.86)');
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = shadowGrad;
        ctx.fillRect(ox, shadowTop, cellW, cellH * 0.36);
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.restore();
    }
  }

  // Horizontally mirrored Texture B preserving true RGBA transparency
  const canvasB = document.createElement('canvas');
  canvasB.width = width;
  canvasB.height = height;
  const ctxB = canvasB.getContext('2d');
  ctxB.clearRect(0, 0, width, height);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctxB.save();
      ctxB.translate((c + 1) * cellW, r * cellH);
      ctxB.scale(-1, 1);
      ctxB.drawImage(
        canvasA,
        c * cellW,
        r * cellH,
        cellW,
        cellH,
        0,
        0,
        cellW,
        cellH
      );
      ctxB.restore();
    }
  }

  const texA = applySrgbTexture(new THREE.CanvasTexture(canvasA));
  texA.flipY = false;
  texA.minFilter = THREE.LinearMipmapLinearFilter;
  texA.magFilter = THREE.LinearFilter;
  texA.needsUpdate = true;

  const texB = applySrgbTexture(new THREE.CanvasTexture(canvasB));
  texB.flipY = false;
  texB.minFilter = THREE.LinearMipmapLinearFilter;
  texB.magFilter = THREE.LinearFilter;
  texB.needsUpdate = true;

  return { texA, texB };
}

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
// LAYER 2: THREE.JS WEBGL GOLDEN WILDFLOWER ENGINE (REAL ALPHA + BLOOM)
// =========================================================================
function MeadowCanvas({ registerHovered, hostRef }) {
  const containerRef = useRef(null);
  const hoverRegisterRef = useRef(false);
  hoverRegisterRef.current = !!registerHovered;

  useEffect(() => {
    const container = containerRef.current;
    const hostEl = hostRef.current || container;
    if (!container || !hostEl) return undefined;

    let disposed = false;
    let contextLost = false;
    const reduced = prefersReducedMotion();
    const perf = getPerfProfile();
    const bypassBloom = perf.bypassHeroBloom;
    let dpr = getWebglDpr();
    let width = hostEl.clientWidth || window.innerWidth;
    let height = hostEl.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, width / height, 1, 80);
    camera.position.set(0, 2.35, 13.5);
    camera.lookAt(0, 1.15, -10.0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: bypassBloom ? !perf.isMobile : false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const atlasPair = createBotanicalSpriteAtlas();
    let loadedExternalTex = null;

    const count = perf.isMobile || perf.isLowPower ? 1400 : 4000;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    const sprites = new Float32Array(count * 2);
    const isGrassArr = new Float32Array(count);
    const windWeights = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      let z = -14.0 + Math.random() * 23.5;
      const depthT = (z + 14.0) / 23.5;
      const spreadX = 9.5 + (1.0 - depthT) * 16.0;
      let x = (Math.random() - 0.5) * 2.0 * spreadX;

      const dxCenter = x / 3.2;
      const dzCenter = (z - 1.5) / 4.0;
      let deskDist = Math.sqrt(dxCenter * dxCenter + dzCenter * dzCenter);

      if (deskDist < 0.85) {
        const pushAng = Math.atan2(dzCenter, dxCenter);
        x += Math.cos(pushAng) * (0.85 - deskDist) * 2.6;
        z += Math.sin(pushAng) * (0.85 - deskDist) * 1.8;
        deskDist = 0.85;
      }

      const deskHeightFactor = Math.min(
        1.0,
        Math.max(0.32, (deskDist - 0.55) / 0.85)
      );

      const terrainY =
        -0.48 +
        Math.sin(x * 0.25) * 0.14 +
        Math.cos(z * 0.22) * 0.12 -
        depthT * 0.18;

      positions[i * 3] = x;
      positions[i * 3 + 1] = terrainY;
      positions[i * 3 + 2] = z;

      const rPick = Math.random();
      let row = 5;
      let col = Math.floor(Math.random() * 8);
      let isGrass = 0.0;

      if (rPick < 0.44) {
        row = 5;
        col = Math.random() < 0.08 ? 7 : Math.floor(Math.random() * 7);
        isGrass = 1.0;
      } else if (rPick < 0.67) {
        row = 2;
      } else if (rPick < 0.83) {
        row = Math.random() < 0.5 ? 0 : 1;
      } else if (rPick < 0.94) {
        row = Math.random() < 0.5 ? 3 : 4;
      } else {
        row = 6;
      }

      sprites[i * 2] = col;
      sprites[i * 2 + 1] = row;
      isGrassArr[i] = isGrass;

      let baseSize =
        isGrass > 0.5
          ? 0.80 + Math.random() * 0.50
          : 0.76 + Math.random() * 0.54;
      if (row === 6) baseSize *= 1.24;
      scales[i] = baseSize * deskHeightFactor * (0.7 + depthT * 0.42);

      seeds[i] = Math.random();
      windWeights[i] = 0.65 + Math.random() * 0.65;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aSprite', new THREE.BufferAttribute(sprites, 2));
    geometry.setAttribute('aIsGrass', new THREE.BufferAttribute(isGrassArr, 1));
    geometry.setAttribute(
      'aWindWeight',
      new THREE.BufferAttribute(windWeights, 1)
    );

    const vertexShader = [
      'uniform float uTime;',
      'uniform float uPixelRatio;',
      'uniform float uAspect;',
      'uniform vec3 uPointerWorld;',
      'uniform vec2 uPointerVel;',
      'uniform float uPointerActive;',
      'uniform float uRepulsionStrength;',
      'uniform float uHoverGust;',
      '',
      'attribute float aScale;',
      'attribute float aSeed;',
      'attribute vec2 aSprite;',
      'attribute float aIsGrass;',
      'attribute float aWindWeight;',
      '',
      'varying vec2 vSprite;',
      'varying float vSeed;',
      'varying float vSway;',
      'varying float vIsGrass;',
      'varying float vHoverMask;',
      'varying float vMonitorRim;',
      'varying float vFogFactor;',
      'varying float vCenterMask;',
      'varying float vHorizonFade;',
      '',
      'void main() {',
      '  vec3 pos = position;',
      '',
      '  // Continuous multi-octave traveling wind gusts',
      '  float gust = sin(uTime * 1.15 + pos.x * 0.22 + pos.z * 0.18 + aSeed * 6.28) * 0.35',
      '             + sin(uTime * 0.55 + pos.x * 0.08) * 0.20;',
      '  float sway = gust * aWindWeight * (1.0 + uHoverGust * 0.35);',
      '',
      '  // Cursor radial parting + directional wake bending',
      '  vec2 toFlower = pos.xz - uPointerWorld.xz;',
      '  float dist = length(toFlower);',
      '  float radius = 2.85;',
      '  float hoverMask = (1.0 - smoothstep(0.0, radius, dist)) * uPointerActive;',
      '  vec2 repelDir = dist > 0.001 ? normalize(toFlower) : vec2(0.0, 1.0);',
      '  pos.xz += repelDir * hoverMask * uRepulsionStrength * 0.90;',
      '  pos.xz += uPointerVel * hoverMask * 0.65;',
      '  pos.y -= hoverMask * 0.10;',
      '  pos.x += sway * 0.28;',
      '',
      '  // Radial warm amber rim-light radiating from center desk monitor',
      '  float monDist = length(pos.xz - vec2(0.0, 2.8));',
      '  vMonitorRim = 1.0 - smoothstep(0.7, 6.4, monDist);',
      '',
      '  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
      '  gl_Position = projectionMatrix * mvPosition;',
      '',
      '  // Screen-space clearing around center seated builder, monitor, and book stack',
      '  vec2 ndc = gl_Position.xy / max(0.001, gl_Position.w);',
      '  float clearW = uAspect < 1.0 ? 0.58 : 0.26;',
      '  vec2 personOffset = vec2((ndc.x - 0.02) / clearW, (ndc.y + 0.44) / 0.38);',
      '  float personDist = length(personOffset);',
      '  vCenterMask = smoothstep(0.65, 1.20, personDist);',
      '',
      '  // Soft vertical screen-space feathering near meadow horizon',
      '  vHorizonFade = smoothstep(0.02, -0.22, ndc.y);',
      '',
      '  // Point size perspective',
      '  float distToCam = max(1.0, -mvPosition.z);',
      '  gl_PointSize = clamp((aScale * 265.0 * uPixelRatio) / distToCam, 5.0, 96.0 * uPixelRatio);',
      '',
      '  // Twilight fog toward distant horizon and outer flanks',
      '  float horizonFog = smoothstep(8.5, 22.0, distToCam);',
      '  float edgeFog = smoothstep(8.5, 17.0, abs(pos.x));',
      '  vFogFactor = clamp(max(horizonFog, edgeFog * 0.65), 0.0, 0.92);',
      '',
      '  vSprite = aSprite;',
      '  vSeed = aSeed;',
      '  vSway = sway + (repelDir.x * hoverMask * 0.55) + (uPointerVel.x * hoverMask * 1.4);',
      '  vIsGrass = aIsGrass;',
      '  vHoverMask = hoverMask;',
      '}',
    ].join('\n');

    const fragmentShader = [
      'uniform sampler2D uTexA;',
      'uniform sampler2D uTexB;',
      'uniform float uSpriteSheetMix;',
      'uniform float uSigmoidSteepness;',
      'uniform float uBrightnessOnTouch;',
      'uniform float uHoverGust;',
      'uniform float uAtlasOpaque;',
      'uniform float uMobileWarmth;',
      'uniform vec3 uFogColor;',
      '',
      'varying vec2 vSprite;',
      'varying float vSeed;',
      'varying float vSway;',
      'varying float vIsGrass;',
      'varying float vHoverMask;',
      'varying float vMonitorRim;',
      'varying float vFogFactor;',
      'varying float vCenterMask;',
      'varying float vHorizonFade;',
      '',
      'void main() {',
      '  if (vCenterMask < 0.02 || vHorizonFade < 0.01) discard;',
      '  vec2 uv = gl_PointCoord;',
      '',
      '  // Upright flower physics: rotate around bottom stem pivot (0.5, 1.0)',
      '  vec2 pivot = vec2(0.5, 1.0);',
      '  vec2 p = uv - pivot;',
      '  float angle = vIsGrass > 0.5 ? (vSway * 0.36 + (vSeed - 0.5) * 0.35) : (vSway * 0.28);',
      '  float c = cos(angle);',
      '  float s = sin(angle);',
      '  vec2 rotP = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + pivot;',
      '',
      '  if (rotP.x < 0.02 || rotP.x > 0.98 || rotP.y < 0.02 || rotP.y > 0.98) discard;',
      '',
      '  vec2 cellSize = vec2(1.0 / 8.0, 1.0 / 7.0);',
      '  vec2 atlasUv = (vSprite + rotP) * cellSize;',
      '',
      '  vec4 smpA = texture2D(uTexA, atlasUv);',
      '  vec4 smpB = texture2D(uTexB, atlasUv);',
      '',
      '  float mixWeight = 1.0 / (1.0 + exp(-uSigmoidSteepness * ((vSeed - 0.5) + (uSpriteSheetMix - 0.5) * 0.2)));',
      '  vec4 smp = mix(smpA, smpB, mixWeight);',
      '  vec3 rgb = smp.rgb;',
      '',
      '  // Preserve real RGBA alpha channel for dark olive-bronze grass & root shadows',
      '  float maxCh = max(rgb.r, max(rgb.g, rgb.b));',
      '  float lumAlpha = clamp((maxCh - 0.045) / 0.18, 0.0, 1.0);',
      '  float spriteAlpha = mix(smp.a, lumAlpha, uAtlasOpaque);',
      '  float alpha = spriteAlpha * vCenterMask * vHorizonFade * (1.0 - vFogFactor * 0.78);',
      '  if (alpha < 0.02) discard;',
      '',
      '  // Warm center monitor rim-light',
      '  vec3 monitorAmber = vec3(0.96, 0.68, 0.26);',
      '  rgb = mix(rgb * 0.88, monitorAmber * 0.90, vMonitorRim * 0.26);',
      '',
      '  // Natural amber lantern glow on cursor hover + CTA register shimmer',
      '  vec3 lanternAmber = vec3(1.0, 0.824, 0.49);',
      '  float touchGlow = (1.0 - vIsGrass) * uBrightnessOnTouch * vHoverMask;',
      '  rgb = mix(rgb, lanternAmber, clamp(touchGlow * 0.62, 0.0, 0.72));',
      '  rgb *= 1.0 + touchGlow * 0.55 + (uHoverGust * 0.32 + uMobileWarmth) * (1.0 - vIsGrass);',
      '',
      '  // Dissolve gently toward warm-twilight horizon',
      '  rgb = mix(rgb, mix(uFogColor, vec3(0.22, 0.17, 0.09), 0.55), vFogFactor * 0.42);',
      '',
      '  gl_FragColor = vec4(rgb, alpha);',
      '}',
    ].join('\n');

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uAspect: { value: width / height },
        uTexA: { value: atlasPair.texA },
        uTexB: { value: atlasPair.texB },
        uSpriteSheetMix: { value: 0.5 },
        uSigmoidSteepness: { value: 15.0 },
        uPointerWorld: { value: new THREE.Vector3(0, 0, 100) },
        uPointerVel: { value: new THREE.Vector2(0, 0) },
        uPointerActive: { value: 0.0 },
        uRepulsionStrength: { value: 0.48 },
        uBrightnessOnTouch: { value: 0.85 },
        uHoverGust: { value: 0.0 },
        uAtlasOpaque: { value: 0.0 },
        uMobileWarmth: { value: bypassBloom ? 0.16 : 0.0 },
        uFogColor: { value: new THREE.Color('#002B42') },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    if (MEADOW_SPRITE_ATLAS_URL) {
      const loader = new THREE.TextureLoader();
      loader.load(MEADOW_SPRITE_ATLAS_URL, (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        applySrgbTexture(loadedTex);
        loadedTex.flipY = false;
        loadedExternalTex = loadedTex;
        material.uniforms.uTexA.value = loadedTex;
        material.uniforms.uTexB.value = loadedTex;
        material.uniforms.uAtlasOpaque.value = 1.0;
      });
    }

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let sceneRT = null;
    let composerRT = null;
    let composer = null;
    let copyScenePass = null;
    let bloomPass = null;
    let compositePass = null;

    if (!bypassBloom) {
      const rtType = renderer.capabilities.isWebGL2
        ? THREE.HalfFloatType
        : THREE.UnsignedByteType;
      const rtParams = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: rtType,
      };

      const rtWidth = Math.max(1, Math.floor(width * dpr));
      const rtHeight = Math.max(1, Math.floor(height * dpr));
      sceneRT = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtParams);
      composerRT = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtParams);

      composer = new EffectComposer(renderer, composerRT);
      copyScenePass = new TexturePass(sceneRT.texture);
      copyScenePass.clear = true;
      composer.addPass(copyScenePass);

      const bloomW = Math.max(1, Math.floor(rtWidth * 0.5));
      const bloomH = Math.max(1, Math.floor(rtHeight * 0.5));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(bloomW, bloomH),
        0.32,
        0.26,
        0.52
      );
      composer.addPass(bloomPass);

      const TransparentCompositeShader = {
        uniforms: {
          tDiffuse: { value: null },
          tSceneAlpha: { value: null },
          uTime: { value: 0 },
          uGrain: { value: 0.018 },
        },
        vertexShader: [
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}',
        ].join('\n'),
        fragmentShader: [
          'uniform sampler2D tDiffuse;',
          'uniform sampler2D tSceneAlpha;',
          'uniform float uTime;',
          'uniform float uGrain;',
          'varying vec2 vUv;',
          'float rand(vec2 co) {',
          '  return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);',
          '}',
          'void main() {',
          '  vec4 tex = texture2D(tDiffuse, vUv);',
          '  float trueAlpha = texture2D(tSceneAlpha, vUv).a;',
          '  float bloomLum = max(tex.r, max(tex.g, tex.b));',
          '  float bloomAlpha = smoothstep(0.03, 0.28, bloomLum) * 0.68;',
          '  float outAlpha = clamp(max(trueAlpha, bloomAlpha), 0.0, 1.0);',
          '  float grain = (rand(vUv + fract(uTime * 0.13)) - 0.5) * uGrain;',
          '  vec3 col = max(vec3(0.0), tex.rgb + grain * outAlpha);',
          '  gl_FragColor = vec4(col, outAlpha);',
          '}',
        ].join('\n'),
      };

      compositePass = new ShaderPass(TransparentCompositeShader);
      compositePass.uniforms.tSceneAlpha.value = sceneRT.texture;
      compositePass.renderToScreen = true;
      composer.addPass(compositePass);
    }

    const targetPtr = { x: 0.5, y: 0.5, active: 0 };
    const smoothPtr = { x: 0.5, y: 0.5, active: 0 };
    const prevWorld = new THREE.Vector3(0, 0, 100);
    const smoothVel = new THREE.Vector2(0, 0);
    let hasPrevWorld = false;
    const raycaster = new THREE.Raycaster();
    const meadowPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.25);
    const hitPoint = new THREE.Vector3();
    const pointerNdc = new THREE.Vector2();

    let hostRect = hostEl.getBoundingClientRect();
    function updateHostRect() {
      hostRect = hostEl.getBoundingClientRect();
    }

    function updatePtrFromClient(clientX, clientY) {
      const rw = Math.max(1, hostRect.width);
      const rh = Math.max(1, hostRect.height);
      targetPtr.x = (clientX - hostRect.left) / rw;
      targetPtr.y = 1.0 - (clientY - hostRect.top) / rh;
      targetPtr.active = 1.0;
    }

    function onPointerMove(ev) {
      updatePtrFromClient(ev.clientX, ev.clientY);
    }

    function onPointerLeave() {
      targetPtr.active = 0.0;
    }

    function onTouchMove(ev) {
      if (ev.touches && ev.touches.length > 0) {
        updatePtrFromClient(ev.touches[0].clientX, ev.touches[0].clientY);
      }
    }

    function onTouchEnd() {
      targetPtr.active = 0.0;
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });

    let runtimeBypassBloom = bypassBloom;
    let runtimeDpr = dpr;
    let wdStage = reduced || bypassBloom ? 2 : 0;
    let wdWarmup = 0;
    let wdCount = 0;
    let wdTimeSum = 0;
    let prevWallNow = performance.now();

    function applyRuntimeDpr(nextDpr) {
      runtimeDpr = nextDpr;
      const nextW = Math.max(1, Math.floor(width * nextDpr));
      const nextH = Math.max(1, Math.floor(height * nextDpr));
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(width, height);
      if (!runtimeBypassBloom && sceneRT && composer && bloomPass) {
        const bloomW = Math.max(1, Math.floor(nextW * 0.5));
        const bloomH = Math.max(1, Math.floor(nextH * 0.5));
        sceneRT.setSize(nextW, nextH);
        composer.setPixelRatio(nextDpr);
        composer.setSize(width, height);
        bloomPass.setSize(bloomW, bloomH);
      }
      material.uniforms.uPixelRatio.value = nextDpr;
    }

    function renderPassChain() {
      if (contextLost || disposed) return;
      if (runtimeBypassBloom || !composer) {
        renderer.setRenderTarget(null);
        renderer.setClearColor(0x000000, 0.0);
        renderer.clear(true, true, true);
        renderer.render(scene, camera);
        return;
      }
      const prevRT = renderer.getRenderTarget();
      renderer.setRenderTarget(sceneRT);
      renderer.setClearColor(0x000000, 0.0);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);
      renderer.setRenderTarget(prevRT);
      composer.render();
    }

    function onResize() {
      if (disposed || contextLost) return;
      updateHostRect();
      width = Math.max(1, hostEl.clientWidth || window.innerWidth);
      height = Math.max(1, hostEl.clientHeight || window.innerHeight);
      dpr = Math.min(runtimeDpr, getWebglDpr());
      const nextW = Math.max(1, Math.floor(width * dpr));
      const nextH = Math.max(1, Math.floor(height * dpr));

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      if (!runtimeBypassBloom && sceneRT && composer && bloomPass) {
        const bloomW = Math.max(1, Math.floor(nextW * 0.5));
        const bloomH = Math.max(1, Math.floor(nextH * 0.5));
        sceneRT.setSize(nextW, nextH);
        composer.setPixelRatio(dpr);
        composer.setSize(width, height);
        bloomPass.setSize(bloomW, bloomH);
      }
      material.uniforms.uPixelRatio.value = dpr;
      material.uniforms.uAspect.value = width / height;
      renderPassChain();
    }

    const stopResize = observeResize(hostEl, onResize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hoverGust = 0;
    let isActive = true;

    function animate(now) {
      if (!isActive || disposed || contextLost) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!reduced) {
        elapsed += dt;
      }

      const ptrAlpha = 1 - Math.exp(-5.0 * dt);
      smoothPtr.x += (targetPtr.x - smoothPtr.x) * ptrAlpha;
      smoothPtr.y += (targetPtr.y - smoothPtr.y) * ptrAlpha;
      smoothPtr.active += (targetPtr.active - smoothPtr.active) * ptrAlpha;

      const velAlpha = 1 - Math.exp(-16.5 * dt);
      const velDecay = Math.exp(-7.6 * dt);
      const dtScale = 1 / Math.max(0.25, dt * 60);

      pointerNdc.set(smoothPtr.x * 2.0 - 1.0, smoothPtr.y * 2.0 - 1.0);
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(meadowPlane, hitPoint)) {
        if (hasPrevWorld && smoothPtr.active > 0.05 && !reduced) {
          const vx = Math.max(
            -1.5,
            Math.min(1.5, (hitPoint.x - prevWorld.x) * 3.2 * dtScale)
          );
          const vz = Math.max(
            -1.5,
            Math.min(1.5, (hitPoint.z - prevWorld.z) * 3.2 * dtScale)
          );
          smoothVel.x += (vx - smoothVel.x) * velAlpha;
          smoothVel.y += (vz - smoothVel.y) * velAlpha;
        } else {
          smoothVel.multiplyScalar(velDecay);
        }
        prevWorld.copy(hitPoint);
        hasPrevWorld = true;
        material.uniforms.uPointerWorld.value.copy(hitPoint);
      } else {
        smoothVel.multiplyScalar(velDecay);
      }
      material.uniforms.uPointerVel.value.copy(smoothVel);
      material.uniforms.uPointerActive.value = reduced ? 0.0 : smoothPtr.active;

      if (hoverRegisterRef.current && !reduced) {
        hoverGust = Math.min(1.0, hoverGust + dt * 2.5);
      } else {
        hoverGust = Math.max(0.0, hoverGust - dt * 3.0);
      }
      material.uniforms.uHoverGust.value = hoverGust;
      if (bloomPass) {
        bloomPass.strength = 0.32 + hoverGust * 0.14;
      }

      if (!reduced) {
        camera.position.x = Math.sin(elapsed * 0.22) * 0.08;
        camera.position.y = 2.35 + Math.cos(elapsed * 0.17) * 0.04;
        camera.lookAt(0, 1.15, -10.0);
      }

      material.uniforms.uTime.value = elapsed;
      if (compositePass) {
        compositePass.uniforms.uTime.value = elapsed;
      }

      const wallGap = now - prevWallNow;
      prevWallNow = now;
      if (wdStage < 2 && wallGap > 0 && wallGap < 120) {
        if (wdWarmup < 6) {
          wdWarmup++;
        } else {
          wdTimeSum += wallGap;
          wdCount++;
          if (wdStage === 0 && wdCount >= 24) {
            const avgMs = wdTimeSum / wdCount;
            if (avgMs > 21) {
              if (runtimeDpr > 1.0) {
                applyRuntimeDpr(1.0);
                wdStage = 1;
                wdTimeSum = 0;
                wdCount = 0;
              } else {
                runtimeBypassBloom = true;
                material.uniforms.uMobileWarmth.value = 0.16;
                wdStage = 2;
              }
            } else {
              wdStage = 2;
            }
          } else if (wdStage === 1 && wdCount >= 20) {
            const avgMs = wdTimeSum / wdCount;
            if (avgMs > 21) {
              runtimeBypassBloom = true;
              material.uniforms.uMobileWarmth.value = 0.16;
            }
            wdStage = 2;
          }
        }
      }

      renderPassChain();

      if (!reduced && isActive && !contextLost) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    }

    const domEl = renderer.domElement;
    function onContextLost(ev) {
      ev.preventDefault();
      contextLost = true;
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      domEl.style.opacity = '0';
    }
    function onContextRestored() {
      contextLost = false;
      domEl.style.opacity = '1';
      if (disposed) return;
      if (reduced) {
        renderPassChain();
      } else if (isActive && rafId === 0) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    }
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const stopGate = createVisibilityGate(
      hostEl,
      (active) => {
        isActive = active;
        if (active && !contextLost) {
          updateHostRect();
          lastTime = performance.now();
          if (reduced) {
            renderPassChain();
          } else if (rafId === 0) {
            rafId = requestAnimationFrame(animate);
          }
        } else if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.01 }
    );

    if (reduced) {
      renderPassChain();
    }

    return () => {
      disposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopResize();
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);

      scene.remove(points);
      geometry.dispose();
      material.dispose();
      atlasPair.texA.dispose();
      atlasPair.texB.dispose();
      if (loadedExternalTex) loadedExternalTex.dispose();

      disposeShaderPass(copyScenePass);
      if (bloomPass) bloomPass.dispose();
      disposeShaderPass(compositePass);
      if (composer) composer.dispose();
      if (sceneRT) sceneRT.dispose();
      if (composerRT) composerRT.dispose();
      renderer.dispose();

      if (domEl && domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [hostRef]);

  return (
    <div
      id="meadow-stage"
      ref={containerRef}
      className="absolute inset-0 z-[2] pointer-events-none"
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
            className="text-[10px] sm:text-[11px] uppercase text-[#FDE6B8] font-medium"
            style={{ letterSpacing: '0.15em' }}
          >
            {timeLeft.closed
              ? 'REGISTRATIONS CLOSED'
              : 'REGISTRATIONS OPEN \u2022 CLOSES FEB 12, 2027'}
          </span>
        </div>
        <h2
          className="text-2xl sm:text-4xl lg:text-5xl text-white mt-2.5 sm:mt-3.5 leading-tight font-normal sky-text-shadow"
          style={{ fontFamily: "'Instrument Serif', serif" }}
        >
          Lock your squad before{' '}
          <em className="not-italic text-[#FDE6B8]">the clock hits zero.</em>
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
                  className="text-[9px] sm:text-[11px] uppercase tracking-[0.18em] mt-1.5 sm:mt-2.5"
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
        <p className="text-xs sm:text-sm text-[#C8DCEF] sky-text-shadow text-center sm:text-left">
          {
            'Round 1 Online Preliminary begins Feb 13, 2027 \u2022 INR 150 per participant'
          }
        </p>
        <a
          href={UNSTOP_URL}
          className="liquid-glass liquid-glass-primary rounded-full px-8 min-h-[44px] sm:min-h-0 sm:py-2.5 text-sm font-medium text-white hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center shrink-0"
        >
          Register
        </a>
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
                className="text-[11px] uppercase text-[#FDE6B8] font-medium"
                style={{ letterSpacing: '0.16em' }}
              >
                {timeLeft.closed
                  ? 'REGISTRATIONS CLOSED'
                  : 'REGISTRATIONS OPEN \u2022 CLOSES FEB 12, 2027'}
              </span>
            </div>
            <h2
              className="text-3xl sm:text-4xl text-white mt-4 leading-tight font-normal"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Lock your squad before{' '}
              <em className="not-italic text-[#C8DCEF]">the clock hits zero.</em>
            </h2>
            <p className="text-xs sm:text-sm text-[#9FB8CE] mt-2">
              {
                'Round 1 Online Preliminary begins Feb 13, 2027 \u2022 INR 150 per participant'
              }
            </p>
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
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#93C5FD] mt-1.5">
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

  function handleViewDetailsClick(ev) {
    ev.preventDefault();
    const target = document.getElementById('countdown');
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

                {canvasesReady ? (
                  <MeadowCanvas
                    registerHovered={registerHovered}
                    hostRef={cardStageRef}
                  />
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
                      <div className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] border border-[#FDE6B8]/30 bg-[#041222]/45 rounded-full px-3.5 py-1 mb-2 sm:mb-2.5">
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
                        className="leading-[1.06] tracking-[-0.6px] max-w-3xl font-normal text-white sky-text-shadow mt-1.5 sm:mt-2"
                        style={{
                          fontFamily: "'Instrument Serif', serif",
                          fontSize: 'clamp(19px, 2.3vw, 32px)',
                        }}
                      >
                        Where <em className="not-italic text-[#C8DCEF]">ideas</em>{' '}
                        build{' '}
                        <em className="not-italic text-[#C8DCEF]">
                          through the night.
                        </em>
                      </h2>
                    </div>

                    {/* 3. Concise Event Subtitle */}
                    <div
                      className={
                        entranceDone
                          ? 'opacity-100'
                          : isReady
                            ? 'animate-fade-rise-delay'
                            : 'opacity-0'
                      }
                    >
                      <p className="text-[#EDF3F9] sky-text-shadow text-xs sm:text-base font-normal max-w-2xl mt-2.5 sm:mt-3 leading-relaxed">
                        {'24-Hour SDG Software Hackathon \u2022 CSE, KPRIET, Coimbatore'}
                      </p>
                    </div>

                    {/* 4. Two Side-by-Side Action Buttons */}
                    <div
                      className={
                        (entranceDone
                          ? 'opacity-100 '
                          : isReady
                            ? 'animate-fade-rise-delay-2 '
                            : 'opacity-0 ') +
                        'mt-[clamp(10px,1.8svh,18px)] flex flex-wrap items-center justify-center gap-3 sm:gap-4'
                      }
                    >
                      <a
                        href={UNSTOP_URL}
                        onMouseEnter={() => setRegisterHovered(true)}
                        onMouseLeave={() => setRegisterHovered(false)}
                        className="liquid-glass liquid-glass-primary rounded-full px-8 sm:px-12 min-h-[44px] sm:min-h-0 sm:py-3 text-sm sm:text-base text-white font-medium hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center"
                      >
                        Register
                      </a>
                      <a
                        href="#countdown"
                        onClick={handleViewDetailsClick}
                        className="liquid-glass liquid-glass-secondary rounded-full px-7 sm:px-10 min-h-[44px] sm:min-h-0 sm:py-3 text-sm sm:text-base text-[#E6EFF8] hover:text-white sky-text-shadow hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center"
                      >
                        View Details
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
                        'mt-[clamp(10px,1.8svh,18px)] max-w-full'
                      }
                    >
                      <div className="prize-monolith rounded-2xl px-4 py-2.5 sm:px-7 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5 sm:gap-5">
                        <span className="prize-sheen-bar" aria-hidden="true" />
                        <span className="relative z-10 text-[10px] sm:text-xs font-medium uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[#FDE6B8] whitespace-nowrap">
                          CASH PRIZE POOL
                        </span>
                        <span
                          className="relative z-10 hidden sm:inline-block w-px h-7 bg-amber-200/35 shrink-0"
                          aria-hidden="true"
                        />
                        <span
                          className="relative z-10 prize-gradient-text text-2xl sm:text-4xl lg:text-[42px] leading-none font-normal tabular-nums whitespace-nowrap"
                          style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                          {'\u20b930,000'}
                        </span>
                        <span className="relative z-10 text-[10.5px] sm:text-sm font-medium text-[#F5F7FA] whitespace-nowrap">
                          {'INR \u2022 Merit Awards'}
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
