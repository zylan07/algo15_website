import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroCountdownSection from './components/HeroCountdownSection';
import AboutSection from './components/AboutSection';
import CustomCursor from './components/CustomCursor';
import { prefersReducedMotion } from './utils/motion';
import {
  clearProgrammaticScrollBypass,
  setProgrammaticScrollBypass,
} from './utils/scrollBypass';

const NotFoundPage = lazy(() => import('./components/NotFoundPage'));

const MAIN_TITLE =
  'Algo15 — Software Edition | 24-Hour SDG Hackathon, CSE KPRIET';
const NOT_FOUND_TITLE = '404 — Route Not Found | Algo15 Software Edition';

function isRootPathname(path) {
  if (!path) return true;
  const normalized = path.replace(/\/+$/, '');
  return normalized === '' || normalized === '/index.html';
}

const FormatSection = lazy(() => import('./components/FormatSection'));
const ThemesSection = lazy(() => import('./components/ThemesSection'));
const TimelineSection = lazy(() => import('./components/TimelineSection'));
const PrizesSection = lazy(() => import('./components/PrizesSection'));
const CriteriaSection = lazy(() => import('./components/CriteriaSection'));
const SponsorsSection = lazy(() => import('./components/SponsorsSection'));
const TicketSection = lazy(() => import('./components/TicketSection'));
const RulesSection = lazy(() => import('./components/RulesSection'));
const FaqSection = lazy(() => import('./components/FaqSection'));
const ContactSection = lazy(() =>
  import('./components/ContactFooterSection').then((m) => ({
    default: m.ContactSection,
  }))
);
const ConnectSection = lazy(() => import('./components/ConnectSection'));
const SiteFooter = lazy(() =>
  import('./components/ContactFooterSection').then((m) => ({
    default: m.SiteFooter,
  }))
);

function SectionPlaceholder({ id, heightClass = 'min-h-[84svh]' }) {
  return (
    <section
      id={id}
      aria-hidden="true"
      className={`relative z-20 pt-[76px] pb-3 bg-[#001220] ${heightClass}`}
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5 h-full">
        <div className="h-[calc(100svh-88px)] min-h-[420px] rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/16" />
      </div>
    </section>
  );
}

export default function App() {
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const isNotFound = !isRootPathname(pathname);
  const pendingHashRef = useRef('');

  const [isReady, setIsReady] = useState(false);
  const [entranceDone, setEntranceDone] = useState(false);
  const [canvasesReady, setCanvasesReady] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    function onPopState() {
      setPathname(window.location.pathname);
      const nextHash = window.location.hash ? window.location.hash.slice(1) : '';
      if (nextHash) {
        pendingHashRef.current = nextHash;
        setProgrammaticScrollBypass(1800);
      }
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = isNotFound ? NOT_FOUND_TITLE : MAIN_TITLE;
  }, [isNotFound]);

  useEffect(() => {
    if (isNotFound) return undefined;
    const hashTarget = pendingHashRef.current;
    if (!hashTarget) return undefined;

    if (hashTarget === '__top__') {
      pendingHashRef.current = '';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return undefined;
    }

    let cancelled = false;
    let attempts = 0;
    setProgrammaticScrollBypass(2200);

    function tryScroll() {
      if (cancelled) return;
      const el = document.getElementById(hashTarget);
      if (el) {
        pendingHashRef.current = '';
        el.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        return;
      }
      if (attempts < 40) {
        attempts += 1;
        requestAnimationFrame(tryScroll);
      }
    }

    requestAnimationFrame(tryScroll);
    return () => {
      cancelled = true;
    };
  }, [isNotFound, reducedMotion]);

  function handleNavigateFrom404(targetUrl) {
    if (typeof window === 'undefined') return;
    const hashIndex = targetUrl.indexOf('#');
    const nextHash = hashIndex >= 0 ? targetUrl.slice(hashIndex + 1) : '';
    pendingHashRef.current = nextHash || '__top__';
    if (nextHash) {
      setProgrammaticScrollBypass(2200);
    }
    window.history.pushState(null, '', targetUrl);
    setPathname('/');
  }

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    function onChange() {
      setReducedMotion(mq.matches);
    }
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);

  // Phase 1: Reveal Hero typography promptly on document.fonts.ready (320ms max fallback), then mount WebGL canvases cleanly after entrance starts
  useEffect(() => {
    let cancelled = false;
    let settled = false;
    let handoffTimer = 0;
    let deferId = 0;

    function revealAfterTwoFrames() {
      if (settled || cancelled) return;
      settled = true;
      let revealed = false;
      function commitReveal() {
        if (revealed || cancelled) return;
        revealed = true;
        setIsReady(true);
        deferId = setTimeout(() => {
          if (!cancelled) setCanvasesReady(true);
        }, 80);
        handoffTimer = setTimeout(() => {
          if (!cancelled) setEntranceDone(true);
        }, 1450);
      }
      const rafSafetyTimer = setTimeout(commitReveal, 160);
      requestAnimationFrame(() => {
        if (cancelled) return;
        requestAnimationFrame(() => {
          clearTimeout(rafSafetyTimer);
          commitReveal();
        });
      });
    }

    const fallbackTimer = setTimeout(revealAfterTwoFrames, 320);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        clearTimeout(fallbackTimer);
        revealAfterTwoFrames();
      });
    } else {
      revealAfterTwoFrames();
    }

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      clearTimeout(handoffTimer);
      clearTimeout(deferId);
    };
  }, []);

  // Fixed Navbar state + Active Section tracking (rAF throttled to eliminate layout thrashing)
  useEffect(() => {
    if (isNotFound) return undefined;

    const SECTION_IDS = [
      'contact',
      'faq',
      'rules',
      'tickets',
      'sponsors',
      'criteria',
      'prizes',
      'timeline',
      'themes',
      'format',
      'about',
    ];

    function clamp(v, minVal, maxVal) {
      return Math.max(minVal, Math.min(maxVal, v));
    }

    function computeNavState(sy) {
      const vh = Math.max(1, window.innerHeight);
      const nextScrolled = sy > 40;
      let nextSection = 'home';

      if (vh + sy >= document.documentElement.scrollHeight - 40) {
        return { scrolled: nextScrolled, section: 'contact' };
      }

      for (let i = 0; i < SECTION_IDS.length; i++) {
        const id = SECTION_IDS[i];
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= vh * 0.45) {
          nextSection = id;
          return { scrolled: nextScrolled, section: nextSection };
        }
      }

      if (reducedMotion) {
        const cdEl = document.getElementById('countdown');
        if (cdEl && cdEl.getBoundingClientRect().top <= vh * 0.55) {
          nextSection = 'countdown';
        }
      } else {
        const p = clamp(sy / (0.48 * vh), 0, 1);
        if (p >= 0.45) {
          nextSection = 'countdown';
        }
      }

      return { scrolled: nextScrolled, section: nextSection };
    }

    const initSy = window.scrollY || window.pageYOffset || 0;
    const initNav = computeNavState(initSy);
    let lastScrolled = initNav.scrolled;
    let lastSection = initNav.section;
    setNavScrolled(lastScrolled);
    setActiveSection(lastSection);

    let rafId = 0;
    function flushScroll() {
      rafId = 0;
      const sy = window.scrollY || window.pageYOffset || 0;
      const nextNav = computeNavState(sy);
      if (nextNav.scrolled !== lastScrolled) {
        lastScrolled = nextNav.scrolled;
        setNavScrolled(nextNav.scrolled);
      }
      if (nextNav.section !== lastSection) {
        lastSection = nextNav.section;
        setActiveSection(nextNav.section);
      }
    }

    function onScroll() {
      if (rafId === 0) {
        rafId = requestAnimationFrame(flushScroll);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    function onDocumentAnchorClick(ev) {
      const link =
        ev.target && ev.target.closest
          ? ev.target.closest('a[href^="#"]')
          : null;
      if (!link) return;
      const href = link.getAttribute('href');
      if (href && href.length > 1) {
        setProgrammaticScrollBypass(1800);
      }
    }

    function onWindowHashChange() {
      setProgrammaticScrollBypass(1800);
    }

    function onWindowScrollEnd() {
      clearProgrammaticScrollBypass();
    }

    document.addEventListener('click', onDocumentAnchorClick, true);
    window.addEventListener('hashchange', onWindowHashChange);
    window.addEventListener('scrollend', onWindowScrollEnd, { passive: true });

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('click', onDocumentAnchorClick, true);
      window.removeEventListener('hashchange', onWindowHashChange);
      window.removeEventListener('scrollend', onWindowScrollEnd);
    };
  }, [reducedMotion, isNotFound]);

  if (isNotFound) {
    return (
      <>
        <Suspense
          fallback={
            <div className="twilight-atmosphere-404 min-h-[100svh] w-full bg-[#001220]" />
          }
        >
          <NotFoundPage onNavigate={handleNavigateFrom404} />
        </Suspense>
        <CustomCursor />
      </>
    );
  }

  return (
    <div className="relative w-full bg-[#001220]">
      <Navbar
        isReady={isReady}
        navScrolled={navScrolled}
        activeSection={activeSection}
      />

      <HeroCountdownSection
        isReady={isReady}
        entranceDone={entranceDone}
        canvasesReady={canvasesReady}
        reducedMotion={reducedMotion}
      />

      <AboutSection />

      <Suspense fallback={<SectionPlaceholder id="format" />}>
        <FormatSection />
      </Suspense>
      <Suspense
        fallback={
          <SectionPlaceholder
            id="themes"
            heightClass="min-h-[85svh]"
          />
        }
      >
        <ThemesSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="timeline" />}>
        <TimelineSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="prizes" />}>
        <PrizesSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="criteria" />}>
        <CriteriaSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="sponsors" />}>
        <SponsorsSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="tickets" />}>
        <TicketSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="rules" heightClass="min-h-[60svh]" />}>
        <RulesSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="faq" heightClass="min-h-[64svh]" />}>
        <FaqSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="contact" heightClass="min-h-[68svh]" />}>
        <ContactSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder id="connect" heightClass="min-h-[42svh]" />}>
        <ConnectSection />
      </Suspense>
      <Suspense fallback={null}>
        <SiteFooter />
      </Suspense>
      <CustomCursor />
    </div>
  );
}
