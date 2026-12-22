import React from 'react';
import NotFoundFloralCanvas from './NotFoundFloralCanvas';

export default function NotFoundPage({ onNavigate }) {
  function handleNavClick(ev, targetPath) {
    if (
      !onNavigate ||
      ev.metaKey ||
      ev.ctrlKey ||
      ev.shiftKey ||
      ev.altKey ||
      ev.button !== 0
    ) {
      return;
    }
    ev.preventDefault();
    onNavigate(targetPath);
  }

  return (
    <div className="twilight-atmosphere-404 relative min-h-[100svh] w-full flex flex-col justify-between px-5 sm:px-10 py-4 sm:py-6 overflow-x-clip text-white selection:bg-[#FFE8A3]/25 selection:text-white">
      {/* Three.js 3D Botanical Branches, Leaves & Blossoms */}
      <NotFoundFloralCanvas />

      {/* 1. Top Minimal Header Bar */}
      <header className="relative z-10 w-full max-w-[1320px] mx-auto flex items-center justify-between gap-4 shrink-0">
        <a
          href="/"
          onClick={(e) => handleNavClick(e, '/')}
          className="font-serif-display text-[28px] sm:text-[32px] leading-none tracking-[-0.02em] text-white hover:text-[#FDE6B8] transition-colors rounded-lg px-1 min-h-[44px] inline-flex items-center"
        >
          Algo15
        </a>

        <a
          href="/"
          onClick={(e) => handleNavClick(e, '/')}
          className="secondary-cta-404 min-h-[44px] px-5 rounded-full inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-medium whitespace-nowrap"
        >
          <span>Back to Home</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6.5 3.5L2 8L6.5 12.5M2.5 8H14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </a>
      </header>

      {/* 2. Centered 404 Focal Block */}
      <main className="relative z-10 w-full max-w-[580px] mx-auto my-auto py-4 sm:py-6 shrink-0">
        <section
          aria-labelledby="not-found-title"
          className="glass-card-404 rounded-[28px] px-6 py-8 sm:px-12 sm:py-11 text-center relative overflow-hidden"
        >
          {/* Subtle Top Hairline Accent */}
          <div
            aria-hidden="true"
            className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#FDE6B8]/35 to-transparent"
          />

          <div className="relative z-10">
            {/* Monospace Eyebrow */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#001220]/75 border border-[#93C5FD]/25">
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#FFBE55]"
                aria-hidden="true"
              />
              <span
                className="text-xs uppercase tracking-[0.22em] text-[#FDE6B8]"
                style={{ fontFamily: "'IBM Plex Mono', monospace" }}
              >
                HTTP 404
              </span>
            </div>

            {/* Oversized Editorial Display Numeral + Restrained Brackets */}
            <div className="mt-4 sm:mt-5 flex items-center justify-center gap-3 sm:gap-5">
              <svg
                viewBox="0 0 28 44"
                fill="none"
                aria-hidden="true"
                className="w-4 h-7 sm:w-7 sm:h-11 text-[#93C5FD]/75 shrink-0"
              >
                <path
                  d="M18 4L6 22L18 40"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div
                className="font-serif-display numeral-glow-404 text-[86px] sm:text-[120px] leading-[0.88] tracking-[-0.04em] select-none tabular-nums"
                aria-label="Error 404"
              >
                404
              </div>

              <svg
                viewBox="0 0 28 44"
                fill="none"
                aria-hidden="true"
                className="w-4 h-7 sm:w-7 sm:h-11 text-[#93C5FD]/75 shrink-0"
              >
                <path
                  d="M10 4L22 22L10 40"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Short Headline */}
            <h1
              id="not-found-title"
              className="font-serif-display text-[32px] sm:text-[42px] leading-[1.08] tracking-[-0.025em] text-white font-normal mt-4 text-balance"
            >
              This path isn&apos;t on the roadmap.
            </h1>

            {/* Brief 4-Word Line */}
            <p className="text-sm sm:text-[15px] text-[#C8DCEF] leading-relaxed mt-2.5 sm:mt-3">
              Link moved or mistyped.
            </p>

            {/* Primary & Secondary Recovery Actions */}
            <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="/"
                onClick={(e) => handleNavClick(e, '/')}
                className="primary-cta-404 w-full sm:w-auto min-h-[44px] px-7 rounded-full inline-flex items-center justify-center gap-2 text-sm font-medium whitespace-nowrap"
              >
                <span>Return to Home</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 8H13M9 4L13 8L9 12"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>

              <a
                href="/#problem"
                onClick={(e) => handleNavClick(e, '/#problem')}
                className="secondary-cta-404 w-full sm:w-auto min-h-[44px] px-6 rounded-full inline-flex items-center justify-center gap-2 text-sm font-medium whitespace-nowrap"
              >
                <span>Problem Statement</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4.5 11.5L11.5 4.5M6 4.5H11.5V10"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Spacer for Balanced Vertical Centering */}
      <div className="shrink-0 h-2 sm:h-5" aria-hidden="true" />
    </div>
  );
}
