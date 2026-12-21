import React, { useEffect, useRef } from 'react';
import { MEADOW_SPRITE_ATLAS_URL } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import { createVisibilityGate, observeResize } from '../utils/canvasLifecycle';
import { getPerfProfile, getWebglDpr } from '../utils/perfProfile';

function applySrgbTexture(THREE, tex) {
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

function createBotanicalSpriteAtlas(THREE) {
  const cols = 8;
  const rows = 7;
  const cellW = 128;
  const cellH = 128;
  const width = cols * cellW;
  const height = rows * cellH;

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
              rng() > 0.5 ? -0.45 : -2.65,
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
        drawTinyFlorets(ctx, ox, oy, baseX, baseY, 2, '#F7E7B8', '#FFFFFF', rng);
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
      ctxB.drawImage(canvasA, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
      ctxB.restore();
    }
  }

  const texA = applySrgbTexture(THREE, new THREE.CanvasTexture(canvasA));
  texA.flipY = false;
  texA.minFilter = THREE.LinearMipmapLinearFilter;
  texA.magFilter = THREE.LinearFilter;
  texA.needsUpdate = true;

  const texB = applySrgbTexture(THREE, new THREE.CanvasTexture(canvasB));
  texB.flipY = false;
  texB.minFilter = THREE.LinearMipmapLinearFilter;
  texB.magFilter = THREE.LinearFilter;
  texB.needsUpdate = true;

  return { texA, texB };
}

export default function HeroMeadowCanvas({ registerHovered, hostRef }) {
  const containerRef = useRef(null);
  const hoverRegisterRef = useRef(false);
  hoverRegisterRef.current = !!registerHovered;

  useEffect(() => {
    const container = containerRef.current;
    const hostEl = hostRef.current || container;
    if (!container || !hostEl) return undefined;

    let cancelled = false;
    let cleanupFn = null;
    const perf = getPerfProfile();
    const bypassBloom = perf.bypassHeroBloom;

    Promise.all([
      import('three'),
      bypassBloom
        ? Promise.resolve(null)
        : import('three/examples/jsm/postprocessing/EffectComposer.js'),
      bypassBloom
        ? Promise.resolve(null)
        : import('three/examples/jsm/postprocessing/ShaderPass.js'),
      bypassBloom
        ? Promise.resolve(null)
        : import('three/examples/jsm/postprocessing/TexturePass.js'),
      bypassBloom
        ? Promise.resolve(null)
        : import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
    ]).then(([THREE, EC, SP, TP, UB]) => {
      if (cancelled) return;

      let disposed = false;
      let contextLost = false;
      const reduced = prefersReducedMotion();
      let dpr = getWebglDpr();
      let width = hostEl.clientWidth || window.innerWidth;
      let height = hostEl.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(28, width / height, 1, 80);
      camera.position.set(0, 2.35, 13.5);
      camera.lookAt(0, 1.15, -10.0);

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: bypassBloom ? !perf.isMobile : false,
          powerPreference: 'high-performance',
        });
      } catch {
        return;
      }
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

      const atlasPair = createBotanicalSpriteAtlas(THREE);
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
            ? 0.8 + Math.random() * 0.5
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
        '  float gust = sin(uTime * 1.15 + pos.x * 0.22 + pos.z * 0.18 + aSeed * 6.28) * 0.35',
        '             + sin(uTime * 0.55 + pos.x * 0.08) * 0.20;',
        '  float sway = gust * aWindWeight * (1.0 + uHoverGust * 0.35);',
        '  vec2 toFlower = pos.xz - uPointerWorld.xz;',
        '  float dist = length(toFlower);',
        '  float radius = 2.85;',
        '  float hoverMask = (1.0 - smoothstep(0.0, radius, dist)) * uPointerActive;',
        '  vec2 repelDir = dist > 0.001 ? normalize(toFlower) : vec2(0.0, 1.0);',
        '  pos.xz += repelDir * hoverMask * uRepulsionStrength * 0.90;',
        '  pos.xz += uPointerVel * hoverMask * 0.65;',
        '  pos.y -= hoverMask * 0.10;',
        '  pos.x += sway * 0.28;',
        '  float monDist = length(pos.xz - vec2(0.0, 2.8));',
        '  vMonitorRim = 1.0 - smoothstep(0.7, 6.4, monDist);',
        '  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  vec2 ndc = gl_Position.xy / max(0.001, gl_Position.w);',
        '  float clearW = uAspect < 1.0 ? 0.58 : 0.26;',
        '  vec2 personOffset = vec2((ndc.x - 0.02) / clearW, (ndc.y + 0.44) / 0.38);',
        '  float personDist = length(personOffset);',
        '  vCenterMask = smoothstep(0.65, 1.20, personDist);',
        '  vHorizonFade = smoothstep(0.02, -0.22, ndc.y);',
        '  float distToCam = max(1.0, -mvPosition.z);',
        '  gl_PointSize = clamp((aScale * 265.0 * uPixelRatio) / distToCam, 5.0, 96.0 * uPixelRatio);',
        '  float horizonFog = smoothstep(8.5, 22.0, distToCam);',
        '  float edgeFog = smoothstep(8.5, 17.0, abs(pos.x));',
        '  vFogFactor = clamp(max(horizonFog, edgeFog * 0.65), 0.0, 0.92);',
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
        '  vec2 pivot = vec2(0.5, 1.0);',
        '  vec2 p = uv - pivot;',
        '  float angle = vIsGrass > 0.5 ? (vSway * 0.36 + (vSeed - 0.5) * 0.35) : (vSway * 0.28);',
        '  float c = cos(angle);',
        '  float s = sin(angle);',
        '  vec2 rotP = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + pivot;',
        '  if (rotP.x < 0.02 || rotP.x > 0.98 || rotP.y < 0.02 || rotP.y > 0.98) discard;',
        '  vec2 cellSize = vec2(1.0 / 8.0, 1.0 / 7.0);',
        '  vec2 atlasUv = (vSprite + rotP) * cellSize;',
        '  vec4 smpA = texture2D(uTexA, atlasUv);',
        '  vec4 smpB = texture2D(uTexB, atlasUv);',
        '  float mixWeight = 1.0 / (1.0 + exp(-uSigmoidSteepness * ((vSeed - 0.5) + (uSpriteSheetMix - 0.5) * 0.2)));',
        '  vec4 smp = mix(smpA, smpB, mixWeight);',
        '  vec3 rgb = smp.rgb;',
        '  float maxCh = max(rgb.r, max(rgb.g, rgb.b));',
        '  float lumAlpha = clamp((maxCh - 0.045) / 0.18, 0.0, 1.0);',
        '  float spriteAlpha = mix(smp.a, lumAlpha, uAtlasOpaque);',
        '  float alpha = spriteAlpha * vCenterMask * vHorizonFade * (1.0 - vFogFactor * 0.78);',
        '  if (alpha < 0.02) discard;',
        '  vec3 monitorAmber = vec3(0.96, 0.68, 0.26);',
        '  rgb = mix(rgb * 0.88, monitorAmber * 0.90, vMonitorRim * 0.26);',
        '  vec3 lanternAmber = vec3(1.0, 0.824, 0.49);',
        '  float touchGlow = (1.0 - vIsGrass) * uBrightnessOnTouch * vHoverMask;',
        '  rgb = mix(rgb, lanternAmber, clamp(touchGlow * 0.62, 0.0, 0.72));',
        '  rgb *= 1.0 + touchGlow * 0.55 + (uHoverGust * 0.32 + uMobileWarmth) * (1.0 - vIsGrass);',
        '  rgb = mix(rgb, mix(uFogColor, vec3(0.22, 0.17, 0.09), 0.55), vFogFactor * 0.42);',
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
          applySrgbTexture(THREE, loadedTex);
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

      if (!bypassBloom && EC && SP && TP && UB) {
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

        composer = new EC.EffectComposer(renderer, composerRT);
        copyScenePass = new TP.TexturePass(sceneRT.texture);
        copyScenePass.clear = true;
        composer.addPass(copyScenePass);

        const bloomW = Math.max(1, Math.floor(rtWidth * 0.5));
        const bloomH = Math.max(1, Math.floor(rtHeight * 0.5));
        bloomPass = new UB.UnrealBloomPass(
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

        compositePass = new SP.ShaderPass(TransparentCompositeShader);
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

      cleanupFn = () => {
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
    }).catch(() => {});

    return () => {
      cancelled = true;
      if (cleanupFn) cleanupFn();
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
