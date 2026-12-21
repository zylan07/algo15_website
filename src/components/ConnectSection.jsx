import React, { useEffect, useRef, useState } from 'react';
import { SITE_CONFIG, isRegistrationLive } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';

function WhatsAppIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.77.46 3.5 1.34 5.02L2 22l5.09-1.33a9.98 9.98 0 0 0 4.95 1.31h.01c5.53 0 10.02-4.49 10.02-10.02A9.96 9.96 0 0 0 19.14 4.9 9.96 9.96 0 0 0 12.04 2Zm5.82 14.23c-.24.68-1.41 1.3-1.95 1.38-.51.08-1.16.11-1.87-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.38-5.16-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.53.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.26.62.88 2.14.96 2.3.08.15.13.34.02.54-.1.2-.15.33-.31.51-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.79 1.3 1.7 2.11 1.17 1.04 2.16 1.37 2.47 1.52.3.15.48.13.66-.08.18-.2.76-.89.96-1.19.2-.3.41-.25.69-.15.28.1 1.79.84 2.1 1 .3.15.51.23.58.35.08.13.08.74-.16 1.42Z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
      <path d="M3.5 6.5l8.5 6.2 8.5-6.2" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

export default function ConnectSection() {
  const sectionRef = useRef(null);
  const activeCardRectRef = useRef(null);
  const reducedMotion = prefersReducedMotion();
  const [visible, setVisible] = useState(reducedMotion);
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setFinePointer(
        window.matchMedia('(hover: hover) and (pointer: fine)').matches
      );
    }

    if (reducedMotion) {
      setVisible(true);
      return undefined;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    let revealed = false;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.98 && rect.bottom > 0) {
      revealed = true;
      setVisible(true);
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            if (!revealed) {
              revealed = true;
              setVisible(true);
            }
            io.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);

    return () => {
      io.disconnect();
    };
  }, [reducedMotion]);

  function handlePointerEnter(ev) {
    if (!finePointer || reducedMotion) return;
    activeCardRectRef.current = {
      el: ev.currentTarget,
      rect: ev.currentTarget.getBoundingClientRect(),
    };
  }

  function handlePointerMove(ev) {
    if (!finePointer || reducedMotion) return;
    const card = ev.currentTarget;
    let rect =
      activeCardRectRef.current && activeCardRectRef.current.el === card
        ? activeCardRectRef.current.rect
        : null;
    if (!rect) {
      rect = card.getBoundingClientRect();
      activeCardRectRef.current = { el: card, rect };
    }
    card.style.setProperty('--mx', `${(ev.clientX - rect.left).toFixed(1)}px`);
    card.style.setProperty('--my', `${(ev.clientY - rect.top).toFixed(1)}px`);
    card.style.setProperty('--spot-op', '1');
  }

  function handlePointerLeave(ev) {
    const card = ev.currentTarget;
    if (activeCardRectRef.current && activeCardRectRef.current.el === card) {
      activeCardRectRef.current = null;
    }
    card.style.setProperty('--spot-op', '0');
  }

  function handleCallCoordinatorsClick(ev) {
    ev.preventDefault();
    const target = document.getElementById('contact');
    if (target) {
      const sy = window.scrollY || window.pageYOffset || 0;
      const targetTop = Math.max(0, target.getBoundingClientRect().top + sy);
      window.scrollTo({
        top: targetTop,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('algo15:highlight-coordinators'));
    }
  }

  const registrationLive = isRegistrationLive();
  const cards = [
    {
      id: 'whatsapp',
      tag: registrationLive ? 'AFTER UNSTOP' : 'UPDATES',
      title: 'WhatsApp Group',
      desc: registrationLive
        ? 'Join the official WhatsApp group right after Unstop registration for updates.'
        : 'Join the group to hear when registration opens.',
      ctaLabel: 'Join Group',
      arrow: '\u2197',
      href: SITE_CONFIG.whatsappUrl,
      external: true,
      featured: true,
      icon: <WhatsAppIcon />,
    },
    {
      id: 'email',
      tag: 'OFFICIAL DESK',
      title: 'Email for Queries',
      desc: `Questions on rules or submissions? Email us at ${SITE_CONFIG.contactEmail}.`,
      ctaLabel: 'Mail Us',
      arrow: '\u2197',
      href: SITE_CONFIG.mailtoUrl,
      external: false,
      featured: false,
      icon: <MailIcon />,
    },
    {
      id: 'instagram',
      tag: 'UPDATES',
      title: 'Follow on Instagram',
      desc: 'Follow our official page for announcements, shortlists, and finale highlights.',
      ctaLabel: 'Follow Updates',
      arrow: '\u2197',
      href: SITE_CONFIG.instagramUrl,
      external: true,
      featured: false,
      icon: <InstagramIcon />,
    },
    {
      id: 'coordinators',
      tag: 'DIRECT SUPPORT',
      title: 'More Details',
      desc: 'Need quick help with registration or arrival? Contact our coordinators directly.',
      ctaLabel: 'Call Coordinators',
      arrow: '\u2191',
      href: '#contact',
      external: false,
      featured: false,
      onClick: handleCallCoordinatorsClick,
      icon: <PhoneIcon />,
    },
  ];

  return (
    <section
      id="connect"
      ref={sectionRef}
      className="section-contain relative z-20 pt-2 pb-10 sm:pb-14 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="h-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 lg:p-10 relative overflow-hidden">
          {/* Centered Header */}
          <div className="text-center max-w-xl mx-auto">
            <div className="font-mono text-xs uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
              {'12 \u2022 STAY CONNECTED'}
            </div>
            <h2
              className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: 'clamp(26px, 3vw, 38px)',
              }}
            >
              Stay in the loop{' '}
              <em className="not-italic text-[#C8DCEF]">at every step.</em>
            </h2>
            <p className="hidden sm:block text-[#B6C9DC] text-sm leading-relaxed mt-1.5">
              Official channels for registered squads and live updates.
            </p>
          </div>
          <div className="w-full h-px bg-white/12 my-6 sm:my-7" />

          {/* 4-Card Centered Interactive Bento Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
            {cards.map((card, idx) => (
              <div
                key={card.id}
                style={{
                  opacity: visible ? 1 : 0,
                  transform: visible
                    ? 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 18px, 0)',
                  transition: reducedMotion
                    ? 'none'
                    : `opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 60}ms, transform 0.48s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 60}ms`,
                }}
              >
                <article
                  onPointerEnter={handlePointerEnter}
                  onPointerMove={handlePointerMove}
                  onPointerLeave={handlePointerLeave}
                  className={
                    'group relative h-full rounded-2xl border p-5 sm:p-6 flex flex-col items-center text-center justify-between overflow-hidden bg-gradient-to-br from-[#072138]/90 via-[#041526]/95 to-[#020C17] ' +
                    (reducedMotion
                      ? ''
                      : 'hover:-translate-y-[3px] transition-[transform,border-color] duration-300 ') +
                    (card.featured
                      ? 'border-[#FFD68C]/38 hover:border-[#FFBE55]/70 shadow-[0_14px_34px_rgba(0,0,0,0.48)]'
                      : 'border-[#93C5FD]/25 hover:border-[#FFBE55]/55 shadow-[0_12px_28px_rgba(0,0,0,0.44)]')
                  }
                  style={{
                    '--mx': '50%',
                    '--my': '25%',
                    '--spot-op': '0',
                  }}
                >
                  {/* Featured Champagne-Gold Top Hairline on WhatsApp Card */}
                  {card.featured ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#FFBE55] to-transparent"
                    />
                  ) : null}

                  {/* Cursor Spotlight Radial Sheen (Desktop Fine Pointer) */}
                  {finePointer && !reducedMotion ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                      style={{
                        opacity: 'var(--spot-op, 0)',
                        background:
                          'radial-gradient(220px circle at var(--mx, 50%) var(--my, 25%), rgba(255, 190, 85, 0.14), rgba(147, 197, 253, 0.06) 45%, transparent 74%)',
                      }}
                    />
                  ) : null}

                  <div className="relative z-10 flex flex-col items-center">
                    <span
                      className={
                        'w-10 h-10 rounded-full bg-[#061D33] border inline-flex items-center justify-center shrink-0 transition-colors duration-300 ' +
                        (card.featured
                          ? 'border-[#FFD68C]/40 text-[#FFBE55] group-hover:border-[#FFBE55]'
                          : 'border-[#93C5FD]/30 text-[#C8DCEF] group-hover:text-[#FDE6B8] group-hover:border-[#FFBE55]/60')
                      }
                    >
                      {card.icon}
                    </span>

                    <span
                      className={
                        'mt-3 font-mono text-xs uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full border ' +
                        (card.featured
                          ? 'bg-[#FFBE55]/15 border-[#FFD68C]/45 text-[#FFE8A3]'
                          : 'bg-[#08243E]/85 border-[#93C5FD]/30 text-[#93C5FD]')
                      }
                    >
                      {card.tag}
                    </span>

                    <h3
                      className="text-2xl text-white font-normal leading-tight mt-3"
                      style={{ fontFamily: "'Instrument Serif', serif" }}
                    >
                      {card.title}
                    </h3>

                    <p className="text-sm text-[#C8DCEF] leading-relaxed mt-2">
                      {card.desc}
                    </p>
                  </div>

                  <div className="relative z-10 w-full pt-4 mt-4 border-t border-white/10">
                    <a
                      href={card.href}
                      onClick={card.onClick}
                      {...(card.external
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                      className={
                        'group/btn w-full min-h-[44px] rounded-full px-4 py-2 text-xs font-mono uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55] ' +
                        (card.featured
                          ? 'bg-[#FFBE55] text-[#041526] font-medium hover:brightness-105 shadow-[0_6px_22px_rgba(255,190,85,0.28)]'
                          : 'liquid-glass text-[#E8F1FA] hover:text-white border border-[#93C5FD]/25 hover:border-[#FDE6B8]/50')
                      }
                    >
                      <span>{card.ctaLabel}</span>
                      <span
                        aria-hidden="true"
                        className={
                          'inline-block transition-transform duration-300 ' +
                          (card.arrow === '\u2191'
                            ? 'group-hover/btn:-translate-y-0.5'
                            : 'group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5')
                        }
                      >
                        {card.arrow}
                      </span>
                    </a>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
