import React, { useEffect, useRef, useState } from 'react';
import { COORDINATORS_DATA, SITE_CONFIG } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';

function copyTextToClipboard(text, onSuccess) {
  function fallbackCopy() {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok && onSuccess) onSuccess();
    } catch (err) {}
  }

  if (
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    navigator.clipboard.writeText(text).then(
      () => {
        if (onSuccess) onSuccess();
      },
      () => {
        fallbackCopy();
      }
    );
  } else {
    fallbackCopy();
  }
}

const FOOTER_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Themes', href: '#themes' },
  { label: 'Timeline', href: '#timeline' },
  { label: 'FAQ', href: '#faq' },
];

export function ContactSection() {
  const [copiedId, setCopiedId] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [coordsHighlighted, setCoordsHighlighted] = useState(false);
  const timerRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    function onHighlightRequest() {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
      setCoordsHighlighted(true);
      highlightTimerRef.current = setTimeout(() => {
        setCoordsHighlighted(false);
        highlightTimerRef.current = null;
      }, 1450);
    }
    window.addEventListener('algo15:highlight-coordinators', onHighlightRequest);
    return () => {
      window.removeEventListener(
        'algo15:highlight-coordinators',
        onHighlightRequest
      );
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  function handleCopy(person) {
    copyTextToClipboard(person.copyValue, () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setCopiedId(person.id);
      setLiveMessage(`Copied phone number for ${person.name}`);
      timerRef.current = setTimeout(() => {
        setCopiedId(null);
        timerRef.current = null;
      }, 1800);
    });
  }

  return (
    <>
      <section
        id="contact"
        className="relative z-20 pt-[76px] pb-3 bg-[#001220]"
      >
        <div className="sr-only" aria-live="polite">
          {liveMessage}
        </div>
        <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
          <div className="h-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 px-5 py-6 sm:px-10 sm:py-8 flex flex-col justify-between overflow-hidden relative">
            {/* 12-Column Editorial Header */}
            <div className="shrink-0">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-8 items-end">
                <div className="lg:col-span-7">
                  <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                    {'10 \u2022 COORDINATORS & REACH OUT'}
                  </div>
                  <h2
                    className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1"
                    style={{
                      fontFamily: "'Instrument Serif', serif",
                      fontSize: 'clamp(22px, 2.7vw, 38px)',
                    }}
                  >
                    Connect with{' '}
                    <em className="not-italic text-[#C8DCEF]">
                      the organizing team.
                    </em>
                  </h2>
                </div>
                <div className="lg:col-span-5 lg:pb-0.5">
                  <p className="text-[#B6C9DC] text-xs sm:text-sm leading-snug">
                    Need assistance with team registration, Round 1 prototype
                    submissions, or Round 2 campus arrival at KPRIET,
                    Coimbatore? Reach out directly to our faculty or student
                    coordinators.
                  </p>
                </div>
              </div>
              <div className="w-full h-px bg-white/15 mt-3" />
            </div>

            {/* Two-Column Coordinator Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 mt-5">
            {COORDINATORS_DATA.map((group) => (
              <div key={group.groupLabel}>
                <div className="flex items-center gap-2.5 mb-2">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: group.dotColor,
                      boxShadow: `0 0 10px ${group.dotColor}`,
                    }}
                  />
                  <h3
                    className={
                      'font-mono text-[10.5px] uppercase tracking-[0.2em] ' +
                      group.labelColor
                    }
                  >
                    {group.groupLabel}
                  </h3>
                  <div className="flex-1 h-px bg-white/10" />
                </div>
                <div className="space-y-2">
                  {group.members.map((person) => {
                    const isCopied = copiedId === person.id;
                    return (
                      <div
                        key={person.id}
                        className={
                          'rounded-2xl bg-gradient-to-br from-[#072138]/90 via-[#041526]/95 to-[#020C17] border p-3 lg:p-[clamp(10px,1.4svh,15px)] flex flex-col justify-between transition-all duration-300 ' +
                          (coordsHighlighted
                            ? 'border-[#FFBE55] ring-2 ring-[#FFBE55]/70 shadow-[0_0_32px_rgba(255,190,85,0.34)] ' +
                              (reducedMotion ? '' : 'animate-pulse')
                            : 'shadow-[0_12px_28px_rgba(0,0,0,0.5)] ' +
                              group.cardBorder)
                        }
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={
                                  'font-mono text-[9.5px] uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full border ' +
                                  group.badgeStyle
                                }
                              >
                                {group.badgeLabel}
                              </span>
                              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#93C5FD]">
                                {person.dept}
                              </span>
                            </div>
                            <div
                              className="text-xl sm:text-2xl text-white font-normal leading-tight mt-1"
                              style={{ fontFamily: "'Instrument Serif', serif" }}
                            >
                              {person.name}
                            </div>
                            <div className="text-xs font-medium text-[#FDE6B8]">
                              {person.role}
                            </div>
                          </div>
                          <span
                            className={
                              'w-8 h-8 rounded-full bg-[#08243E] border flex items-center justify-center font-mono text-[11px] font-medium shrink-0 ' +
                              group.ringStyle
                            }
                          >
                            {person.initials}
                          </span>
                        </div>

                        {/* Unified Phone Action Bar */}
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#03111E]/95 border border-[#FFD68C]/30 px-3 py-1 hover:border-[#FFBE55]/75 transition-colors">
                          <a
                            href={person.dialHref}
                            aria-label={`Call ${person.name} at +91 ${person.displayPhone}`}
                            className="inline-flex items-center gap-2 font-mono text-xs sm:text-[13px] font-medium tracking-[0.03em] text-[#FFE8A3] hover:text-white underline-offset-4 hover:underline whitespace-nowrap min-h-[44px] lg:min-h-0"
                          >
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              className="shrink-0"
                              aria-hidden="true"
                            >
                              <path
                                d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
                                stroke="#FFBE55"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>{`+91 ${person.displayPhone}`}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopy(person)}
                            aria-label={
                              isCopied
                                ? `Copied ${person.displayPhone}`
                                : `Copy phone number ${person.displayPhone}`
                            }
                            className={
                              'min-h-[44px] lg:min-h-0 ' +
                              (isCopied
                                ? 'inline-flex items-center gap-1 bg-[#FFBE55] text-[#041526] font-mono text-[10px] font-medium uppercase tracking-[0.14em] px-3 py-1 rounded-full shrink-0 cursor-pointer transition-all'
                                : 'inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8DCEF] hover:text-white px-2.5 py-1 rounded-full shrink-0 cursor-pointer transition-colors')
                            }
                          >
                            {isCopied ? (
                              <svg
                                width="11"
                                height="11"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                              >
                                <path
                                  d="M20 6L9 17l-5-5"
                                  stroke="#041526"
                                  strokeWidth="2.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            ) : (
                              <svg
                                width="11"
                                height="11"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                              >
                                <rect
                                  x="9"
                                  y="9"
                                  width="13"
                                  height="13"
                                  rx="2"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                />
                                <path
                                  d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                />
                              </svg>
                            )}
                            {isCopied ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

            {/* Commanding Registration CTA Block inside Coordinators Card */}
            <div className="mt-6 pt-6 border-t border-[#93C5FD]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FFBE55] font-medium">
                  READY TO COMPETE?
                </div>
                <h3
                  className="text-2xl sm:text-3xl lg:text-[34px] text-white font-normal leading-tight mt-1 tracking-[-0.02em]"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  {"Reserve your team's spot for Algo15."}
                </h3>
                <p className="text-xs sm:text-sm text-[#B6C9DC] mt-1.5">
                  {'Registrations close Feb 12, 2027 \u2022 Teams of 2\u20134 \u2022 \u20b930,000 Cash Prize Pool'}
                </p>
              </div>
              <a
                href={SITE_CONFIG.unstopUrl}
                className="prize-monolith relative overflow-hidden rounded-full w-full lg:w-auto px-6 sm:px-14 py-4 sm:py-5 text-[15px] sm:text-lg font-medium text-white inline-flex items-center justify-center gap-2.5 sm:gap-3 hover:scale-[1.03] transition-transform group shrink-0 whitespace-nowrap"
              >
                <span className="prize-sheen-bar" aria-hidden="true" />
                <span className="relative z-10">
                  Register for Algo15 on Unstop
                </span>
                <span
                  className="relative z-10 rw-arrow-nudge text-[#FFE8A3] inline-block"
                  aria-hidden="true"
                >
                  {'\u2197'}
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function SiteFooter() {
  return (
      <footer className="relative z-20 w-full border-t border-[#93C5FD]/15 bg-[#000D18]/90">
        <div className="max-w-[1380px] mx-auto px-4 md:px-5 lg:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-4 md:gap-2.5 lg:gap-6">
          {/* LEFT: Brand & Compact Single-Line Attribution */}
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-2 lg:gap-3.5 shrink-0">
            <a
              href="#home"
              className="text-2xl md:text-[21px] lg:text-2xl text-white font-normal tracking-tight sky-text-shadow min-h-[44px] md:min-h-0 inline-flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55] rounded-md px-1"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Algo15
            </a>
            <span
              aria-hidden="true"
              className="hidden sm:block w-px h-5 bg-[#93C5FD]/20 shrink-0"
            />
            <span className="whitespace-nowrap text-xs md:text-[11px] lg:text-xs text-[#9FB4C8]">
              {'Dept. of CSE, KPRIET \u2022 \u00a9 2027'}
            </span>
          </div>

          {/* CENTER: Trimmed Key Section Links (Strictly 4) */}
          <nav
            className="flex items-center gap-5 md:gap-3 lg:gap-6 text-sm md:text-xs lg:text-sm text-[#C8DCEF] whitespace-nowrap"
            aria-label="Footer Navigation"
          >
            {FOOTER_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-link-underline min-h-[44px] md:min-h-0 inline-flex items-center hover:text-white transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55] rounded"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* RIGHT: Social Icon Buttons (WhatsApp, Instagram, Mail) + Back to Top */}
          <div className="flex items-center gap-2 md:gap-1.5 lg:gap-2.5 shrink-0">
            <a
              href={SITE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Algo15 WhatsApp"
              className="liquid-glass w-11 h-11 min-w-[44px] min-h-[44px] md:min-w-[38px] md:min-h-[38px] md:w-[38px] md:h-[38px] rounded-full inline-flex items-center justify-center border border-[#93C5FD]/25 text-[#E2ECF5] hover:text-[#FDE6B8] hover:border-[#FDE6B8]/50 hover:scale-[1.05] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55]"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.77.46 3.5 1.34 5.02L2 22l5.09-1.33a9.98 9.98 0 0 0 4.95 1.31h.01c5.53 0 10.02-4.49 10.02-10.02A9.96 9.96 0 0 0 19.14 4.9 9.96 9.96 0 0 0 12.04 2Zm5.82 14.23c-.24.68-1.41 1.3-1.95 1.38-.51.08-1.16.11-1.87-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.38-5.16-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.53.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.26.62.88 2.14.96 2.3.08.15.13.34.02.54-.1.2-.15.33-.31.51-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.79 1.3 1.7 2.11 1.17 1.04 2.16 1.37 2.47 1.52.3.15.48.13.66-.08.18-.2.76-.89.96-1.19.2-.3.41-.25.69-.15.28.1 1.79.84 2.1 1 .3.15.51.23.58.35.08.13.08.74-.16 1.42Z" />
              </svg>
            </a>

            <a
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Algo15 Instagram"
              className="liquid-glass w-11 h-11 min-w-[44px] min-h-[44px] md:min-w-[38px] md:min-h-[38px] md:w-[38px] md:h-[38px] rounded-full inline-flex items-center justify-center border border-[#93C5FD]/25 text-[#E2ECF5] hover:text-[#FDE6B8] hover:border-[#FDE6B8]/50 hover:scale-[1.05] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55]"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                <circle cx="12" cy="12" r="4.2" />
                <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
              </svg>
            </a>

            <a
              href={SITE_CONFIG.mailtoUrl}
              aria-label={`Email Algo15 at ${SITE_CONFIG.contactEmail}`}
              title={SITE_CONFIG.contactEmail}
              className="liquid-glass w-11 h-11 min-w-[44px] min-h-[44px] md:min-w-[38px] md:min-h-[38px] md:w-[38px] md:h-[38px] rounded-full inline-flex items-center justify-center border border-[#93C5FD]/25 text-[#E2ECF5] hover:text-[#FDE6B8] hover:border-[#FDE6B8]/50 hover:scale-[1.05] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55]"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
                <path d="M3.5 6.5l8.5 6.2 8.5-6.2" />
              </svg>
            </a>

            <span
              aria-hidden="true"
              className="w-px h-5 bg-[#93C5FD]/20 mx-0.5 shrink-0"
            />

            <a
              href="#home"
              onClick={(ev) => {
                ev.preventDefault();
                window.scrollTo({
                  top: 0,
                  behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                });
              }}
              className="liquid-glass liquid-glass-secondary rounded-full px-3.5 md:px-3 lg:px-4 min-h-[44px] md:min-h-0 md:py-2 font-mono text-[11px] md:text-[10px] lg:text-[11px] uppercase tracking-[0.14em] text-[#DCE8F4] hover:text-white inline-flex items-center justify-center whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE55]"
            >
              {'BACK TO TOP \u2191'}
            </a>
          </div>
        </div>
      </footer>
  );
}

export default function ContactFooterSection() {
  return (
    <>
      <ContactSection />
      <SiteFooter />
    </>
  );
}
