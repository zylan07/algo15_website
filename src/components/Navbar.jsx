import React, { useEffect, useRef, useState } from 'react';
import { UNSTOP_URL } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';

export default function Navbar({ isReady, navScrolled, activeSection }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const reducedMotion = prefersReducedMotion();

  const navLinks = [
    { id: 'home', label: 'Home', href: '#home', active: activeSection === 'home' },
    { id: 'countdown', label: 'Countdown', href: '#countdown', active: activeSection === 'countdown' },
    { id: 'about', label: 'About', href: '#about', active: activeSection === 'about' },
    { id: 'format', label: 'Format', href: '#format', active: activeSection === 'format' },
    { id: 'themes', label: 'Themes', href: '#themes', active: activeSection === 'themes' },
    { id: 'timeline', label: 'Timeline', href: '#timeline', active: activeSection === 'timeline' },
    { id: 'prizes', label: 'Prizes', href: '#prizes', active: activeSection === 'prizes' },
    { id: 'criteria', label: 'Criteria', href: '#criteria', active: activeSection === 'criteria' },
    { id: 'sponsors', label: 'Sponsors', href: '#sponsors', active: activeSection === 'sponsors' },
    { id: 'tickets', label: 'Pass', href: '#tickets', active: activeSection === 'tickets' },
    { id: 'faq', label: 'FAQ', href: '#faq', active: activeSection === 'faq' },
    { id: 'contact', label: 'Contact', href: '#contact', active: activeSection === 'contact' },
  ];

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      if (closeBtnRef.current) closeBtnRef.current.focus();
    }, 30);

    function onKeyDown(ev) {
      if (ev.key === 'Escape') {
        setDrawerOpen(false);
        if (toggleBtnRef.current) toggleBtnRef.current.focus();
      }
    }

    function onResize() {
      if (window.innerWidth >= 768) {
        setDrawerOpen(false);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [drawerOpen]);

  function closeDrawer() {
    setDrawerOpen(false);
  }

  return (
    <>
      <header
        className={
          (isReady ? 'opacity-100 ' : 'opacity-0 ') +
          (navScrolled ? 'site-nav-scrolled ' : 'site-nav-top ') +
          'site-nav fixed top-0 left-0 right-0 z-40 h-[74px] flex items-center'
        }
      >
        <div className="flex flex-row items-center justify-between px-3.5 sm:px-5 lg:px-8 max-w-7xl mx-auto w-full gap-2 lg:gap-3">
          <a
            href="#home"
            className="text-2xl md:text-[22px] lg:text-3xl tracking-tight text-white sky-text-shadow shrink-0 min-h-[44px] md:min-h-0 inline-flex items-center"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            Algo15
          </a>

          <nav
            className="hidden md:flex items-center md:gap-1.5 lg:gap-3.5 xl:gap-5 min-w-0"
            aria-label="Primary Navigation"
          >
            {navLinks.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className={
                  (item.active
                    ? 'is-active font-medium text-white '
                    : 'text-white/[0.82] hover:text-white ') +
                  'nav-link-underline sky-text-shadow transition-colors md:text-[10.5px] lg:text-[13px] xl:text-sm whitespace-nowrap'
                }
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <a
              href="#home"
              aria-label="Algo15 Logo"
              className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 inline-flex items-center justify-center rounded-xl bg-[#001322]/90 border border-[#93C5FD]/25 p-1 shadow-[0_4px_14px_rgba(0,10,22,0.45)] hover:border-[#FFE8A3]/55 hover:scale-[1.04] transition-all shrink-0 cursor-pointer"
            >
              <img
                src="/images/algo15-logo.webp"
                alt="Algo15 logo"
                width="32"
                height="32"
                decoding="async"
                className="w-8 h-8 md:w-7 md:h-7 lg:w-8 lg:h-8 object-contain"
              />
            </a>
            <a
              href={UNSTOP_URL}
              className="liquid-glass liquid-glass-primary rounded-full px-3.5 sm:px-4 lg:px-6 min-h-[44px] md:min-h-0 md:py-1.5 lg:py-2.5 text-xs lg:text-sm font-medium text-white hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center whitespace-nowrap"
            >
              Register
            </a>
            <button
              ref={toggleBtnRef}
              type="button"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                drawerOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              onClick={() => setDrawerOpen((prev) => !prev)}
              className="md:hidden w-11 h-11 rounded-full bg-[#04182B]/85 border border-[#93C5FD]/30 text-white inline-flex items-center justify-center backdrop-blur-md hover:border-[#FFBE55]/70 transition-colors cursor-pointer"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {drawerOpen ? (
                  <>
                    <path d="M6 6l12 12" />
                    <path d="M18 6L6 18" />
                  </>
                ) : (
                  <>
                    <path d="M4 7h16" />
                    <path d="M4 12h16" />
                    <path d="M4 17h16" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Frosted-Glass Mobile Navigation Drawer (< md) */}
      <div
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation"
        aria-hidden={!drawerOpen}
        onClick={(ev) => {
          if (ev.target === ev.currentTarget) closeDrawer();
        }}
        className={
          'fixed inset-0 z-50 md:hidden bg-[#000D18]/80 backdrop-blur-md ' +
          (reducedMotion ? '' : 'transition-opacity duration-300 ') +
          (drawerOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none')
        }
      >
        <div
          className={
            'ml-auto h-full w-full max-w-[340px] bg-[#001220]/95 border-l border-[#93C5FD]/25 shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col justify-between px-5 py-4 overflow-y-auto ' +
            (reducedMotion
              ? ''
              : 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ') +
            (drawerOpen ? 'translate-x-0' : 'translate-x-full')
          }
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/15">
              <a
                href="#home"
                onClick={closeDrawer}
                className="text-2xl tracking-tight text-white"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Algo15
              </a>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close navigation menu"
                onClick={closeDrawer}
                className="w-11 h-11 rounded-full bg-[#04182B] border border-[#93C5FD]/30 text-[#DCE8F4] hover:text-white hover:border-[#FFBE55] inline-flex items-center justify-center cursor-pointer"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </svg>
              </button>
            </div>

            <nav
              aria-label="Mobile Section Links"
              className="mt-4 grid grid-cols-1 gap-1.5"
            >
              {navLinks.map((item, idx) => (
                <a
                  key={item.id}
                  href={item.href}
                  tabIndex={drawerOpen ? 0 : -1}
                  onClick={closeDrawer}
                  className={
                    'min-h-[44px] px-4 rounded-xl flex items-center justify-between text-sm transition-colors border ' +
                    (item.active
                      ? 'bg-[#FFBE55]/15 border-[#FFBE55]/55 text-[#FFE8A3] font-medium'
                      : 'bg-[#041526]/65 border-white/8 text-[#DCE8F4] hover:border-[#93C5FD]/35 hover:text-white')
                  }
                >
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[10.5px] text-[#93C5FD]">
                      {idx < 9 ? `0${idx + 1}` : String(idx + 1)}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.active ? (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-[#FFBE55] shadow-[0_0_10px_#FFBE55]"
                    />
                  ) : null}
                </a>
              ))}
            </nav>
          </div>

          <div className="pt-4 mt-4 border-t border-white/15">
            <a
              href={UNSTOP_URL}
              tabIndex={drawerOpen ? 0 : -1}
              onClick={closeDrawer}
              className="w-full min-h-[48px] liquid-glass liquid-glass-primary rounded-full px-6 py-3 text-sm font-medium text-white flex items-center justify-center gap-2"
            >
              <span>Register</span>
            </a>
            <div className="mt-2.5 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-[#9FB8CE]">
              CSE, KPRIET, Coimbatore
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
