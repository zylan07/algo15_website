import React from 'react';
import { RULES_DATA, SITE_CONFIG } from '../config/siteConfig';

export default function RulesSection() {
  return (
    <section
      id="rules"
      className="section-contain relative z-20 scroll-mt-24 pt-4 sm:pt-6 pb-6 sm:pb-8 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="h-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 p-6 sm:p-8 lg:p-10 overflow-hidden relative">
          <div className="text-center max-w-xl mx-auto">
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
              <em className="not-italic text-[#C8DCEF]">at a glance.</em>
            </h2>
          </div>

          <div className="mt-6 sm:mt-7 max-w-3xl mx-auto rounded-2xl bg-gradient-to-br from-[#072138]/90 via-[#041526]/95 to-[#020C17] border border-[#93C5FD]/25 p-5 sm:p-7 shadow-[0_12px_28px_rgba(0,0,0,0.44)]">
            <ul className="divide-y divide-white/10">
              {RULES_DATA.map((rule) => (
                <li
                  key={rule.num}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.12em] text-[#FFBE55] font-medium shrink-0 sm:w-[150px]">
                    {rule.label}
                  </span>
                  <span className="text-sm text-[#DCE8F4] leading-relaxed">
                    {rule.email ? (
                      <>
                        {'Contact '}
                        <a
                          href={SITE_CONFIG.mailtoUrl}
                          className="text-[#FDE6B8] hover:text-white underline underline-offset-4"
                        >
                          {rule.email}
                        </a>
                        {' for clarifications or judging queries.'}
                      </>
                    ) : (
                      rule.text
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
