import React from 'react';
import { PROBLEM_STATEMENT_CONFIG } from '../config/siteConfig';

function LockIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function UnlockChallengeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg
      width="16"
      height="16"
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

function DownloadArrow() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export default function ProblemStatementSection() {
  const {
    isRevealed,
    revealDateLabel,
    title,
    summary,
    highlights,
    problemPdfUrl,
    reportGuidelinesPdfUrl,
  } = PROBLEM_STATEMENT_CONFIG;

  const hasProblemPdf = Boolean(
    isRevealed && problemPdfUrl && problemPdfUrl.trim()
  );
  const hasReportPdf = Boolean(
    reportGuidelinesPdfUrl && reportGuidelinesPdfUrl.trim()
  );
  const showRevealedContent = Boolean(isRevealed && title && title.trim());

  return (
    <section
      id="problem"
      className="section-contain relative z-20 scroll-mt-24 pt-4 sm:pt-6 pb-6 sm:pb-8 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="h-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 lg:p-9 overflow-hidden relative">
          {/* Subtle ambient radial depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[260px] rounded-full opacity-35"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 190, 85, 0.14) 0%, rgba(147, 197, 253, 0.06) 45%, transparent 72%)',
            }}
          />

          {/* Centered Editorial Header */}
          <div className="relative z-10 text-center max-w-2xl mx-auto">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#FDE6B8] font-medium">
              {'03 \u2022 ROUND 1 CHALLENGE'}
            </div>

            <div className="mt-3 flex justify-center">
              <span
                className={
                  'inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.06em] sm:tracking-[0.14em] px-3 sm:px-3.5 py-1.5 rounded-full border whitespace-nowrap max-w-full ' +
                  (showRevealedContent
                    ? 'bg-emerald-400/15 border-emerald-300/45 text-emerald-200'
                    : 'bg-[#FFBE55]/15 border-[#FFD68C]/40 text-[#FFE8A3]')
                }
              >
                <span
                  aria-hidden="true"
                  className={
                    'w-2 h-2 rounded-full ' +
                    (showRevealedContent ? 'bg-emerald-300' : 'bg-[#FFBE55]')
                  }
                />
                {showRevealedContent
                  ? 'LIVE CHALLENGE \u2022 ROUND 01 ACTIVE'
                  : `LOCKED \u2022 REVEALS ${revealDateLabel.toUpperCase()}`}
              </span>
            </div>

            <h2
              className="leading-[1.04] tracking-[-0.03em] text-white font-normal mt-3"
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: 'clamp(28px, 3.2vw, 44px)',
              }}
            >
              Problem{' '}
              <em className="not-italic text-[#C8DCEF]">Statement</em>
            </h2>
          </div>

          <div
            className="w-full max-w-3xl mx-auto h-px bg-white/12 my-5 relative z-10"
            aria-hidden="true"
          />

          {/* Challenge Body */}
          <div className="relative z-10 max-w-3xl mx-auto">
            {showRevealedContent ? (
              <div className="rounded-2xl bg-gradient-to-br from-[#072138]/95 via-[#041526] to-[#020C17] border border-[#FFBE55]/45 p-6 sm:p-8 shadow-[0_18px_48px_rgba(0,0,0,0.48)]">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#FFBE55]/15 border border-[#FFD68C]/45 text-[#FFBE55] inline-flex items-center justify-center shrink-0">
                    <UnlockChallengeIcon />
                  </span>
                  <h3
                    className="text-2xl sm:text-3xl text-white font-normal leading-tight"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    {title}
                  </h3>
                </div>
                {summary ? (
                  <p className="text-sm sm:text-base text-[#DCE8F4] leading-relaxed mt-4">
                    {summary}
                  </p>
                ) : null}
                {Array.isArray(highlights) && highlights.length > 0 ? (
                  <ul className="mt-4 pt-4 border-t border-white/12 space-y-2.5 text-sm text-[#E4EEF7]">
                    {highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-[#FFBE55] mt-2 shrink-0"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <div className="rounded-2xl bg-gradient-to-br from-[#072138]/90 via-[#041526]/95 to-[#020C17] border border-[#FFD68C]/35 p-6 sm:p-8 text-center flex flex-col items-center shadow-[0_18px_48px_rgba(0,0,0,0.48)]">
                <span className="w-11 h-11 rounded-full bg-[#061D33] border border-[#FFD68C]/45 text-[#FFBE55] inline-flex items-center justify-center">
                  <LockIcon />
                </span>
                <h3
                  className="text-2xl sm:text-3xl text-white font-normal leading-tight mt-4"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  Will be revealed on Hackathon Day.
                </h3>
                <p className="text-sm text-[#C8DCEF] leading-relaxed mt-2 max-w-xl">
                  All Round 1 teams build for one shared software challenge for fair, apples-to-apples evaluation.
                </p>
              </div>
            )}

            {/* Structured Resource Slots: Problem Statement PDF + Report Guidelines PDF */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
              {/* Slot 1: Problem Statement (PDF) */}
              <article className="rounded-2xl bg-[#041526]/90 border border-[#93C5FD]/25 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-[#FFBE55]">
                      <DocumentIcon />
                      <span>DOCUMENT 01</span>
                    </span>
                    <span
                      className={
                        'font-mono text-xs uppercase tracking-[0.1em] px-2.5 py-0.5 rounded-full border ' +
                        (hasProblemPdf
                          ? 'bg-emerald-400/15 border-emerald-300/45 text-emerald-200'
                          : 'bg-[#061D33] border-[#93C5FD]/25 text-[#9FB8CE]')
                      }
                    >
                      {hasProblemPdf ? 'READY' : 'FEB 13'}
                    </span>
                  </div>
                  <h3
                    className="text-xl sm:text-2xl text-white font-normal mt-2.5"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    Problem Statement (PDF)
                  </h3>
                  <p className="text-sm text-[#C8DCEF] leading-relaxed mt-1.5">
                    Official challenge brief, scope, and constraints shared when Round 1 opens.
                  </p>
                </div>

                {hasProblemPdf ? (
                  <a
                    href={problemPdfUrl}
                    download
                    className="w-full min-h-[44px] rounded-full bg-[#FFBE55] text-[#041526] font-mono text-xs font-medium uppercase tracking-[0.14em] px-4 py-2.5 inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                  >
                    <DownloadArrow />
                    <span>Download Problem PDF</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="w-full min-h-[44px] rounded-full bg-[#061D33]/85 border border-[#93C5FD]/22 text-[#9FB8CE] font-mono text-xs uppercase tracking-[0.08em] sm:tracking-[0.12em] px-5 py-2.5 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-not-allowed opacity-85"
                  >
                    <LockIcon />
                    <span>Reveals on Hackathon Day</span>
                  </button>
                )}
              </article>

              {/* Slot 2: Report Guidelines (PDF) */}
              <article className="rounded-2xl bg-[#041526]/90 border border-[#93C5FD]/25 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-[#93C5FD]">
                      <DocumentIcon />
                      <span>DOCUMENT 02</span>
                    </span>
                    <span
                      className={
                        'font-mono text-xs uppercase tracking-[0.1em] px-2.5 py-0.5 rounded-full border ' +
                        (hasReportPdf
                          ? 'bg-emerald-400/15 border-emerald-300/45 text-emerald-200'
                          : 'bg-[#061D33] border-[#93C5FD]/25 text-[#9FB8CE]')
                      }
                    >
                      {hasReportPdf ? 'READY' : 'GUIDELINES'}
                    </span>
                  </div>
                  <h3
                    className="text-xl sm:text-2xl text-white font-normal mt-2.5"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    Report Guidelines (PDF)
                  </h3>
                  <p className="text-sm text-[#C8DCEF] leading-relaxed mt-1.5">
                    Required report format, AI chat transcript rules, and mandatory screenshot checklist.
                  </p>
                </div>

                {hasReportPdf ? (
                  <a
                    href={reportGuidelinesPdfUrl}
                    download
                    className="w-full min-h-[44px] rounded-full bg-[#FFBE55] text-[#041526] font-mono text-xs font-medium uppercase tracking-[0.14em] px-4 py-2.5 inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                  >
                    <DownloadArrow />
                    <span>Download Guidelines PDF</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="w-full min-h-[44px] rounded-full bg-[#061D33]/85 border border-[#93C5FD]/22 text-[#9FB8CE] font-mono text-xs uppercase tracking-[0.08em] sm:tracking-[0.12em] px-5 py-2.5 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-not-allowed opacity-85"
                  >
                    <LockIcon />
                    <span>Reveals on Hackathon Day</span>
                  </button>
                )}
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
