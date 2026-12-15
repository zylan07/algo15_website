import React from 'react';
import { SPONSORS_DATA } from '../config/siteConfig';

function renderPartnerLogo(logoUrl, partnerName) {
  if (logoUrl) {
    return (
      <div className="relative z-10 inline-flex items-center justify-center bg-[#F8FAFC] rounded-2xl px-8 py-4 sm:px-10 sm:py-5 border border-white/60 shadow-[0_12px_36px_rgba(0,10,22,0.45)]">
        <div className="w-[156px] sm:w-[190px] h-[70px] sm:h-[84px] overflow-hidden flex items-center justify-center">
          <img
            src={logoUrl}
            alt={partnerName || 'Partner logo'}
            width={280}
            height={306}
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain mix-blend-multiply select-none pointer-events-none"
          />
        </div>
      </div>
    );
  }

  return (
    <span
      className="relative z-10 text-3xl text-white font-normal tracking-tight"
      style={{ fontFamily: "'Instrument Serif', serif" }}
    >
      {partnerName || ''}
    </span>
  );
}

export default function SponsorsSection() {
  const activeTiers = SPONSORS_DATA.filter(
    (tier) => tier && Array.isArray(tier.partners) && tier.partners.length > 0
  );

  if (activeTiers.length === 0) return null;

  return (
    <section
      id="sponsors"
      className="relative z-20 pt-[76px] pb-3 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="lg:h-[calc(100svh-88px)] min-h-0 rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 px-5 py-4 sm:px-10 sm:py-5 flex flex-col justify-between overflow-hidden relative">
          {/* 12-Column Editorial Header */}
          <div className="shrink-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-end">
              <div className="lg:col-span-7">
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                  {'07 \u2022 PARTNERS & ECOSYSTEM'}
                </div>
                <h2
                  className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
                  style={{
                    fontFamily: "'Instrument Serif', serif",
                    fontSize: 'clamp(24px, 2.8vw, 38px)',
                  }}
                >
                  Backed by{' '}
                  <em className="not-italic text-[#C8DCEF]">platform partners.</em>
                </h2>
              </div>
              <div className="lg:col-span-5 lg:pb-0.5">
                <p className="text-[#B6C9DC] text-xs sm:text-sm leading-snug">
                  Algo15 is hosted on Unstop for seamless squad registration,
                  Round 1 online submissions, and official competition updates.
                </p>
              </div>
            </div>
            {/* Full-Width Architectural Hairline */}
            <div className="w-full h-px bg-white/15 mt-3" />
          </div>

          {/* Dynamic Sponsor Tiers */}
          <div className="my-auto py-4">
            {activeTiers.map((tier, tierIdx) => {
              const isSingle = tier.partners.length === 1;
              const gridClass = isSingle
                ? 'max-w-[520px] w-full mx-auto'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6';

              return (
                <div
                  key={`${tier.tierLabel}-${tierIdx}`}
                  className={tierIdx === 0 ? '' : 'mt-6'}
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#FFBE55] text-center mb-3.5">
                    {tier.tierLabel}
                  </div>
                  <div className={gridClass}>
                    {tier.partners.map((partner) => (
                      <a
                        key={partner.id}
                        href={partner.url}
                        aria-label={`${tier.tierLabel} ${partner.name}`}
                        className="prize-monolith rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center group hover:scale-[1.015] transition-transform duration-300 cursor-pointer block relative overflow-hidden"
                      >
                        <span className="prize-sheen-bar" aria-hidden="true" />
                        {renderPartnerLogo(partner.logo, partner.name)}
                        <div className="mt-5 pt-4 border-t border-white/12 w-full flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
                          <span className="text-xs sm:text-sm text-[#DCE8F4]">
                            {partner.role}
                          </span>
                          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FDE6B8] group-hover:text-white inline-flex items-center gap-1.5 shrink-0">
                            Visit Event Page
                            <span
                              className="rw-arrow-nudge inline-block"
                              aria-hidden="true"
                            >
                              {'\u2197'}
                            </span>
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 h-1" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
