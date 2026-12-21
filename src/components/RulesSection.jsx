import React from 'react';
import { RULES_DATA, SITE_CONFIG } from '../config/siteConfig';

export default function RulesSection() {
  return (
    <section
      id="rules"
      className="section-contain relative z-20 pt-[76px] pb-6 sm:pb-8 lg:pb-10 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="h-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 lg:p-10 overflow-hidden relative">
          <div className="text-center max-w-2xl mx-auto">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#FDE6B8] font-medium">
              {'09 \u2022 RULES & GUIDELINES'}
            </div>
            <h2
              className="leading-[1.04] tracking-[-0.03em] text-white font-normal mt-2"
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: 'clamp(28px, 3vw, 40px)',
              }}
            >
              Clear rules{' '}
              <em className="not-italic text-[#C8DCEF]">for every team.</em>
            </h2>
            <p className="text-sm text-[#B6C9DC] leading-relaxed mt-2">
              Eligibility, originality, fees, IP ownership, and event conduct before you submit.
            </p>
          </div>

          <div
            className="w-full h-px bg-white/12 my-6 sm:my-7"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
            {RULES_DATA.map((block) => (
              <article
                key={block.num}
                className="rounded-2xl bg-gradient-to-br from-[#072138]/90 via-[#041526]/95 to-[#020C17] border border-[#93C5FD]/25 p-5 sm:p-6 flex flex-col justify-between shadow-[0_12px_28px_rgba(0,0,0,0.44)]"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-medium text-[#FFBE55] px-2.5 py-1 rounded-full bg-[#FFBE55]/15 border border-[#FFD68C]/40">
                      {block.num}
                    </span>
                    <h3
                      className="text-2xl text-white font-normal leading-tight"
                      style={{ fontFamily: "'Instrument Serif', serif" }}
                    >
                      {block.title}
                    </h3>
                  </div>

                  <ul className="mt-4 space-y-2.5 text-sm text-[#DCE8F4] leading-relaxed">
                    {block.items.map((rule) => (
                      <li key={rule} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-[#93C5FD] mt-2 shrink-0"
                        />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-[#93C5FD]/15 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
            <span className="text-sm text-[#B6C9DC]">
              Questions, rule clarifications, or appeals:
            </span>
            <a
              href={SITE_CONFIG.mailtoUrl}
              className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-full bg-[#041526] border border-[#FFD68C]/35 font-mono text-xs uppercase tracking-[0.14em] text-[#FDE6B8] hover:text-white hover:border-[#FFBE55] transition-colors"
            >
              {SITE_CONFIG.contactEmail}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
