import React, { useEffect, useRef, useState } from 'react';
import RegisterButton from './RegisterButton';
import { prefersReducedMotion } from '../utils/motion';
import { expDamp } from '../utils/perfProfile';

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

function TiltFormatCard({
  accent,
  eyebrow,
  badgeText,
  badgeClass,
  title,
  subtitle,
  bullets,
  footerLabel,
  actionNode,
}) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const [canTilt, setCanTilt] = useState(false);

  const animRef = useRef({
    targetRx: 0,
    targetRy: 0,
    curRx: 0,
    curRy: 0,
    hovered: false,
    gx: 50,
    gy: 50,
    rafId: 0,
    lastTime: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    function sync() {
      setCanTilt(fineMq.matches && !motionMq.matches);
    }
    sync();
    if (fineMq.addEventListener) fineMq.addEventListener('change', sync);
    else if (fineMq.addListener) fineMq.addListener(sync);
    if (motionMq.addEventListener) motionMq.addEventListener('change', sync);
    else if (motionMq.addListener) motionMq.addListener(sync);
    return () => {
      if (fineMq.removeEventListener) fineMq.removeEventListener('change', sync);
      else if (fineMq.removeListener) fineMq.removeListener(sync);
      if (motionMq.removeEventListener) motionMq.removeEventListener('change', sync);
      else if (motionMq.removeListener) motionMq.removeListener(sync);
    };
  }, []);

  useEffect(() => {
    const st = animRef.current;
    if (!canTilt && cardRef.current) {
      cardRef.current.style.transform = '';
      cardRef.current.style.boxShadow = '';
      cardRef.current.style.borderColor = '';
      if (glareRef.current) glareRef.current.style.opacity = '0';
    }
    return () => {
      if (st.rafId) {
        cancelAnimationFrame(st.rafId);
        st.rafId = 0;
      }
    };
  }, [canTilt]);

  const isGold = accent === 'gold';
  const restBorder = isGold ? 'rgba(255, 190, 85, 0.45)' : 'rgba(147, 197, 253, 0.40)';
  const hoverBorder = isGold ? 'rgba(253, 230, 184, 0.72)' : 'rgba(147, 197, 253, 0.72)';
  const glareColor = isGold ? 'rgba(253, 230, 184, 0.16)' : 'rgba(147, 197, 253, 0.15)';
  const restShadow = '0 16px 42px rgba(0, 0, 0, 0.42)';
  const hoverShadow = isGold
    ? '0 24px 56px rgba(0, 0, 0, 0.62), 0 0 28px rgba(255, 190, 85, 0.18)'
    : '0 24px 56px rgba(0, 0, 0, 0.62), 0 0 28px rgba(147, 197, 253, 0.18)';

  function startAnimLoop() {
    const st = animRef.current;
    if (st.rafId !== 0) return;
    st.lastTime = performance.now();

    function step(now) {
      const el = cardRef.current;
      if (!el || !canTilt) {
        st.rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - st.lastTime) / 1000));
      st.lastTime = now;
      const alpha = expDamp(st.hovered ? 14 : 9.5, dt);

      st.curRx += (st.targetRx - st.curRx) * alpha;
      st.curRy += (st.targetRy - st.curRy) * alpha;

      const settled =
        !st.hovered &&
        Math.abs(st.curRx) < 0.03 &&
        Math.abs(st.curRy) < 0.03;

      if (settled) {
        st.curRx = 0;
        st.curRy = 0;
        el.style.transform = 'rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
        st.rafId = 0;
        return;
      }

      const lift = st.hovered ? -2 : 0;
      el.style.transform = `rotateX(${st.curRx.toFixed(2)}deg) rotateY(${st.curRy.toFixed(2)}deg) translate3d(0, ${lift}px, 0)`;
      st.rafId = requestAnimationFrame(step);
    }

    st.rafId = requestAnimationFrame(step);
  }

  function handlePointerMove(ev) {
    if (!canTilt || ev.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    const st = animRef.current;
    st.hovered = true;
    st.targetRx = (0.5 - ny) * 16; // max +-8deg
    st.targetRy = (nx - 0.5) * 16; // max +-8deg
    st.gx = nx * 100;
    st.gy = ny * 100;

    el.style.borderColor = hoverBorder;
    el.style.boxShadow = hoverShadow;
    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.background = `radial-gradient(circle 280px at ${st.gx.toFixed(1)}% ${st.gy.toFixed(1)}%, ${glareColor} 0%, transparent 72%)`;
    }
    startAnimLoop();
  }

  function handlePointerLeave() {
    if (!canTilt) return;
    const st = animRef.current;
    st.hovered = false;
    st.targetRx = 0;
    st.targetRy = 0;
    if (cardRef.current) {
      cardRef.current.style.borderColor = restBorder;
      cardRef.current.style.boxShadow = restShadow;
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
    startAnimLoop();
  }

  const depthMid = canTilt ? { transform: 'translateZ(16px)' } : undefined;
  const depthHigh = canTilt ? { transform: 'translateZ(24px)' } : undefined;

  return (
    <div style={{ perspective: '1100px' }} className="w-full h-full">
      <article
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        className={
          'h-full rounded-[22px] border p-6 sm:p-7 flex flex-col justify-between gap-6 relative will-change-transform ' +
          (isGold
            ? 'border-[#FFBE55]/45 bg-gradient-to-br from-[#072138]/95 via-[#041526] to-[#020C17] '
            : 'border-[#93C5FD]/40 bg-gradient-to-br from-[#082642]/95 via-[#041628] to-[#020C17] ') +
          (!canTilt
            ? 'hover:-translate-y-0.5 active:scale-[0.99] transition-transform duration-200'
            : 'transition-[border-color,box-shadow] duration-200')
        }
        style={{
          boxShadow: restShadow,
          transformStyle: canTilt ? 'preserve-3d' : 'flat',
        }}
      >
        {/* Clipped radial pointer glare */}
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[22px] overflow-hidden opacity-0 transition-opacity duration-300"
          style={canTilt ? { transform: 'translateZ(0px)' } : undefined}
        />

        <div
          className="relative z-10"
          style={canTilt ? { transformStyle: 'preserve-3d' } : undefined}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2"
            style={depthHigh}
          >
            <span
              className={
                'font-mono text-xs uppercase tracking-[0.16em] font-medium ' +
                (isGold ? 'text-[#FFBE55]' : 'text-[#93C5FD]')
              }
            >
              {eyebrow}
            </span>
            <span className={badgeClass}>{badgeText}</span>
          </div>

          <div style={depthMid}>
            <h3
              className="text-2xl sm:text-[28px] text-white font-normal leading-tight mt-3"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              {title}
            </h3>
            <p className="font-mono text-xs text-[#C8DCEF] tracking-[0.06em] mt-1">
              {subtitle}
            </p>

            <ul className="mt-5 space-y-2.5 text-sm text-[#EDF3F9]">
              {bullets.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 leading-snug"
                >
                  <span
                    aria-hidden="true"
                    className={
                      'w-1.5 h-1.5 rounded-full mt-2 shrink-0 ' +
                      (isGold ? 'bg-[#FFBE55]' : 'bg-[#93C5FD]')
                    }
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div
          className="relative z-10 pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-3"
          style={depthHigh}
        >
          <span
            className={
              'font-mono text-xs uppercase tracking-[0.12em] ' +
              (isGold ? 'text-[#FDE6B8]' : 'text-[#93C5FD]')
            }
          >
            {footerLabel}
          </span>
          {actionNode}
        </div>
      </article>
    </div>
  );
}

export default function FormatSection() {
  const reducedMotion = prefersReducedMotion();

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  const r1Deliverables = [
    'code.zip \u2014 clean source code archive',
    'report.pdf \u2014 overview & working screenshots',
    'chat_transcripts.zip + general.txt \u2014 AI prompt log',
    'Closes Feb 14, 7:07 PM IST \u2022 Results in 2 days',
  ];

  const r2Highlights = [
    '24-hour continuous build & live jury evaluation',
    'Direct pitching and working product demo',
    'High-speed Wi-Fi, power & all meals provided',
    'Free finale entry (\u20b90) for shortlisted teams',
  ];

  const stepperItems = [
    { num: '01', label: 'Reg Closes (Feb 12, 7:07 PM)', color: 'text-[#FDE6B8]', dot: 'bg-[#FDE6B8]' },
    { num: '02', label: 'Online Round (3 Files)', color: 'text-[#FFBE55]', dot: 'bg-[#FFBE55]' },
    { num: '03', label: '2-Day AI Results', color: 'text-[#FDE6B8]', dot: 'bg-[#FFD68C]' },
    { num: '04', label: 'Campus Finale (Feb 25\u201326)', color: 'text-[#93C5FD]', dot: 'bg-[#93C5FD]' },
  ];

  return (
    <section
      id="format"
      className="section-contain relative z-20 scroll-mt-24 pt-4 sm:pt-6 pb-6 sm:pb-8 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 lg:p-10 flex flex-col overflow-hidden relative">
          {/* Centered Editorial Header */}
          <div className="relative z-10 text-center max-w-2xl mx-auto">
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
            <p className="text-[#B6C9DC] text-sm leading-relaxed mt-2">
              Qualify remotely with your 3-file submission, then build live at KPRIET, Coimbatore.
            </p>
          </div>

          <div
            className="w-full h-px bg-white/12 my-6 sm:my-7 relative z-10"
            aria-hidden="true"
          />

          {/* Interactive 3D Side-by-Side Format Cards (Stacked & Flat on Touch/Mobile) */}
          <div className="relative z-10 max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
            <TiltFormatCard
              accent="gold"
              eyebrow={'ROUND 01 \u2022 ONLINE PRELIMINARY'}
              badgeText="Remote"
              badgeClass="font-mono text-xs uppercase tracking-[0.1em] px-2.5 py-0.5 rounded-full bg-[#FFBE55]/15 border border-[#FFD68C]/40 text-[#FFE8A3] whitespace-nowrap"
              title="Preliminary Sprint"
              subtitle={'Feb 13\u201314, 2027 \u2022 Remote Submission'}
              bullets={r1Deliverables}
              footerLabel="Single Shared Challenge"
              actionNode={
                <RegisterButton className="liquid-glass liquid-glass-primary rounded-full px-5 min-h-[44px] sm:min-h-0 sm:py-2 text-xs sm:text-sm font-medium text-white hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center whitespace-nowrap">
                  Register
                </RegisterButton>
              }
            />

            <TiltFormatCard
              accent="blue"
              eyebrow={'ROUND 02 \u2022 ON-CAMPUS FINALE'}
              badgeText="Shortlisted Teams"
              badgeClass="font-mono text-xs uppercase tracking-[0.1em] px-2.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-300/45 text-emerald-200 whitespace-nowrap"
              title="24-Hour Grand Finale"
              subtitle={'Feb 25\u201326, 2027 \u2022 KPRIET, Coimbatore'}
              bullets={r2Highlights}
              footerLabel={'\u20b930,000 Cash Prize Pool'}
              actionNode={
                <a
                  href="#prizes"
                  onClick={(ev) => {
                    ev.preventDefault();
                    scrollToSection('prizes');
                  }}
                  className="liquid-glass liquid-glass-secondary rounded-full px-5 min-h-[44px] sm:min-h-0 sm:py-2 text-xs sm:text-sm font-medium text-[#E8F1FA] hover:text-white hover:scale-[1.03] inline-flex items-center justify-center whitespace-nowrap"
                >
                  {'View Prizes \u2193'}
                </a>
              }
            />
          </div>

          {/* Resource Jump Pill */}
          <div className="mt-6 flex justify-center relative z-10">
            <a
              href="#problem"
              onClick={(ev) => {
                ev.preventDefault();
                scrollToSection('problem');
              }}
              className="liquid-glass rounded-full px-5 min-h-[44px] text-xs uppercase tracking-[0.14em] text-[#FDE6B8] hover:text-white inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {renderDocIcon()}
              <span>{'Problem Statement & Report Guidelines \u2193'}</span>
            </a>
          </div>

          {/* Responsive Bounded Milestone Stepper */}
          <div className="mt-6 pt-5 border-t border-white/10 max-w-7xl w-full mx-auto px-2 sm:px-6 relative z-10">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 font-mono text-xs">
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
                    <span aria-hidden="true" className="hidden sm:inline text-[#93C5FD]/45">
                      {'\u2192'}
                    </span>
                  ) : null}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
