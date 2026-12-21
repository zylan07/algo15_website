import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SDG_TRACKS } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import {
  createVisibilityGate,
  observeProximity,
  observeResize,
} from '../utils/canvasLifecycle';
import { expDamp, getPerfProfile, getWebglDpr } from '../utils/perfProfile';
import {
  isProgrammaticScrollBypassed,
  setProgrammaticScrollBypass,
} from '../utils/scrollBypass';
import RegisterButton from './RegisterButton';

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + (line ? ' ' : '') + words[n];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[n];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
  }
  return curY;
}

function createFallbackPosterCanvas(track) {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 800;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 600, 800);
  bg.addColorStop(0, '#031526');
  bg.addColorStop(0.5, '#082642');
  bg.addColorStop(1, '#04182B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 600, 800);

  ctx.strokeStyle = 'rgba(255, 214, 140, 0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 544, 744);

  ctx.fillStyle = '#FDE6B8';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`TRACK 0${track.id + 1} \u2022 ${track.sdgCode}`, 52, 82);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '400 42px "Instrument Serif", Georgia, serif';
  wrapCanvasText(ctx, track.title, 52, 610, 496, 48);
  return c;
}

export default function ThemesSection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const mountRef = useRef(null);
  const cursorPillRef = useRef(null);
  const activeTrackRef = useRef(0);
  const modalOpenRef = useRef(false);

  const [viewMode, setViewMode] = useState('list');
  const [galleryNear, setGalleryNear] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  function switchViewMode(nextMode) {
    setProgrammaticScrollBypass(700);
    setViewMode(nextMode);
    if (nextMode === 'gallery') {
      setGalleryNear(true);
    }
    if (sectionRef.current) {
      const topY =
        sectionRef.current.getBoundingClientRect().top +
        (window.scrollY || window.pageYOffset || 0);
      window.scrollTo({ top: Math.max(0, topY), behavior: 'instant' });
    }
  }

  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [focusedPlaque, setFocusedPlaque] = useState(null);
  const [modalTrackId, setModalTrackId] = useState(null);
  const [hoveringPlaque, setHoveringPlaque] = useState(false);

  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    return observeProximity(el, () => setGalleryNear(true), '550px 0px');
  }, []);

  // Lock background page scroll while Track Brief modal is open
  useEffect(() => {
    modalOpenRef.current = modalTrackId !== null;
    if (modalTrackId === null) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      modalOpenRef.current = false;
      document.body.style.overflow = prevOverflow;
    };
  }, [modalTrackId]);

  const controlsRef = useRef({
    stepPlaque: () => {},
    focusTrack: () => {},
    exitFocus: () => {},
    isFocused: () => false,
  });

  // Esc key support for modal or focus mode
  useEffect(() => {
    function onKeyDown(ev) {
      if (ev.key === 'Escape') {
        if (modalTrackId !== null) {
          setModalTrackId(null);
        } else if (controlsRef.current.isFocused()) {
          controlsRef.current.exitFocus();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalTrackId]);

  function skipToTimeline() {
    setProgrammaticScrollBypass(1800);
    const target = document.getElementById('timeline');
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

  useEffect(() => {
    if (viewMode !== 'gallery' || !galleryNear || contextLost) return undefined;
    const mountEl = mountRef.current;
    const stageEl = stageRef.current;
    const sectionEl = sectionRef.current;
    if (!mountEl || !stageEl || !sectionEl) return undefined;

    let isCancelled = false;
    let cleanUpScene = null;

    function initGalleryScene(THREE) {
      if (isCancelled) return () => {};
      let isDisposed = false;
      const reduced = prefersReducedMotion();
      const perf = getPerfProfile();
      const w = mountEl.clientWidth || 1200;
      const h = mountEl.clientHeight || 680;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !perf.isMobile,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      setViewMode('list');
      return () => {};
    }
    renderer.setPixelRatio(getWebglDpr());
    renderer.setSize(w, h);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#020F1C');
    scene.fog = new THREE.Fog('#020F1C', 9, 44);

    const camera = new THREE.PerspectiveCamera(w >= h ? 48 : 62, w / h, 0.1, 120);

    // Finite 8-theme zig-zag corridor constants
    const R = 18;
    const RIN = 12.2;
    const H = 6.2;
    const PW = 1.36;
    const PH = 1.83;
    const PY = 2.08;
    const STEP = (2 * Math.PI) / 28;
    const START_TH = 0.16;
    const END_TH = -7 * STEP + 0.08;
    const TH_SPAN = END_TH - START_TH;
    function clamp01(v) {
      return Math.max(0, Math.min(1, v));
    }
    function thToProgress(th) {
      return clamp01((th - START_TH) / TH_SPAN);
    }
    function progressToTh(p) {
      return START_TH + clamp01(p) * TH_SPAN;
    }
    function clampTh(th) {
      return Math.max(END_TH, Math.min(START_TH, th));
    }

    const maxAniso =
      renderer.capabilities && renderer.capabilities.getMaxAnisotropy
        ? Math.min(8, renderer.capabilities.getMaxAnisotropy())
        : 1;

    const disposables = [];
    function trackDisp(obj) {
      disposables.push(obj);
      return obj;
    }

    function applyColorSpace(tex) {
      if ('colorSpace' in tex && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else if (THREE.sRGBEncoding) {
        tex.encoding = THREE.sRGBEncoding;
      }
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      return tex;
    }

    // Architectural Curved Wall Texture (with dado rail, lighting gradient, subtle paneling)
    function createWallTex(isInner) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 512;
      const g = c.getContext('2d');
      const wallGrad = g.createLinearGradient(0, 0, 0, 512);
      if (isInner) {
        wallGrad.addColorStop(0, '#010A13');
        wallGrad.addColorStop(0.24, '#062038');
        wallGrad.addColorStop(0.6, '#0B3052');
        wallGrad.addColorStop(0.86, '#07223B');
        wallGrad.addColorStop(1, '#020C17');
      } else {
        wallGrad.addColorStop(0, '#010912');
        wallGrad.addColorStop(0.25, '#051D33');
        wallGrad.addColorStop(0.58, '#092B4A');
        wallGrad.addColorStop(0.87, '#041628');
        wallGrad.addColorStop(1, '#010912');
      }
      g.fillStyle = wallGrad;
      g.fillRect(0, 0, 256, 512);

      // Subtle architectural vertical panel seams
      g.strokeStyle = 'rgba(147, 197, 253, 0.05)';
      g.lineWidth = 1;
      for (let x = 0; x < 256; x += 64) {
        g.beginPath();
        g.moveTo(x + 0.5, 0);
        g.lineTo(x + 0.5, 512);
        g.stroke();
      }
      // Dado / skirting molding lines
      g.fillStyle = 'rgba(255, 190, 85, 0.06)';
      g.fillRect(0, 442, 256, 2);
      g.fillStyle = 'rgba(147, 197, 253, 0.07)';
      g.fillRect(0, 44, 256, 1.5);

      const tex = applyColorSpace(new THREE.CanvasTexture(c));
      tex.wrapS = THREE.RepeatWrapping;
      tex.repeat.set(isInner ? 18 : 26, 1);
      return trackDisp(tex);
    }

    const outerWallTex = createWallTex(false);
    const outerWallGeo = trackDisp(
      new THREE.CylinderGeometry(R, R, H, 96, 1, true)
    );
    const outerWallMat = trackDisp(
      new THREE.MeshBasicMaterial({ map: outerWallTex, side: THREE.BackSide })
    );
    const outerWall = new THREE.Mesh(outerWallGeo, outerWallMat);
    outerWall.position.y = H * 0.5;
    scene.add(outerWall);

    const innerWallTex = createWallTex(true);
    const innerWallGeo = trackDisp(
      new THREE.CylinderGeometry(RIN, RIN, H, 72, 1, true)
    );
    const innerWallMat = trackDisp(
      new THREE.MeshBasicMaterial({ map: innerWallTex, side: THREE.FrontSide })
    );
    const innerWall = new THREE.Mesh(innerWallGeo, innerWallMat);
    innerWall.position.y = H * 0.5;
    scene.add(innerWall);

    // Reflective Gallery Floor Texture & Mesh
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 1024;
    floorCanvas.height = 1024;
    const flCtx = floorCanvas.getContext('2d');
    const rInPx = 512 * (RIN / R);
    const flGrad = flCtx.createRadialGradient(512, 512, rInPx, 512, 512, 512);
    flGrad.addColorStop(0, '#020B15');
    flGrad.addColorStop(0.28, '#07223B');
    flGrad.addColorStop(0.52, '#0A2C4A');
    flGrad.addColorStop(0.76, '#061D33');
    flGrad.addColorStop(1, '#020B14');
    flCtx.fillStyle = flGrad;
    flCtx.fillRect(0, 0, 1024, 1024);

    flCtx.strokeStyle = 'rgba(147, 197, 253, 0.09)';
    flCtx.lineWidth = 1.2;
    for (let ring = 1; ring <= 4; ring++) {
      const rr = rInPx + ((512 - rInPx) * ring) / 5;
      flCtx.beginPath();
      flCtx.arc(512, 512, rr, 0, Math.PI * 2);
      flCtx.stroke();
    }
    // Subtle radial architectural joints
    flCtx.strokeStyle = 'rgba(255, 214, 140, 0.04)';
    flCtx.lineWidth = 1;
    for (let seg = 0; seg < 48; seg++) {
      const ang = (seg / 48) * Math.PI * 2;
      flCtx.beginPath();
      flCtx.moveTo(512 + Math.cos(ang) * rInPx, 512 + Math.sin(ang) * rInPx);
      flCtx.lineTo(512 + Math.cos(ang) * 512, 512 + Math.sin(ang) * 512);
      flCtx.stroke();
    }

    const floorTex = trackDisp(
      applyColorSpace(new THREE.CanvasTexture(floorCanvas))
    );
    const floorGeo = trackDisp(new THREE.CircleGeometry(R, 96));
    const floorMat = trackDisp(new THREE.MeshBasicMaterial({ map: floorTex }));
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    scene.add(floorMesh);

    // Ceiling
    const ceilingGeo = trackDisp(new THREE.CircleGeometry(R, 96));
    const ceilingMat = trackDisp(
      new THREE.MeshBasicMaterial({ color: '#020C17', side: THREE.BackSide })
    );
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.rotation.x = -Math.PI / 2;
    ceilingMesh.position.y = H;
    scene.add(ceilingMesh);

    // Finite Gallery Start & End Architectural Bulkhead Walls
    const bulkheadGeo = trackDisp(new THREE.BoxGeometry(R - RIN + 0.5, H, 0.16));
    const bulkheadMat = trackDisp(
      new THREE.MeshBasicMaterial({ color: '#020F1D' })
    );
    const trimGeo = trackDisp(new THREE.PlaneGeometry(0.036, H - 0.8));
    const trimMat = trackDisp(
      new THREE.MeshBasicMaterial({
        color: '#FFBE55',
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
      })
    );

    function createBulkhead(bAngle, faceForward) {
      const rMid = (R + RIN) * 0.5;
      const bx = rMid * Math.cos(bAngle);
      const bz = rMid * Math.sin(bAngle);
      const bGrp = new THREE.Group();
      bGrp.position.set(bx, H * 0.5, bz);
      const dirSign = faceForward ? 1 : -1;
      bGrp.lookAt(
        bx + Math.sin(bAngle) * dirSign,
        H * 0.5,
        bz - Math.cos(bAngle) * dirSign
      );

      const wall = new THREE.Mesh(bulkheadGeo, bulkheadMat);
      bGrp.add(wall);

      const trim = new THREE.Mesh(trimGeo, trimMat);
      trim.position.set(0, 0, 0.09);
      bGrp.add(trim);

      scene.add(bGrp);
    }

    createBulkhead(0.26, true);
    createBulkhead(-7 * STEP - 0.24, false);

    // Shared Plaque Textures (Halo, Soft Gallery Spotlight Cone, Drop Shadow, Floor Sheen Pool, Brushed-Gold Frame)
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256;
    haloCanvas.height = 256;
    const hCtx = haloCanvas.getContext('2d');
    const hGrad = hCtx.createRadialGradient(128, 128, 12, 128, 128, 128);
    hGrad.addColorStop(0, 'rgba(255, 214, 140, 0.30)');
    hGrad.addColorStop(0.52, 'rgba(255, 190, 85, 0.11)');
    hGrad.addColorStop(1, 'rgba(255, 190, 85, 0)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, 256, 256);
    const haloTex = trackDisp(
      applyColorSpace(new THREE.CanvasTexture(haloCanvas))
    );
    const haloMat = trackDisp(
      new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        depthWrite: false,
      })
    );

    const spotCanvas = document.createElement('canvas');
    spotCanvas.width = 256;
    spotCanvas.height = 256;
    const spCtx = spotCanvas.getContext('2d');
    const spGrad = spCtx.createLinearGradient(128, 0, 128, 256);
    spGrad.addColorStop(0, 'rgba(255, 240, 196, 0.34)');
    spGrad.addColorStop(0.28, 'rgba(255, 196, 98, 0.14)');
    spGrad.addColorStop(0.72, 'rgba(255, 190, 85, 0.05)');
    spGrad.addColorStop(1, 'rgba(255, 190, 85, 0)');
    spCtx.fillStyle = spGrad;
    spCtx.beginPath();
    spCtx.moveTo(110, 0);
    spCtx.lineTo(146, 0);
    spCtx.lineTo(246, 256);
    spCtx.lineTo(10, 256);
    spCtx.closePath();
    spCtx.fill();
    // Soft lateral fade so spotlight cone never shows hard triangle edges
    spCtx.globalCompositeOperation = 'destination-in';
    const spFade = spCtx.createRadialGradient(128, 110, 18, 128, 130, 126);
    spFade.addColorStop(0, 'rgba(255,255,255,1)');
    spFade.addColorStop(0.72, 'rgba(255,255,255,0.45)');
    spFade.addColorStop(1, 'rgba(255,255,255,0)');
    spCtx.fillStyle = spFade;
    spCtx.fillRect(0, 0, 256, 256);
    const spotTex = trackDisp(
      applyColorSpace(new THREE.CanvasTexture(spotCanvas))
    );
    const spotMat = trackDisp(
      new THREE.MeshBasicMaterial({
        map: spotTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );

    const floorPoolCanvas = document.createElement('canvas');
    floorPoolCanvas.width = 256;
    floorPoolCanvas.height = 256;
    const fpCtx = floorPoolCanvas.getContext('2d');
    const fpGrad = fpCtx.createRadialGradient(128, 128, 10, 128, 128, 126);
    fpGrad.addColorStop(0, 'rgba(255, 206, 118, 0.22)');
    fpGrad.addColorStop(0.45, 'rgba(147, 197, 253, 0.09)');
    fpGrad.addColorStop(1, 'rgba(2, 15, 28, 0)');
    fpCtx.fillStyle = fpGrad;
    fpCtx.fillRect(0, 0, 256, 256);
    const floorPoolTex = trackDisp(
      applyColorSpace(new THREE.CanvasTexture(floorPoolCanvas))
    );
    const floorPoolMat = trackDisp(
      new THREE.MeshBasicMaterial({
        map: floorPoolTex,
        transparent: true,
        depthWrite: false,
      })
    );

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    const sGrad = sCtx.createRadialGradient(128, 128, 24, 128, 128, 128);
    sGrad.addColorStop(0, 'rgba(0, 4, 10, 0.72)');
    sGrad.addColorStop(0.7, 'rgba(0, 4, 10, 0.36)');
    sGrad.addColorStop(1, 'rgba(0, 4, 10, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = trackDisp(
      applyColorSpace(new THREE.CanvasTexture(shadowCanvas))
    );
    const shadowMat = trackDisp(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );

    // Brushed-gold beveled frame texture
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = 256;
    frameCanvas.height = 256;
    const fCtx = frameCanvas.getContext('2d');
    const fGrad = fCtx.createLinearGradient(0, 0, 256, 256);
    fGrad.addColorStop(0, '#FBE2A0');
    fGrad.addColorStop(0.32, '#D7A348');
    fGrad.addColorStop(0.68, '#9A691E');
    fGrad.addColorStop(1, '#E2B45C');
    fCtx.fillStyle = fGrad;
    fCtx.fillRect(0, 0, 256, 256);
    fCtx.strokeStyle = 'rgba(255, 248, 224, 0.6)';
    fCtx.lineWidth = 4;
    fCtx.strokeRect(3, 3, 250, 250);
    const frameTex = trackDisp(
      applyColorSpace(new THREE.CanvasTexture(frameCanvas))
    );

    const frameGeo = trackDisp(
      new THREE.BoxGeometry(PW + 0.085, PH + 0.085, 0.065)
    );
    const frameMat = trackDisp(new THREE.MeshBasicMaterial({ map: frameTex }));
    const matGeo = trackDisp(new THREE.PlaneGeometry(PW + 0.03, PH + 0.03));
    const matMaterial = trackDisp(
      new THREE.MeshBasicMaterial({ color: '#031220' })
    );
    const posterGeo = trackDisp(new THREE.PlaneGeometry(PW, PH));
    const haloGeo = trackDisp(new THREE.PlaneGeometry(2.1 * PW, 1.75 * PH));
    const spotGeo = trackDisp(new THREE.PlaneGeometry(2.2 * PW, 2.2));
    const sconceGeo = trackDisp(new THREE.BoxGeometry(0.34, 0.06, 0.14));
    const sconceMat = trackDisp(
      new THREE.MeshBasicMaterial({ color: '#FFE8A3' })
    );
    const floorPoolGeo = trackDisp(new THREE.PlaneGeometry(1.9, 1.4));
    const shadowGeo = trackDisp(new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH));
    const labelGeo = trackDisp(new THREE.PlaneGeometry(1.12, 0.48));

    // Build 8 Track Poster & Museum Wall Label Materials
    const trackPosterMats = [];
    const trackLabelMats = [];

    for (let ti = 0; ti < SDG_TRACKS.length; ti++) {
      ((tr) => {
        const pCanvas = createFallbackPosterCanvas(tr);
        const pCtx = pCanvas.getContext('2d');
        const pTex = trackDisp(applyColorSpace(new THREE.CanvasTexture(pCanvas)));
        const pMat = trackDisp(new THREE.MeshBasicMaterial({ map: pTex }));
        trackPosterMats.push(pMat);

        const artImg = new Image();
        artImg.crossOrigin = 'anonymous';
        artImg.onload = () => {
          if (isDisposed) return;
          pCtx.clearRect(0, 0, 600, 800);
          pCtx.drawImage(artImg, 0, 0, 600, 800);
          const grad = pCtx.createLinearGradient(0, 496, 0, 800);
          grad.addColorStop(0, 'rgba(3, 19, 34, 0)');
          grad.addColorStop(1, 'rgba(3, 19, 34, 0.88)');
          pCtx.fillStyle = grad;
          pCtx.fillRect(0, 496, 600, 304);

          pCtx.fillStyle = '#FFBE55';
          pCtx.font = '500 18px "IBM Plex Mono", monospace';
          pCtx.textAlign = 'left';
          pCtx.fillText(`TRACK 0${tr.id + 1} \u2022 ${tr.sdgCode}`, 36, 646);

          pCtx.fillStyle = '#FFFFFF';
          pCtx.font = '400 38px "Instrument Serif", Georgia, serif';
          wrapCanvasText(pCtx, tr.title, 36, 696, 528, 42);

          pTex.needsUpdate = true;
        };
        artImg.onerror = () => {
          // Keep clean procedural fallback canvas if image fails
        };
        artImg.src = tr.imgUrl;

        const lCanvas = document.createElement('canvas');
        lCanvas.width = 720;
        lCanvas.height = 310;
        const lCtx = lCanvas.getContext('2d');
        lCtx.clearRect(0, 0, 720, 310);

        lCtx.fillStyle = '#FFBE55';
        lCtx.font = '500 22px "IBM Plex Mono", monospace';
        lCtx.textAlign = 'left';
        lCtx.fillText(`TRACK 0${tr.id + 1} \u2022 ${tr.sdgCode}`, 6, 36);

        lCtx.fillStyle = '#FFFFFF';
        lCtx.font = '400 42px "Instrument Serif", Georgia, serif';
        const nextY = wrapCanvasText(lCtx, tr.title, 6, 94, 706, 46);

        lCtx.fillStyle = '#C8DCEF';
        lCtx.font = '400 22px "Inter", sans-serif';
        wrapCanvasText(lCtx, tr.labelSummary, 6, nextY + 38, 706, 28);

        const lTex = trackDisp(
          applyColorSpace(new THREE.CanvasTexture(lCanvas))
        );
        trackLabelMats.push(
          trackDisp(
            new THREE.MeshBasicMaterial({
              map: lTex,
              transparent: true,
              depthWrite: false,
            })
          )
        );
      })(SDG_TRACKS[ti]);
    }

    const rayTargets = [];
    const plaqueList = [];
    const plaqueMeshes = [];

    function createPlaque(trackId, angle, radius, isOuter) {
      const grp = new THREE.Group();
      const px = radius * Math.cos(angle);
      const pz = radius * Math.sin(angle);
      grp.position.set(px, PY, pz);
      if (isOuter) {
        grp.lookAt(0, PY, 0);
      } else {
        grp.lookAt(px * 2, PY, pz * 2);
      }

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(0, 0.05, 0.005);
      grp.add(halo);

      // Gallery overhead spotlight wash & sconce fixture above plaque
      const spot = new THREE.Mesh(spotGeo, spotMat);
      spot.position.set(0, PH * 0.5 + 0.58, 0.015);
      grp.add(spot);

      const sconce = new THREE.Mesh(sconceGeo, sconceMat);
      sconce.position.set(0, PH * 0.5 + 1.55, 0.22);
      grp.add(sconce);

      // Floor reflection sheen pool beneath plaque
      const pool = new THREE.Mesh(floorPoolGeo, floorPoolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, -PY + 0.015, 0.85);
      grp.add(pool);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, -0.06, 0.01);
      grp.add(shadow);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, 0, 0.045);
      grp.add(frame);

      const innerMat = new THREE.Mesh(matGeo, matMaterial);
      innerMat.position.set(0, 0, 0.079);
      grp.add(innerMat);

      const poster = new THREE.Mesh(posterGeo, trackPosterMats[trackId]);
      poster.position.set(0, 0, 0.084);
      poster.userData = { trackId, angle, isOuter };
      grp.add(poster);

      const label = new THREE.Mesh(labelGeo, trackLabelMats[trackId]);
      label.position.set(-PW / 2 + 0.56, -PH / 2 - 0.4, 0.02);
      grp.add(label);

      scene.add(grp);
      rayTargets.push(poster);
      plaqueMeshes[trackId] = poster;
      plaqueList.push({ trackId, angle, isOuter, mesh: poster });
    }

    // Strictly 8 plaques in alternating zig-zag sequence (never opposite)
    for (let i = 0; i < 8; i++) {
      const pAngle = -i * STEP;
      const pIsOuter = i % 2 === 0;
      const pRadius = pIsOuter ? R - 0.02 : RIN + 0.02;
      createPlaque(i, pAngle, pRadius, pIsOuter);
    }

    function getWalkPose() {
      const mobile = (mountEl.clientWidth || window.innerWidth) <= 819;
      return {
        r: mobile ? 15.4 : 15.6,
        yaw: mobile ? -0.34 : -0.22,
        y: mobile ? 2.0 : 2.02,
        pitch: mobile ? -0.08 : -0.1,
      };
    }

    let cachedSectionTop = 0;
    let cachedSectionTravel = 1;
    function syncSectionScrollBounds() {
      const sy = window.scrollY || window.pageYOffset || 0;
      cachedSectionTop = sectionEl.getBoundingClientRect().top + sy;
      cachedSectionTravel = Math.max(
        1,
        sectionEl.offsetHeight - window.innerHeight
      );
    }
    syncSectionScrollBounds();
    const stopBodyResize = observeResize(document.body, syncSectionScrollBounds);

    function computeScrollTh() {
      if (reduced) return START_TH;
      const sy = window.scrollY || window.pageYOffset || 0;
      const progress = Math.max(
        0,
        Math.min(1, (sy - cachedSectionTop) / cachedSectionTravel)
      );
      return START_TH + progress * TH_SPAN;
    }

    const walkPose = getWalkPose();
    let scrollTh = computeScrollTh();
    let dragTh = 0;
    let wheelGating = false;
    let lastSyncedSy = -1;
    let lastExternalSy = window.scrollY || window.pageYOffset || 0;
    let endSettledAt = 0;
    let startSettledAt = 0;
    let camState = {
      th: scrollTh,
      r: walkPose.r,
      yaw: walkPose.yaw,
      y: walkPose.y,
      pitch: walkPose.pitch,
    };
    let targetTh = clampTh(scrollTh);
    let focusState = null;
    let glide = null;
    let isActive = false;
    let rafId = 0;
    let lastTime = performance.now();
    let lastReportedTrack = 0;
    activeTrackRef.current = 0;

    function shortestAngleDelta(fromA, toA) {
      const d = ((toA - fromA + Math.PI) % (Math.PI * 2)) - Math.PI;
      return d < -Math.PI ? d + Math.PI * 2 : d;
    }

    function applyCameraPose(pose) {
      const px = pose.r * Math.cos(pose.th);
      const pz = pose.r * Math.sin(pose.th);
      camera.position.set(px, pose.y, pz);

      const tx = Math.sin(pose.th);
      const tz = -Math.cos(pose.th);
      const nx = Math.cos(pose.th);
      const nz = Math.sin(pose.th);

      const dx = Math.cos(pose.yaw) * tx + Math.sin(pose.yaw) * nx;
      const dz = Math.cos(pose.yaw) * tz + Math.sin(pose.yaw) * nz;
      const lookDist = 10;
      camera.lookAt(
        px + dx * lookDist,
        pose.y + Math.sin(pose.pitch) * lookDist,
        pz + dz * lookDist
      );
      camera.updateMatrixWorld();
    }

    function startGlide(toPose, onDone) {
      if (reduced) {
        camState = {
          th: toPose.th,
          r: toPose.r,
          yaw: toPose.yaw,
          y: toPose.y,
          pitch: toPose.pitch,
        };
        targetTh = toPose.th;
        glide = null;
        if (onDone) onDone();
        applyCameraPose(camState);
        renderer.render(scene, camera);
        return;
      }
      glide = {
        start: performance.now(),
        dur: 950,
        from: {
          th: camState.th,
          r: camState.r,
          yaw: camState.yaw,
          y: camState.y,
          pitch: camState.pitch,
        },
        to: toPose,
        onDone: onDone || null,
      };
    }

    function focusOnPlaque(plaque) {
      focusState = {
        trackId: plaque.trackId,
        angle: plaque.angle,
        isOuter: plaque.isOuter,
      };
      activeTrackRef.current = plaque.trackId;
      lastReportedTrack = plaque.trackId;
      setFocusedPlaque(focusState);
      setActiveTrackIdx(plaque.trackId);

      const mobile = (mountEl.clientWidth || window.innerWidth) <= 819;
      const thDelta = shortestAngleDelta(camState.th, plaque.angle);
      const targetAngle = camState.th + thDelta;
      const destR = plaque.isOuter
        ? mobile
          ? R - 5.15
          : R - 4.26
        : mobile
          ? RIN + 5.15
          : RIN + 4.26;
      const destYaw = plaque.isOuter ? Math.PI / 2 : -Math.PI / 2;

      startGlide(
        {
          th: targetAngle,
          r: destR,
          yaw: destYaw,
          y: PY - 0.36,
          pitch: 0,
        },
        () => {
          targetTh = clampTh(camState.th);
        }
      );
    }

    function exitFocus(desiredTh) {
      if (!focusState) return;
      focusState = null;
      setFocusedPlaque(null);
      const wp = getWalkPose();
      scrollTh = computeScrollTh();
      const nextTh =
        typeof desiredTh === 'number'
          ? clampTh(desiredTh)
          : clampTh(scrollTh + dragTh);
      dragTh = nextTh - scrollTh;
      targetTh = nextTh;
      startGlide({
        th: nextTh,
        r: wp.r,
        yaw: wp.yaw,
        y: wp.y,
        pitch: wp.pitch,
      });
    }

    function stepPlaque(dir) {
      const currentIdx = focusState
        ? focusState.trackId
        : activeTrackRef.current;
      const nextIdx = Math.max(0, Math.min(7, currentIdx + dir));
      const desiredTh = clampTh(
        -nextIdx * STEP + (nextIdx === 0 ? 0.16 : 0.08)
      );
      if (focusState) {
        exitFocus(desiredTh);
      } else {
        targetTh = desiredTh;
        dragTh = 0;
        wheelGating = true;
        endSettledAt = 0;
        startSettledAt = 0;
        const p = thToProgress(desiredTh);
        const targetSy = cachedSectionTop + p * cachedSectionTravel;
        lastSyncedSy = targetSy;
        window.scrollTo({ top: targetSy, behavior: 'instant' });
      }
    }

    controlsRef.current = {
      stepPlaque,
      focusTrack: (idx) => {
        if (plaqueList[idx]) focusOnPlaque(plaqueList[idx]);
      },
      exitFocus: () => {
        exitFocus();
      },
      isFocused: () => !!focusState,
    };

    const domEl = renderer.domElement;
    let cachedDomRect = domEl.getBoundingClientRect();
    let cachedStageRect = stageEl.getBoundingClientRect();
    function updateCachedRects() {
      cachedDomRect = domEl.getBoundingClientRect();
      cachedStageRect = stageEl.getBoundingClientRect();
      syncSectionScrollBounds();
    }

    function onPageScroll() {
      const sy = window.scrollY || window.pageYOffset || 0;
      if (Math.abs(sy - lastSyncedSy) < 1.5) return;
      const jumpDist = Math.abs(sy - lastExternalSy);
      lastExternalSy = sy;
      syncSectionScrollBounds();
      wheelGating = false;
      endSettledAt = 0;
      startSettledAt = 0;
      if (focusState) return;
      scrollTh = computeScrollTh();
      targetTh = clampTh(scrollTh + dragTh);
      dragTh = targetTh - scrollTh;
      if (
        isProgrammaticScrollBypassed() ||
        jumpDist > Math.max(420, window.innerHeight * 0.7)
      ) {
        camState.th = targetTh;
      }
    }
    window.addEventListener('scroll', onPageScroll, { passive: true });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);
    let pointerDirty = false;
    let dragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastPointerX = 0;
    let movedDist = 0;
    let hoveredHit = null;

    function updatePointerNdc(ev) {
      const rw = Math.max(1, cachedDomRect.width);
      const rh = Math.max(1, cachedDomRect.height);
      pointerNdc.x = ((ev.clientX - cachedDomRect.left) / rw) * 2 - 1;
      pointerNdc.y = -((ev.clientY - cachedDomRect.top) / rh) * 2 + 1;
      pointerDirty = true;
      if (cursorPillRef.current) {
        cursorPillRef.current.style.transform = `translate3d(${(ev.clientX - cachedStageRect.left + 14).toFixed(1)}px, ${(ev.clientY - cachedStageRect.top - 18).toFixed(1)}px, 0)`;
      }
    }

    function onPointerDown(ev) {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      updateCachedRects();
      dragging = true;
      pointerDownX = ev.clientX;
      pointerDownY = ev.clientY;
      lastPointerX = ev.clientX;
      movedDist = 0;
      updatePointerNdc(ev);
    }

    function onPointerMove(ev) {
      updatePointerNdc(ev);
      if (!dragging) return;
      const dx = ev.clientX - lastPointerX;
      const dy = ev.clientY - pointerDownY;
      movedDist = Math.max(movedDist, Math.hypot(ev.clientX - pointerDownX, dy));
      lastPointerX = ev.clientX;
      if (movedDist > 6) {
        if (focusState) {
          exitFocus();
        }
        dragTh -= dx * 0.00062;
        targetTh = clampTh(scrollTh + dragTh);
        dragTh = targetTh - scrollTh;
      }
    }

    function onPointerUp() {
      if (!dragging) return;
      dragging = false;
      if (movedDist <= 6) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(rayTargets, false);
        if (hits.length > 0) {
          const hitData = hits[0].object.userData;
          if (focusState && focusState.trackId === hitData.trackId) {
            setModalTrackId(hitData.trackId);
          } else {
            focusOnPlaque(hitData);
          }
        } else if (focusState) {
          exitFocus();
        }
      }
    }

    function onPointerLeave() {
      dragging = false;
      pointerDirty = false;
      pointerNdc.set(-99, -99);
      hoveredHit = null;
      setHoveringPlaque(false);
    }

    function applyGatedProgressDelta(deltaPx) {
      if (focusState) {
        exitFocus(camState.th);
      }
      wheelGating = true;
      const curTgtP = thToProgress(targetTh);
      const stepP = Math.max(-0.16, Math.min(0.16, deltaPx / 1050));
      const nextTgtP = clamp01(curTgtP + stepP);
      if (stepP > 0) startSettledAt = 0;
      if (stepP < 0) endSettledAt = 0;
      dragTh *= 0.55;
      targetTh = progressToTh(nextTgtP);
    }

    function onWindowWheel(ev) {
      if (reduced || isDisposed || modalOpenRef.current || isProgrammaticScrollBypassed()) {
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

      syncSectionScrollBounds();
      const sectionBottom = cachedSectionTop + cachedSectionTravel;
      const sy = window.scrollY || window.pageYOffset || 0;
      const inPinnedZone =
        sy >= cachedSectionTop - 2 && sy <= sectionBottom + 2;

      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 2 && inPinnedZone) {
        ev.preventDefault();
        if (focusState) exitFocus();
        dragTh += dx * 0.00045;
        targetTh = clampTh(scrollTh + dragTh);
        dragTh = targetTh - scrollTh;
        return;
      }

      if (dy === 0 || Math.abs(dy) < Math.abs(dx)) return;

      // Prevent rapid downward wheel flicks from skipping entry into Track 01
      if (
        dy > 0 &&
        sy < cachedSectionTop - 0.5 &&
        sy + dy > cachedSectionTop + 1 &&
        cachedSectionTop - sy <= Math.max(240, dy * 1.25)
      ) {
        ev.preventDefault();
        if (focusState) exitFocus(START_TH);
        wheelGating = true;
        dragTh = 0;
        targetTh = START_TH;
        camState.th = START_TH;
        endSettledAt = 0;
        startSettledAt = 0;
        lastSyncedSy = cachedSectionTop;
        lastExternalSy = cachedSectionTop;
        window.scrollTo({ top: cachedSectionTop, behavior: 'instant' });
        return;
      }

      // Prevent rapid upward wheel flicks from skipping entry back onto Track 08
      if (
        dy < 0 &&
        sy > sectionBottom + 0.5 &&
        sy + dy < sectionBottom - 1 &&
        sy - sectionBottom <= Math.max(240, Math.abs(dy) * 1.25)
      ) {
        ev.preventDefault();
        if (focusState) exitFocus(END_TH);
        wheelGating = true;
        dragTh = 0;
        targetTh = END_TH;
        camState.th = END_TH;
        endSettledAt = 0;
        startSettledAt = 0;
        lastSyncedSy = sectionBottom;
        window.scrollTo({ top: sectionBottom, behavior: 'instant' });
        return;
      }

      if (!inPinnedZone) return;

      const curP = thToProgress(camState.th);
      const tgtP = thToProgress(targetTh);
      const now = performance.now();

      if (dy > 0) {
        if (tgtP >= 0.995 || curP >= 0.985) {
          wheelGating = false;
          return;
        }
        ev.preventDefault();
        applyGatedProgressDelta(dy);
      } else {
        if (tgtP <= 0.005 || curP <= 0.015) {
          wheelGating = false;
          return;
        }
        ev.preventDefault();
        applyGatedProgressDelta(dy);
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
        reduced ||
        isDisposed ||
        modalOpenRef.current ||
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

      syncSectionScrollBounds();
      const sectionBottom = cachedSectionTop + cachedSectionTravel;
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

      const curP = thToProgress(camState.th);
      const tgtP = thToProgress(targetTh);
      const now = performance.now();

      if (dy > 0) {
        if (tgtP >= 0.995 || curP >= 0.985) {
          wheelGating = false;
          return;
        }
        if (ev.cancelable) ev.preventDefault();
        applyGatedProgressDelta(dy * 1.45);
      } else {
        if (tgtP <= 0.005 || curP <= 0.015) {
          wheelGating = false;
          return;
        }
        if (ev.cancelable) ev.preventDefault();
        applyGatedProgressDelta(dy * 1.45);
      }
    }

    function onWindowTouchEnd() {
      touchAxis = null;
    }

    function onStageKeyDown(ev) {
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        stepPlaque(-1);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        stepPlaque(1);
      }
    }

    function onContextLost(ev) {
      ev.preventDefault();
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      isActive = false;
      setContextLost(true);
      setViewMode('list');
    }

    function onContextRestored() {
      setContextLost(false);
    }

    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);
    domEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    domEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('wheel', onWindowWheel, { passive: false });
    window.addEventListener('touchstart', onWindowTouchStart, { passive: true });
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('touchend', onWindowTouchEnd, { passive: true });
    stageEl.addEventListener('keydown', onStageKeyDown);

    function onResize() {
      if (isDisposed) return;
      const nw = Math.max(1, mountEl.clientWidth || 1200);
      const nh = Math.max(1, mountEl.clientHeight || 680);
      camera.aspect = nw / nh;
      camera.fov = nw >= nh ? 48 : 62;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getWebglDpr());
      renderer.setSize(nw, nh);
      updateCachedRects();
      if (!focusState) {
        const wp = getWalkPose();
        camState.r = wp.r;
        camState.yaw = wp.yaw;
        camState.y = wp.y;
        camState.pitch = wp.pitch;
      }
      applyCameraPose(camState);
      renderer.render(scene, camera);
    }
    const stopResize = observeResize(mountEl, onResize);

    function updateNearestTrack() {
      if (focusState) return;
      let bestAheadDist = Infinity;
      let bestAheadTrack = -1;
      let bestOverallDist = Infinity;
      let bestOverallTrack = 0;
      for (let p = 0; p < plaqueList.length; p++) {
        const pl = plaqueList[p];
        const dAbs = Math.abs(camState.th - pl.angle);
        if (dAbs < bestOverallDist) {
          bestOverallDist = dAbs;
          bestOverallTrack = pl.trackId;
        }
        const aheadDelta = camState.th - pl.angle;
        if (aheadDelta >= -0.06 && aheadDelta < bestAheadDist) {
          bestAheadDist = aheadDelta;
          bestAheadTrack = pl.trackId;
        }
      }
      const chosen = bestAheadTrack !== -1 ? bestAheadTrack : bestOverallTrack;
      if (chosen !== lastReportedTrack) {
        lastReportedTrack = chosen;
        activeTrackRef.current = chosen;
        setActiveTrackIdx(chosen);
      }
    }

    function tick(now) {
      if (!isActive || isDisposed) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (glide) {
        const t = Math.min(1, (now - glide.start) / glide.dur);
        const qTh = 1 - Math.pow(1 - t, 4);
        const qYaw = 1 - Math.pow(1 - t, 2);
        const qCub = 1 - Math.pow(1 - t, 3);
        camState.th = glide.from.th + (glide.to.th - glide.from.th) * qTh;
        camState.yaw = glide.from.yaw + (glide.to.yaw - glide.from.yaw) * qYaw;
        camState.r = glide.from.r + (glide.to.r - glide.from.r) * qCub;
        camState.y = glide.from.y + (glide.to.y - glide.from.y) * qCub;
        camState.pitch =
          glide.from.pitch + (glide.to.pitch - glide.from.pitch) * qCub;
        if (t >= 1) {
          const doneCb = glide.onDone;
          glide = null;
          if (doneCb) doneCb();
        }
      } else if (!focusState) {
        if (!wheelGating) {
          scrollTh = computeScrollTh();
          targetTh = clampTh(scrollTh + dragTh);
          dragTh = targetTh - scrollTh;
        }
        if (reduced) {
          camState.th = targetTh;
        } else {
          const rawStep = (targetTh - camState.th) * expDamp(5.5, dt);
          const maxStep = 1.15 * dt;
          camState.th += Math.max(-maxStep, Math.min(maxStep, rawStep));
          if (Math.abs(targetTh - camState.th) < 0.0006) {
            camState.th = targetTh;
          }
        }

        const curP = thToProgress(camState.th);
        const tgtP = thToProgress(targetTh);
        if (curP >= 0.99 && tgtP >= 0.995) {
          if (endSettledAt === 0) endSettledAt = now;
        } else {
          endSettledAt = 0;
        }
        if (curP <= 0.01 && tgtP <= 0.005) {
          if (startSettledAt === 0) startSettledAt = now;
        } else {
          startSettledAt = 0;
        }

        if (wheelGating && !isProgrammaticScrollBypassed()) {
          const desiredSy = cachedSectionTop + curP * cachedSectionTravel;
          const curSy = window.scrollY || window.pageYOffset || 0;
          if (Math.abs(curSy - desiredSy) >= 0.5) {
            lastSyncedSy = desiredSy;
            window.scrollTo({ top: desiredSy, behavior: 'instant' });
          }
        }
      }

      applyCameraPose(camState);
      updateNearestTrack();

      if (pointerDirty && !dragging && pointerNdc.x > -2 && pointerNdc.y > -2) {
        pointerDirty = false;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(rayTargets, false);
        const nextHit = hits.length > 0 ? hits[0].object.userData : null;
        if (!!nextHit !== !!hoveredHit) {
          hoveredHit = nextHit;
          setHoveringPlaque(!!nextHit);
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId === 0 && isActive) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    applyCameraPose(camState);
    updateNearestTrack();
    renderer.render(scene, camera);

    const stopGate = createVisibilityGate(
      sectionEl,
      (active) => {
        isActive = active;
        if (active) {
          updateCachedRects();
          startLoop();
        } else if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 }
    );

    return () => {
      isDisposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      stopGate();
      stopResize();
      stopBodyResize();
      window.removeEventListener('scroll', onPageScroll);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('wheel', onWindowWheel);
      window.removeEventListener('touchstart', onWindowTouchStart);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowTouchEnd);
      stageEl.removeEventListener('keydown', onStageKeyDown);
      for (let d = 0; d < disposables.length; d++) {
        if (disposables[d] && typeof disposables[d].dispose === 'function') {
          disposables[d].dispose();
        }
      }
      renderer.dispose();
    };
    }

    import('three')
      .then((THREE) => {
        if (isCancelled) return;
        cleanUpScene = initGalleryScene(THREE);
      })
      .catch(() => {
        if (!isCancelled) {
          setContextLost(true);
          setViewMode('list');
        }
      });

    return () => {
      isCancelled = true;
      if (cleanUpScene) cleanUpScene();
    };
  }, [viewMode, galleryNear, contextLost]);

  const displayIdx = focusedPlaque ? focusedPlaque.trackId : activeTrackIdx;
  const displayTrack = SDG_TRACKS[displayIdx] || SDG_TRACKS[0];
  const modalTrack = modalTrackId !== null ? SDG_TRACKS[modalTrackId] : null;
  const usePinnedScroll = viewMode === 'gallery' && !reducedMotion;
  const activeIsLeftWall = displayIdx % 2 === 1;

  return (
    <section
      id="themes"
      ref={sectionRef}
      className={'relative z-20 ' + (usePinnedScroll ? 'h-[380vh]' : 'pt-[76px] pb-3 bg-[#001220]')}
    >
      <div
        className={
          usePinnedScroll
            ? 'sticky top-0 h-[100svh] pt-[76px] pb-3 bg-[#001220] flex flex-col justify-center overflow-hidden'
            : ''
        }
      >
        <div
          className={
            'max-w-[1380px] w-full mx-auto px-3 sm:px-5 ' +
            (usePinnedScroll ? 'h-full flex flex-col' : '')
          }
        >
          <div
            className={
              'rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 overflow-hidden relative ' +
              (usePinnedScroll ? 'flex-1 flex flex-col min-h-0' : '')
            }
          >
            {/* Compact Centered Header */}
            <div className="px-6 py-4 sm:px-8 sm:py-5 lg:px-10 lg:py-6 shrink-0 text-center max-w-2xl mx-auto">
              <div className="font-mono text-xs uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                {'03 \u2022 SDG INNOVATION THEMES'}
              </div>
              <h2
                className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
                style={{
                  fontFamily: "'Instrument Serif', serif",
                  fontSize: 'clamp(26px, 3vw, 40px)',
                }}
              >
                Eight tracks for{' '}
                <em className="not-italic text-[#C8DCEF]">
                  sustainable impact.
                </em>
              </h2>
              <p className="hidden sm:block text-[#B6C9DC] text-sm leading-relaxed mt-1.5">
                Explore the 8 UN SDG innovation tracks and problem briefs.
              </p>
            </div>

            {/* Interactive 3D Gallery Stage (or LIST View) */}
            <div
              ref={stageRef}
              tabIndex={0}
              className={
                (usePinnedScroll
                  ? 'relative flex-1 min-h-0 '
                  : 'relative w-full min-h-[540px] ') +
                'w-full bg-[#031322] border-t border-[#93C5FD]/15 overflow-hidden select-none focus:outline-none'
              }
            >
              {viewMode === 'gallery' ? (
                <>
                  <div
                    ref={mountRef}
                    className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
                  />
                  {/* Soft borderless atmospheric radial scrim */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[19]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(3, 19, 34, 0.74) 0%, rgba(3, 19, 34, 0.34) 48%, transparent 76%)',
                    }}
                  />
                  {/* Rolling Counter + Wall-Aligned (md+) / Centered (< md) Theme Overlay */}
                  <div
                    style={{
                      opacity: focusedPlaque ? 0 : 1,
                      pointerEvents: 'none',
                      transition: reducedMotion
                        ? 'opacity 0ms'
                        : 'opacity 0.35s ease',
                    }}
                    className={
                      'absolute top-[46%] md:top-1/2 -translate-y-1/2 z-20 flex flex-col ' +
                      'left-4 right-4 items-center text-center md:w-[82vw] md:max-w-[500px] ' +
                      (activeIsLeftWall
                        ? 'md:left-[11%] md:right-auto md:text-left md:items-start'
                        : 'md:right-[11%] md:left-auto md:text-right md:items-end')
                    }
                  >
                    {/* A. Rolling Odometer Counter (01 .. 08 / 08) */}
                    <div
                      className={
                        'font-mono text-xs sm:text-[13px] font-medium tracking-[0.14em] text-[#FDE6B8] mb-2 md:mb-3 inline-flex items-center gap-1.5 justify-center ' +
                        (activeIsLeftWall
                          ? 'md:justify-start md:text-left'
                          : 'md:justify-end md:text-right')
                      }
                    >
                      <span
                        className="inline-block overflow-hidden align-top"
                        style={{ height: '1.3em', lineHeight: '1.3em' }}
                      >
                        <span
                          className="flex flex-col"
                          style={{
                            transform: `translate3d(0, -${displayIdx * 1.3}em, 0)`,
                            transition: reducedMotion
                              ? 'transform 0ms'
                              : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        >
                          {SDG_TRACKS.map((tr, idx) => (
                            <span
                              key={tr.id}
                              className="block"
                              style={{ height: '1.3em', lineHeight: '1.3em' }}
                            >
                              {`0${idx + 1}`}
                            </span>
                          ))}
                        </span>
                      </span>
                      <span className="text-[#93C5FD]">/ 08</span>
                    </div>

                    {/* B. Stacked 8-Theme Staggered Line-by-Line Rise */}
                    <div
                      aria-live="polite"
                      className="relative h-[165px] sm:h-[180px] w-full"
                    >
                      {SDG_TRACKS.map((tr, j) => {
                        const isLeftWall = j % 2 === 1;
                        const isAct = j === displayIdx && !focusedPlaque;
                        const offX = isLeftWall ? '-48px' : '48px';

                        function getLineStyle(lineIdx, extra) {
                          const base = extra ? { ...extra } : {};
                          if (isAct) {
                            const dly = reducedMotion ? 0 : 60 + lineIdx * 55;
                            base.opacity = 1;
                            base.transform = 'translate3d(0, 0, 0)';
                            base.pointerEvents = 'auto';
                            base.transition = reducedMotion
                              ? 'opacity 0ms, transform 0ms'
                              : `opacity 0.68s cubic-bezier(0.22, 1, 0.36, 1) ${dly}ms, transform 0.68s cubic-bezier(0.22, 1, 0.36, 1) ${dly}ms`;
                          } else {
                            base.opacity = 0;
                            base.transform = `translate3d(${offX}, 0, 0)`;
                            base.pointerEvents = 'none';
                            base.transition = reducedMotion
                              ? 'opacity 0ms, transform 0ms'
                              : 'opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1) 0ms, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0ms';
                          }
                          return base;
                        }

                        const dotEl = (
                          <span
                            aria-hidden="true"
                            className="hidden md:inline-block w-[0.22em] h-[0.22em] rounded-full bg-[#FFBE55] shadow-[0_0_12px_rgba(255,190,85,0.85)] shrink-0"
                          />
                        );

                        return (
                          <div
                            key={tr.id}
                            aria-hidden={isAct ? 'false' : 'true'}
                            className={
                              'absolute inset-0 flex flex-col justify-center items-center text-center ' +
                              (isAct ? 'z-10 ' : 'z-0 pointer-events-none ') +
                              (isLeftWall
                                ? 'md:items-start md:text-left'
                                : 'md:items-end md:text-right')
                            }
                          >
                            {/* Line 0 */}
                            <div
                              className={
                                'font-mono text-xs uppercase tracking-[0.15em] text-[#93C5FD] text-center ' +
                                (isLeftWall ? 'md:text-left' : 'md:text-right')
                              }
                              style={getLineStyle(0)}
                            >
                              {tr.labelSummary}
                            </div>

                            {/* Line 1 */}
                            <div
                              className={
                                'text-2xl sm:text-4xl lg:text-[50px] leading-[1.04] tracking-[-0.025em] text-white font-normal mt-2 inline-flex items-center justify-center gap-2.5 sm:gap-3 ' +
                                (isLeftWall
                                  ? 'md:justify-start md:text-left'
                                  : 'md:justify-end md:text-right')
                              }
                              style={getLineStyle(1, {
                                fontFamily: "'Instrument Serif', serif",
                                textShadow: '0 4px 28px rgba(3, 19, 34, 0.95)',
                              })}
                            >
                              {isLeftWall ? dotEl : null}
                              <span>{tr.title}</span>
                              {!isLeftWall ? dotEl : null}
                            </div>

                            {/* Line 2 */}
                            <div
                              className={
                                'mt-3.5 sm:mt-4 inline-flex items-center justify-center ' +
                                (isLeftWall ? 'md:justify-start' : 'md:justify-end')
                              }
                              style={getLineStyle(2)}
                            >
                              <button
                                type="button"
                                tabIndex={isAct ? 0 : -1}
                                onClick={() => controlsRef.current.focusTrack(j)}
                                className={
                                  (isAct
                                    ? 'pointer-events-auto '
                                    : 'pointer-events-none ') +
                                  'liquid-glass liquid-glass-primary rounded-full px-6 min-h-[44px] sm:min-h-0 sm:py-2.5 text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer group'
                                }
                              >
                                <span>See problem ideas</span>
                                <span
                                  className="rw-arrow-nudge text-[#FFBE55]"
                                  aria-hidden="true"
                                >
                                  {'\u2197'}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Floating Cursor Pill */}
                  <div
                    ref={cursorPillRef}
                    aria-hidden="true"
                    className={
                      'pointer-events-none hidden md:block absolute top-0 left-0 z-30 bg-[#FFBE55] text-[#041526] font-mono text-xs font-medium uppercase tracking-[0.16em] px-3.5 py-1.5 rounded-full shadow-[0_6px_20px_rgba(255,190,85,0.45)] transition-opacity duration-150 ' +
                      (hoveringPlaque ? 'opacity-100' : 'opacity-0')
                    }
                  >
                    {focusedPlaque ? 'SEE PROBLEM IDEAS' : 'INSPECT TRACK'}
                  </div>
                </>
              ) : (
                <div className="relative z-10 w-full bg-[#031322] px-5 pb-8 pt-20 sm:p-8 sm:pt-20 lg:p-10 lg:pt-20">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-[1300px] mx-auto pb-2">
                    {SDG_TRACKS.map((tr) => (
                      <article
                        key={tr.id}
                        className="rounded-2xl bg-[#041526]/90 border border-[#FFD68C]/25 p-5 flex flex-col items-center text-center justify-between hover:border-[#FFBE55]/60 transition-colors"
                      >
                        <div className="w-full flex flex-col items-center">
                          <div className="aspect-[3/4] w-full rounded-xl overflow-hidden border border-[#C8963E]/60 bg-gradient-to-br from-[#031526] to-[#082642]">
                            <img
                              src={tr.imgUrl}
                              alt={`${tr.sdgCode} - ${tr.title}`}
                              loading="lazy"
                              decoding="async"
                              onError={(ev) => {
                                ev.currentTarget.style.opacity = '0';
                              }}
                              className="w-full h-full object-cover transition-opacity duration-300"
                            />
                          </div>
                          <div className="mt-4 flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-[0.14em]">
                            <span className="text-[#FFBE55]">
                              {`TRACK 0${tr.id + 1}`}
                            </span>
                            <span className="text-[#93C5FD]/50" aria-hidden="true">
                              {'\u2022'}
                            </span>
                            <span className="text-[#93C5FD]">
                              {tr.sdgCode}
                            </span>
                          </div>
                          <h3
                            className="text-xl sm:text-2xl text-white font-normal leading-tight mt-2"
                            style={{ fontFamily: "'Instrument Serif', serif" }}
                          >
                            {tr.title}
                          </h3>
                          <p className="text-sm text-[#C8DCEF] mt-2 leading-relaxed">
                            {tr.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setModalTrackId(tr.id)}
                          className="mt-5 w-full liquid-glass rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-2 text-xs font-mono uppercase tracking-[0.14em] text-[#FDE6B8] hover:text-white hover:scale-[1.01] cursor-pointer text-center"
                        >
                          {'See problem ideas \u2192'}
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Top-Left Status & Top-Right GALLERY / LIST + Skip Controls */}
              <div className="pointer-events-none absolute top-3 left-3 right-3 sm:top-4 sm:left-7 sm:right-7 z-20 flex flex-wrap items-center justify-between gap-2">
                <div className="pointer-events-auto bg-[#041526]/85 backdrop-blur-md border border-[#93C5FD]/25 rounded-full px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#FDE6B8] truncate max-w-[44vw] sm:max-w-xl">
                  <span className="hidden sm:inline">
                    {`THEME 0${displayIdx + 1} OF 08 \u2022 ${displayTrack.title.toUpperCase()}`}
                  </span>
                  <span className="sm:hidden">
                    {`TRACK 0${displayIdx + 1} / 08`}
                  </span>
                </div>
                <div className="pointer-events-auto flex items-center gap-2 shrink-0">
                  {viewMode === 'gallery' ? (
                    <button
                      type="button"
                      onClick={skipToTimeline}
                      className="bg-[#041526]/85 backdrop-blur-md border border-[#93C5FD]/30 rounded-full px-3 sm:px-3.5 min-h-[44px] md:min-h-0 md:py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#FDE6B8] hover:text-white hover:border-[#FFBE55]/70 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span className="hidden sm:inline">{'Skip section \u2193'}</span>
                      <span className="sm:hidden">{'Skip \u2193'}</span>
                    </button>
                  ) : null}
                  <div className="bg-[#041526]/85 backdrop-blur-md border border-[#93C5FD]/30 rounded-full p-1 flex items-center gap-1 font-mono text-xs tracking-[0.14em] shrink-0">
                  <button
                    type="button"
                    onClick={() => switchViewMode('gallery')}
                    className={
                      'px-3 sm:px-3.5 min-h-[44px] md:min-h-0 md:py-1 rounded-full transition-colors cursor-pointer ' +
                      (viewMode === 'gallery'
                        ? 'bg-[#FFBE55] text-[#041526] font-medium'
                        : 'text-[#C8DCEF] hover:text-white')
                    }
                  >
                    GALLERY
                  </button>
                  <button
                    type="button"
                    onClick={() => switchViewMode('list')}
                    className={
                      'px-3 sm:px-3.5 min-h-[44px] md:min-h-0 md:py-1 rounded-full transition-colors cursor-pointer ' +
                      (viewMode === 'list'
                        ? 'bg-[#FFBE55] text-[#041526] font-medium'
                        : 'text-[#C8DCEF] hover:text-white')
                    }
                  >
                    LIST
                  </button>
                  </div>
                </div>
              </div>

              {/* Navigation Arrows (Bottom-left on mobile, Left-middle on md+) */}
              {viewMode === 'gallery' ? (
                <div className="absolute left-3.5 bottom-3.5 md:bottom-auto md:left-7 md:top-1/2 md:-translate-y-1/2 z-20 flex flex-row md:flex-col gap-2.5 md:gap-3">
                  <button
                    type="button"
                    aria-label="Previous SDG plaque"
                    disabled={displayIdx <= 0}
                    onClick={() => controlsRef.current.stepPlaque(-1)}
                    className={
                      'w-[44px] h-[44px] rounded-full bg-[#041526]/85 border border-[#FFD68C]/45 text-white hover:bg-[#FFBE55] hover:text-[#041526] transition-colors flex items-center justify-center cursor-pointer text-lg ' +
                      (displayIdx <= 0 ? 'opacity-40 pointer-events-none' : '')
                    }
                  >
                    {'\u2190'}
                  </button>
                  <button
                    type="button"
                    aria-label="Next SDG plaque"
                    disabled={displayIdx >= 7}
                    onClick={() => controlsRef.current.stepPlaque(1)}
                    className={
                      'w-[44px] h-[44px] rounded-full bg-[#041526]/85 border border-[#FFD68C]/45 text-white hover:bg-[#FFBE55] hover:text-[#041526] transition-colors flex items-center justify-center cursor-pointer text-lg ' +
                      (displayIdx >= 7 ? 'opacity-40 pointer-events-none' : '')
                    }
                  >
                    {'\u2192'}
                  </button>
                </div>
              ) : null}

              {/* Bottom-center action pills when turned to a wall plaque */}
              {viewMode === 'gallery' && focusedPlaque ? (
                <div className="absolute bottom-20 md:bottom-20 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2.5 w-max max-w-[92vw]">
                  <button
                    type="button"
                    onClick={() => setModalTrackId(focusedPlaque.trackId)}
                    className="bg-[#FFBE55] text-[#041526] font-mono text-xs font-medium uppercase tracking-[0.16em] px-5 min-h-[44px] sm:min-h-0 sm:py-2.5 rounded-full shadow-[0_8px_26px_rgba(255,190,85,0.45)] hover:brightness-105 transition-all cursor-pointer"
                  >
                    {'See problem ideas \u2197'}
                  </button>
                  <button
                    type="button"
                    onClick={() => controlsRef.current.exitFocus()}
                    className="liquid-glass rounded-full px-4 min-h-[44px] sm:min-h-0 sm:py-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[#DCE8F4] hover:text-white cursor-pointer"
                  >
                    {'\u2190 Back to Corridor'}
                  </button>
                </div>
              ) : null}

              {/* Bottom Caption & Action Bar */}
              {viewMode === 'gallery' ? (
                <div className="pointer-events-none absolute right-3.5 bottom-3.5 md:left-7 md:right-7 md:bottom-4 z-20 flex items-end justify-end md:justify-between gap-3">
                  <div className="pointer-events-auto text-right md:text-left">
                    <div className="hidden md:block text-xs font-mono uppercase tracking-[0.18em] text-[#FDE6B8]">
                      {'CURVED EXHIBITION \u2022 8 SDG TRACKS'}
                    </div>
                    <div
                      className="text-2xl sm:text-4xl lg:text-[48px] leading-[0.9] text-white tracking-[-0.02em] mt-0.5"
                      style={{ fontFamily: "'Instrument Serif', serif" }}
                    >
                      SDG TRACKS
                    </div>
                    <button
                      type="button"
                      onClick={() => switchViewMode('list')}
                      className="mt-1 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#FDE6B8] hover:text-white cursor-pointer min-h-[44px] md:min-h-0"
                    >
                      {'VIEW ALL 8 TRACKS \u2192'}
                    </button>
                  </div>
                  <div className="hidden md:block font-mono text-xs uppercase tracking-[0.14em] text-[#C8DCEF] text-right leading-relaxed">
                    {focusedPlaque ? (
                      <>
                        <div>Click plaque again for problem briefs</div>
                        <div className="text-[#FDE6B8]">
                          Press Esc or drag to step back
                        </div>
                      </>
                    ) : (
                      <>
                        <div>Scroll or drag to walk forward</div>
                        <div className="text-[#FDE6B8]">
                          Click any plaque to inspect
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* SDG Track Detail Modal (Portaled to document.body above fixed header with clearance) */}
      {modalTrack && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={modalTrack.title}
              onClick={(ev) => {
                if (ev.target === ev.currentTarget) setModalTrackId(null);
              }}
              className="fixed inset-0 z-[60] bg-[#000A14]/82 backdrop-blur-md flex items-center justify-center pt-[82px] pb-3 sm:pb-4 px-3 sm:px-6 overflow-y-auto overscroll-contain"
            >
              <div className="relative bg-[#031220]/95 backdrop-blur-md border border-[#FFD68C]/35 rounded-[24px] max-w-[1040px] w-full max-h-[calc(100svh-96px)] flex flex-col overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
                <button
                  key={`close-${modalTrack.id}`}
                  type="button"
                  aria-label="Close track brief"
                  onClick={() => setModalTrackId(null)}
                  className="rw-close-btn absolute top-3 right-3 sm:top-4 sm:right-4 z-30 w-11 h-11 rounded-full bg-[#061C30] border border-[#93C5FD]/30 text-[#C8DCEF] hover:text-white hover:border-[#FFBE55] flex items-center justify-center cursor-pointer text-base"
                >
                  {'\u00d7'}
                </button>
                <div className="overflow-y-auto overscroll-contain px-4 pt-4 pb-0 sm:px-5 sm:pt-5 md:p-5 lg:p-6 flex-1 min-h-0">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start">
                    <div className="md:col-span-4 flex justify-center md:block">
                      <div className="aspect-[3/4] w-full max-w-[220px] sm:max-w-[260px] md:max-w-[310px] max-h-[calc(100svh-160px)] rounded-xl overflow-hidden border-2 border-[#C8963E] bg-gradient-to-br from-[#031526] to-[#082642]">
                        <img
                          src={modalTrack.imgUrl}
                          alt={`${modalTrack.sdgCode} - ${modalTrack.title}`}
                          decoding="async"
                          onError={(ev) => {
                            ev.currentTarget.style.opacity = '0';
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div
                      key={`modal-right-${modalTrack.id}`}
                      className="md:col-span-8 flex flex-col justify-between min-w-0"
                    >
                      <div>
                        <div
                          className="rw-modal-line pr-12"
                          style={{ animationDelay: '30ms' }}
                        >
                          <span className="inline-block font-mono text-xs uppercase tracking-[0.16em] px-2.5 py-0.5 rounded-full bg-[#FFBE55]/15 border border-[#FFD68C]/40 text-[#FDE6B8]">
                            {`TRACK 0${modalTrack.id + 1} \u2022 ${modalTrack.sdgCode}`}
                          </span>
                        </div>
                        <h3
                          className="rw-modal-line text-2xl sm:text-3xl lg:text-[32px] text-white font-normal leading-tight mt-2 pr-12"
                          style={{
                            fontFamily: "'Instrument Serif', serif",
                            animationDelay: '60ms',
                          }}
                        >
                          {modalTrack.title}
                        </h3>
                        <div
                          className="rw-modal-line space-y-2 mt-1"
                          style={{ animationDelay: '90ms' }}
                        >
                          <div className="text-sm text-[#93C5FD]">
                            {modalTrack.subtitle}
                          </div>
                          <div>
                            <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#FDE6B8] mb-1">
                              UN SDG GOALS CARRIED
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {modalTrack.sdgGoals.map((goal) => (
                                <span
                                  key={goal}
                                  className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#08243E] border border-[#93C5FD]/30 text-[#DCE8F4]"
                                >
                                  {goal}
                                </span>
                              ))}
                            </div>
                          </div>
                          <p className="text-sm text-[#DCE8F4] leading-snug">
                            {modalTrack.summary}
                          </p>
                        </div>
                        <div
                          className="rw-modal-line mt-3"
                          style={{ animationDelay: '120ms' }}
                        >
                          <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#FDE6B8] mb-1.5">
                            SAMPLE PROBLEM STATEMENTS
                          </div>
                          <ul className="space-y-1.5 text-sm leading-snug text-[#E4EEF7]">
                            {modalTrack.prompts.map((pr) => (
                              <li key={pr} className="flex items-start gap-2">
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-[#FFBE55] mt-1.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{pr}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div
                          className="rw-modal-line mt-3 bg-[#061C30]/80 border border-[#93C5FD]/25 rounded-xl p-2.5 sm:p-3"
                          style={{ animationDelay: '150ms' }}
                        >
                          <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#93C5FD]">
                            EVALUATION FOCUS
                          </div>
                          <p className="text-sm text-[#DCE8F4] mt-0.5 leading-snug">
                            {modalTrack.evaluation}
                          </p>
                        </div>
                      </div>
                      <div className="sticky bottom-0 z-30 md:static bg-[#031220] md:bg-transparent pt-2.5 pb-3 md:pb-0 md:pt-3 -mx-4 px-4 sm:-mx-5 sm:px-5 md:mx-0 md:px-0 mt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setModalTrackId((modalTrack.id + 7) % 8)
                            }
                            className="liquid-glass rounded-full px-3.5 min-h-[44px] md:min-h-0 md:py-1.5 text-xs font-mono text-[#C8DCEF] hover:text-white cursor-pointer"
                          >
                            {'\u2190 Previous'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModalTrackId((modalTrack.id + 1) % 8)
                            }
                            className="liquid-glass rounded-full px-3.5 min-h-[44px] md:min-h-0 md:py-1.5 text-xs font-mono text-[#C8DCEF] hover:text-white cursor-pointer"
                          >
                            {'Next Track \u2192'}
                          </button>
                        </div>
                        <RegisterButton
                          className="liquid-glass liquid-glass-primary rounded-full px-5 sm:px-6 min-h-[44px] md:min-h-0 md:py-2 text-sm font-medium text-white hover:scale-[1.03] inline-flex items-center justify-center"
                        >
                          Register Team for This Track
                        </RegisterButton>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
