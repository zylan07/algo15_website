import React, { useEffect, useRef, useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';
import { createVisibilityGate } from '../utils/canvasLifecycle';
import { getCanvas2dDpr } from '../utils/perfProfile';

function VaultCardIcon({ kind }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = prefersReducedMotion();
    const dpr = getCanvas2dDpr();
    const size = 192;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size * 0.5;
    const cy = size * 0.5;
    let rafId = 0;
    let isActive = true;
    const start = performance.now();

    function project3D(p, rx, ry, dist) {
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = p[0] * cosY - p[2] * sinY;
      const z1 = p[0] * sinY + p[2] * cosY;
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = p[1] * cosX - z1 * sinX;
      const z2 = p[1] * sinX + z1 * cosX;
      const sc = dist / (dist + z2);
      return [cx + x1 * sc, cy + y2 * sc, z2, sc];
    }

    function drawGlobe(t) {
      const R = 50;
      const aura = ctx.createRadialGradient(cx, cy, R * 0.35, cx, cy, R * 1.48);
      aura.addColorStop(0, 'rgba(255, 190, 85, 0.24)');
      aura.addColorStop(0.55, 'rgba(22, 78, 120, 0.28)');
      aura.addColorStop(1, 'rgba(7, 36, 62, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.48, 0, Math.PI * 2);
      ctx.fill();

      const rotY = t * 0.52;
      const tiltX = 0.32;
      const ringR = 70;

      // Back half of tilted golden-amber orbital ring
      ctx.lineWidth = 1.4;
      for (let rs = 0; rs < 64; rs++) {
        const ra0 = (rs / 64) * Math.PI * 2;
        const ra1 = ((rs + 1) / 64) * Math.PI * 2;
        const p0 = project3D(
          [Math.cos(ra0) * ringR, Math.sin(ra0) * 12, Math.sin(ra0) * ringR],
          0.48,
          -0.22,
          260
        );
        const p1 = project3D(
          [Math.cos(ra1) * ringR, Math.sin(ra1) * 12, Math.sin(ra1) * ringR],
          0.48,
          -0.22,
          260
        );
        if (p0[2] >= 0) {
          ctx.strokeStyle = 'rgba(255, 190, 85, 0.24)';
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.stroke();
        }
      }

      // Shaded 3D glass sphere core
      const sg = ctx.createRadialGradient(
        cx - R * 0.36,
        cy - R * 0.36,
        R * 0.06,
        cx + R * 0.1,
        cy + R * 0.1,
        R * 1.05
      );
      sg.addColorStop(0, '#FFFFFF');
      sg.addColorStop(0.16, '#84C5EC');
      sg.addColorStop(0.5, '#164E78');
      sg.addColorStop(0.84, '#07243E');
      sg.addColorStop(1, '#041424');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Geodesic wireframe with front/back hemisphere depth shading
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      const lats = [-0.66, -0.33, 0, 0.33, 0.66];
      for (let li = 0; li < lats.length; li++) {
        const lat = lats[li];
        const lr = Math.cos(lat) * R;
        const ly = Math.sin(lat) * R;
        for (let s = 0; s < 36; s++) {
          const a0 = (s / 36) * Math.PI * 2 + rotY;
          const a1 = ((s + 1) / 36) * Math.PI * 2 + rotY;
          const p0 = project3D([Math.cos(a0) * lr, ly, Math.sin(a0) * lr], tiltX, 0, 260);
          const p1 = project3D([Math.cos(a1) * lr, ly, Math.sin(a1) * lr], tiltX, 0, 260);
          const isFront = (p0[2] + p1[2]) * 0.5 < 0;
          ctx.strokeStyle = isFront
            ? 'rgba(255, 224, 150, 0.52)'
            : 'rgba(255, 224, 150, 0.12)';
          ctx.lineWidth = isFront ? 1.15 : 0.75;
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.stroke();
        }
      }

      for (let lo = 0; lo < 6; lo++) {
        const lon = (lo / 6) * Math.PI + rotY;
        for (let s2 = 0; s2 < 36; s2++) {
          const phi0 = (s2 / 36) * Math.PI * 2;
          const phi1 = ((s2 + 1) / 36) * Math.PI * 2;
          const p0 = project3D(
            [Math.cos(phi0) * Math.cos(lon) * R, Math.sin(phi0) * R, Math.cos(phi0) * Math.sin(lon) * R],
            tiltX,
            0,
            260
          );
          const p1 = project3D(
            [Math.cos(phi1) * Math.cos(lon) * R, Math.sin(phi1) * R, Math.cos(phi1) * Math.sin(lon) * R],
            tiltX,
            0,
            260
          );
          const isFront = (p0[2] + p1[2]) * 0.5 < 0;
          ctx.strokeStyle = isFront
            ? 'rgba(180, 222, 244, 0.52)'
            : 'rgba(180, 222, 244, 0.12)';
          ctx.lineWidth = isFront ? 1.15 : 0.75;
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.stroke();
        }
      }

      // Upper-left specular catchlight crescent
      const rimSpec = ctx.createRadialGradient(
        cx - R * 0.45,
        cy - R * 0.45,
        1,
        cx - R * 0.25,
        cy - R * 0.25,
        R * 0.72
      );
      rimSpec.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      rimSpec.addColorStop(0.55, 'rgba(147, 197, 253, 0.10)');
      rimSpec.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rimSpec;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.restore();

      // Golden specular sphere rim stroke
      const rimStroke = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rimStroke.addColorStop(0, 'rgba(255, 244, 210, 0.85)');
      rimStroke.addColorStop(0.5, 'rgba(255, 190, 85, 0.55)');
      rimStroke.addColorStop(1, 'rgba(147, 197, 253, 0.32)');
      ctx.strokeStyle = rimStroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Front half of orbital ring
      ctx.lineWidth = 1.65;
      for (let rs = 0; rs < 64; rs++) {
        const ra0 = (rs / 64) * Math.PI * 2;
        const ra1 = ((rs + 1) / 64) * Math.PI * 2;
        const p0 = project3D(
          [Math.cos(ra0) * ringR, Math.sin(ra0) * 12, Math.sin(ra0) * ringR],
          0.48,
          -0.22,
          260
        );
        const p1 = project3D(
          [Math.cos(ra1) * ringR, Math.sin(ra1) * 12, Math.sin(ra1) * ringR],
          0.48,
          -0.22,
          260
        );
        if (p0[2] < 0) {
          ctx.strokeStyle = 'rgba(255, 206, 118, 0.82)';
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.stroke();
        }
      }

      // Orbiting light node
      const nodeAng = t * 1.15;
      const nodePt = project3D(
        [Math.cos(nodeAng) * ringR, Math.sin(nodeAng) * 12, Math.sin(nodeAng) * ringR],
        0.48,
        -0.22,
        260
      );
      const ng = ctx.createRadialGradient(
        nodePt[0],
        nodePt[1],
        0,
        nodePt[0],
        nodePt[1],
        10
      );
      ng.addColorStop(0, '#FFFFFF');
      ng.addColorStop(0.35, '#FFBE55');
      ng.addColorStop(1, 'rgba(255, 190, 85, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(nodePt[0], nodePt[1], 10, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawMonolithSlab(x, y, w, h, d, topStops, leftStops, rightStops, rimCol) {
      // Soft ambient drop shadow below slab
      const sh = ctx.createRadialGradient(x, y + h + d + 6, 4, x, y + h + d + 6, w * 0.92);
      sh.addColorStop(0, 'rgba(0, 6, 14, 0.55)');
      sh.addColorStop(1, 'rgba(0, 6, 14, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(x, y + h + d + 5, w * 0.88, h * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Top isometric face with diagonal sheen
      const topG = ctx.createLinearGradient(x - w, y - h, x + w, y + h);
      topG.addColorStop(0, topStops[0]);
      topG.addColorStop(1, topStops[1]);
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x - w, y);
      ctx.closePath();
      ctx.fillStyle = topG;
      ctx.fill();
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Left face
      const leftG = ctx.createLinearGradient(x - w, y, x, y + h + d);
      leftG.addColorStop(0, leftStops[0]);
      leftG.addColorStop(1, leftStops[1]);
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + h + d);
      ctx.lineTo(x - w, y + d);
      ctx.closePath();
      ctx.fillStyle = leftG;
      ctx.fill();

      // Right face
      const rightG = ctx.createLinearGradient(x, y + h, x + w, y);
      rightG.addColorStop(0, rightStops[0]);
      rightG.addColorStop(1, rightStops[1]);
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + h + d);
      ctx.lineTo(x + w, y + d);
      ctx.closePath();
      ctx.fillStyle = rightG;
      ctx.fill();

      // Crisp specular catchlight ridge along front V-edge
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + w, y);
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + h + d);
      ctx.stroke();
    }

    function drawMonoliths(t) {
      const floatA = Math.sin(t * 1.3) * 4.0;
      const floatB = Math.sin(t * 1.3 + 1.1) * 4.0;
      const floatC = Math.sin(t * 1.3 + 2.2) * 4.0;

      const beam = ctx.createLinearGradient(cx, cy - 64, cx, cy + 64);
      beam.addColorStop(0, 'rgba(255, 255, 255, 0)');
      beam.addColorStop(0.5, 'rgba(255, 190, 85, 0.62)');
      beam.addColorStop(1, 'rgba(22, 78, 120, 0)');
      ctx.strokeStyle = beam;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 58);
      ctx.lineTo(cx, cy + 58);
      ctx.stroke();

      drawMonolithSlab(
        cx,
        cy + 32 + floatA,
        50,
        23,
        14,
        ['#236B9E', '#103B5E'],
        ['#061E34', '#031220'],
        ['#0B3554', '#164E78'],
        'rgba(147, 197, 253, 0.55)'
      );
      drawMonolithSlab(
        cx,
        cy + 1 + floatB,
        42,
        19,
        12,
        ['#62A6D8', '#256496'],
        ['#0B3252', '#061E34'],
        ['#164E78', '#2A75AB'],
        'rgba(255, 255, 255, 0.65)'
      );
      drawMonolithSlab(
        cx,
        cy - 31 + floatC,
        35,
        16,
        10,
        ['#FFF6DA', '#FFD27D'],
        ['#995C10', '#6E3F07'],
        ['#D9821E', '#FFBE55'],
        'rgba(255, 255, 255, 0.9)'
      );

      const sp = ctx.createRadialGradient(
        cx,
        cy - 38 + floatC,
        0,
        cx,
        cy - 38 + floatC,
        16
      );
      sp.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      sp.addColorStop(0.4, 'rgba(255, 190, 85, 0.45)');
      sp.addColorStop(1, 'rgba(255, 190, 85, 0)');
      ctx.fillStyle = sp;
      ctx.beginPath();
      ctx.arc(cx, cy - 38 + floatC, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawConstellation(t) {
      const R = 48;
      const verts = [
        [0, -R, 0],
        [R * 0.94, R * 0.36, 0],
        [-R * 0.47, R * 0.36, R * 0.81],
        [-R * 0.47, R * 0.36, -R * 0.81],
      ];
      const ry = t * 0.65;
      const rx = 0.35 + Math.sin(t * 0.4) * 0.14;
      const proj = [];
      for (let i = 0; i < verts.length; i++) {
        proj.push(project3D(verts[i], rx, ry, 260));
      }

      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
      cg.addColorStop(0, 'rgba(255, 190, 85, 0.32)');
      cg.addColorStop(0.55, 'rgba(22, 78, 120, 0.24)');
      cg.addColorStop(1, 'rgba(7, 36, 62, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.fill();

      const edges = [
        [0, 1],
        [0, 2],
        [0, 3],
        [1, 2],
        [2, 3],
        [3, 1],
      ];
      const sortedEdges = edges
        .map((pair, ei) => ({
          a: proj[pair[0]],
          b: proj[pair[1]],
          zAvg: (proj[pair[0]][2] + proj[pair[1]][2]) * 0.5,
          ei,
        }))
        .sort((u, v) => v.zAvg - u.zAvg);

      for (let si = 0; si < sortedEdges.length; si++) {
        const ed = sortedEdges[si];
        const a = ed.a;
        const b = ed.b;
        const depthFade = ed.zAvg > 0 ? 0.52 : 1.0;
        const eg = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
        eg.addColorStop(0, `rgba(255, 224, 150, ${(0.88 * depthFade).toFixed(2)})`);
        eg.addColorStop(0.5, `rgba(180, 222, 244, ${(0.76 * depthFade).toFixed(2)})`);
        eg.addColorStop(1, `rgba(255, 190, 85, ${(0.88 * depthFade).toFixed(2)})`);
        ctx.strokeStyle = eg;
        ctx.lineWidth = ed.zAvg > 0 ? 1.2 : 1.85;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();

        // Traveling signal pulse along strut
        const pulseT = (t * 0.55 + ed.ei * 0.23) % 1;
        const px = a[0] + (b[0] - a[0]) * pulseT;
        const py = a[1] + (b[1] - a[1]) * pulseT;
        ctx.fillStyle = `rgba(255, 246, 210, ${(0.78 * depthFade).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      const sortedNodes = proj.slice().sort((u, v) => v[2] - u[2]);
      for (let ni = 0; ni < sortedNodes.length; ni++) {
        const np = sortedNodes[ni];
        const nr = 9.5 * np[3];
        const halo = ctx.createRadialGradient(
          np[0],
          np[1],
          0,
          np[0],
          np[1],
          nr * 2.1
        );
        halo.addColorStop(0, 'rgba(255, 190, 85, 0.58)');
        halo.addColorStop(1, 'rgba(255, 190, 85, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(np[0], np[1], nr * 2.1, 0, Math.PI * 2);
        ctx.fill();

        const orb = ctx.createRadialGradient(
          np[0] - nr * 0.34,
          np[1] - nr * 0.34,
          0.5,
          np[0],
          np[1],
          nr
        );
        orb.addColorStop(0, '#FFFFFF');
        orb.addColorStop(0.45, '#FFBE55');
        orb.addColorStop(0.85, '#B67318');
        orb.addColorStop(1, '#07243E');
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(np[0], np[1], nr, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 244, 210, 0.65)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }

    function render(now) {
      if (!isActive) {
        rafId = 0;
        return;
      }
      const t = reduced ? 0.6 : (now - start) / 1000;
      ctx.clearRect(0, 0, size, size);
      if (kind === 'globe') drawGlobe(t);
      else if (kind === 'monoliths') drawMonoliths(t);
      else drawConstellation(t);

      if (!reduced && isActive) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    }

    const stopGate = createVisibilityGate(
      canvas,
      (active) => {
        isActive = active;
        if (active) {
          if (reduced) {
            render(performance.now());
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
    };
  }, [kind]);

  return (
    <canvas
      ref={canvasRef}
      className="vault-icon-canvas w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}

export default function AboutSection() {
  const sectionRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const [activeCard, setActiveCard] = useState(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setVisible(true);
      return undefined;
    }
    const el = sectionRef.current;
    if (!el) {
      setVisible(true);
      return undefined;
    }

    let revealed = false;
    let observer = null;

    function triggerReveal() {
      if (revealed) return;
      revealed = true;
      setVisible(true);
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', checkRect);
    }

    function checkRect() {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        triggerReveal();
      }
    }

    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              triggerReveal();
              break;
            }
          }
        },
        { threshold: 0.06 }
      );
      observer.observe(el);
    }

    window.addEventListener('scroll', checkRect, { passive: true });
    checkRect();

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', checkRect);
    };
  }, []);

  const cards = [
    {
      num: '/01',
      title: '24-Hour SDG Build',
      desc: 'Tackle pressing UN Sustainable Development Goal challenges with practical, working software engineered from scratch during a 24-hour sprint.',
      kind: 'globe',
    },
    {
      num: '/02',
      title: 'Two-Stage Merit Path',
      desc: 'Qualify through the February 13\u201314 online prototype round to earn free entry into the 24-hour on-campus finale at KPRIET, Coimbatore.',
      kind: 'monoliths',
    },
    {
      num: '/03',
      title: 'Teams of 2\u20134 Builders',
      desc: 'Collaborate in squads of 2 to 4 engineering students to compete for merit awards and the INR 30,000 cash prize pool.',
      kind: 'constellation',
    },
  ];

  function toggleCard(idx) {
    setActiveCard((prev) => (prev === idx ? null : idx));
  }

  function renderArrowSvg(strokeCol) {
    return (
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke={strokeCol}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h13M13 6l6 6-6 6" />
      </svg>
    );
  }

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative z-20 pt-[76px] pb-3 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="lg:h-[calc(100svh-88px)] min-h-0 rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 px-5 py-4 sm:px-10 sm:py-5 flex flex-col justify-between overflow-hidden relative">
          {/* 12-Column Asymmetric Editorial Header Grid */}
          <div className="shrink-0 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-8 items-start">
              {/* Left Column (lg:col-span-5) */}
              <div className="lg:col-span-5">
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                  {'01 \u2022 ABOUT ALGO15'}
                </div>
                <h2
                  className={
                    'vault-head-title' +
                    (visible ? ' is-visible' : '') +
                    ' leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5'
                  }
                  style={{
                    fontFamily: "'Instrument Serif', serif",
                    fontSize: 'clamp(24px, 2.8vw, 38px)',
                  }}
                >
                  Built for practical{' '}
                  <em className="not-italic text-[#C8DCEF]">SDG engineering.</em>
                </h2>
              </div>

              {/* Right Column (lg:col-span-7) */}
              <div className="lg:col-span-7 lg:pt-0.5">
                <p
                  className={
                    'vault-head-fade' +
                    (visible ? ' is-visible' : '') +
                    ' text-[#B6C9DC] text-xs sm:text-sm leading-snug'
                  }
                >
                  Algo15 — Software Edition is a 24-hour inter-college hackathon
                  hosted by the Department of Computer Science and Engineering at
                  KPRIET, Coimbatore. Anchored in the UN Sustainable Development
                  Goals, student teams advance from an online prototype sprint to
                  an on-campus finale.
                </p>
                <a
                  href="#format"
                  className={
                    'vault-head-fade' +
                    (visible ? ' is-visible' : '') +
                    ' mt-2 inline-flex items-center gap-2.5 text-xs sm:text-sm text-white hover:opacity-80 transition-opacity min-h-[44px] sm:min-h-0'
                  }
                >
                  <span className="w-6 h-6 rounded-full bg-[#FDE6B8] inline-flex items-center justify-center shrink-0">
                    {renderArrowSvg('#001220')}
                  </span>
                  <span>Explore Format</span>
                </a>
              </div>
            </div>

            {/* Full-Width Architectural Hairline across all 12 columns */}
            <div className="w-full h-px bg-white/15 mt-2.5 sm:mt-3" aria-hidden="true" />
          </div>

          {/* 3 Dual-Face 3D-Flip Interactive Cards */}
          <div className="relative z-10 lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mt-3.5 sm:mt-4">
            {cards.map((card, idx) => {
              const isActive = activeCard === idx;
              const sheenDelay = `${(idx * 1.1).toFixed(1)}s`;
              return (
                <div
                  key={card.num}
                  className={
                    'vault-card-rise lg:h-full lg:min-h-0' +
                    (visible ? ' is-visible' : '')
                  }
                  style={{
                    transitionDelay: visible ? `${idx * 150}ms` : '0ms',
                  }}
                >
                  <article
                    tabIndex={0}
                    role="button"
                    aria-pressed={isActive}
                    aria-label={`${card.title} details card`}
                    onClick={() => toggleCard(idx)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        toggleCard(idx);
                      }
                    }}
                    className={
                      'vault-card h-[285px] sm:h-[305px] lg:h-full lg:min-h-0 relative cursor-pointer select-none focus:outline-none' +
                      (isActive ? ' is-active' : '')
                    }
                  >
                    <div className="vault-card-flipper">
                      {/* FRONT FACE */}
                      <div className="vault-card-face vault-card-face-front flex flex-col items-center justify-center text-center px-5 pt-9 pb-4 gap-2">
                        <span
                          className="prize-sheen-bar"
                          aria-hidden="true"
                          style={{ animationDelay: sheenDelay, opacity: 0.72 }}
                        />
                        <div
                          className="absolute top-0 left-0 z-10 w-[64px] h-[36px] rounded-br-[16px] flex items-center justify-center text-[#FDE6B8] font-mono font-medium text-xs tracking-[-0.02em]"
                          style={{
                            borderRight: '1.5px solid rgba(255, 214, 140, 0.42)',
                            borderBottom: '1.5px solid rgba(255, 214, 140, 0.42)',
                          }}
                        >
                          {card.num}
                        </div>
                        <div className="pointer-events-none relative z-10 w-[clamp(112px,16svh,168px)] h-[clamp(112px,16svh,168px)] shrink-0 flex items-center justify-center">
                          <VaultCardIcon kind={card.kind} />
                        </div>
                        <h3
                          className="relative z-10 text-xl sm:text-2xl lg:text-[26px] leading-tight tracking-[-0.02em] text-white font-normal px-2"
                          style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                          {card.title}
                        </h3>
                        <div className="relative z-10 flex items-center justify-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#FDE6B8]/85">
                          <span className="hidden lg:inline">Hover to explore</span>
                          <span className="lg:hidden">Tap to flip</span>
                          {renderArrowSvg('rgba(253, 230, 184, 0.85)')}
                        </div>
                      </div>

                      {/* BACK FACE */}
                      <div className="vault-card-face vault-card-face-back flex flex-col items-center justify-center text-center h-full px-5 pt-9 pb-4">
                        <span
                          className="prize-sheen-bar"
                          aria-hidden="true"
                          style={{ animationDelay: sheenDelay, opacity: 0.72 }}
                        />
                        <div
                          className="absolute top-0 left-0 z-10 w-[64px] h-[36px] rounded-br-[16px] flex items-center justify-center text-[#FDE6B8] font-mono font-medium text-xs tracking-[-0.02em]"
                          style={{
                            borderRight: '1.5px solid rgba(255, 214, 140, 0.42)',
                            borderBottom: '1.5px solid rgba(255, 214, 140, 0.42)',
                          }}
                        >
                          {card.num}
                        </div>
                        <h3
                          className="relative z-10 text-xl sm:text-2xl lg:text-[26px] leading-[1.12] tracking-[-0.02em] text-white font-normal"
                          style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                          {card.title}
                        </h3>
                        <p className="relative z-10 text-xs sm:text-sm leading-relaxed text-[#DCE8F4] max-w-[34ch] mx-auto mt-2">
                          {card.desc}
                        </p>
                        <a
                          href={SITE_CONFIG.unstopUrl}
                          onClick={(ev) => ev.stopPropagation()}
                          className="relative z-10 mt-3.5 liquid-glass liquid-glass-primary rounded-full px-6 min-h-[44px] sm:min-h-0 sm:py-2 text-xs font-medium text-white inline-flex items-center gap-2 mx-auto hover:scale-[1.03]"
                        >
                          <span>Register</span>
                          {renderArrowSvg('#FFFFFF')}
                        </a>
                        <span className="lg:hidden relative z-10 mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#93C5FD]/80">
                          Tap card to flip back
                        </span>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
