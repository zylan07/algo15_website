import React from 'react';
import { SPONSORS_DATA, getRegistrationTarget } from '../config/siteConfig';
import { triggerRegistrationNotice } from './RegisterButton';

function renderPartnerLogo(logoUrl, partnerName, partnerId) {
  if (logoUrl) {
    const hasSquarePadding = partnerId === 'unstop';
    return (
      <div className="relative z-10 inline-flex items-center justify-center bg-[#F8FAFC] rounded-xl px-5 py-2.5 sm:px-6 sm:py-3 border border-white/60 shadow-[0_8px_24px_rgba(0,10,22,0.4)]">
        {hasSquarePadding ? (
          <div className="w-[68px] sm:w-[78px] h-7 sm:h-8 max-w-[130px] overflow-hidden flex items-center justify-center">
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
        ) : (
          <img
            src={logoUrl}
            alt={partnerName || 'Partner logo'}
            loading="lazy"
            decoding="async"
            className="h-7 sm:h-8 w-auto max-w-[130px] object-contain mix-blend-multiply select-none pointer-events-none"
          />
        )}
      </div>
    );
  }

  return (
    <span
      className="relative z-10 text-2xl text-white font-normal tracking-tight"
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

  const regTarget = getRegistrationTarget();

  return (
    <section
      id="sponsors"
      className="section-contain relative z-20 scroll-mt-24 pt-4 sm:pt-6 pb-6 sm:pb-8 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="h-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 py-10 sm:py-12 lg:py-14 px-6 sm:px-10 flex flex-col items-center justify-center overflow-hidden relative">
          {/* Minimal Centered Header */}
          <div className="shrink-0 text-center max-w-xl mx-auto">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#FDE6B8] font-medium">
              {'07 \u2022 PARTNERS & ECOSYSTEM'}
            </div>
            <h2
              className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontSize: 'clamp(26px, 3vw, 40px)',
              }}
            >
              Backed by{' '}
              <em className="not-italic text-[#C8DCEF]">platform partners.</em>
            </h2>
          </div>

          <div
            className="w-full max-w-4xl h-px bg-white/12 my-6"
            aria-hidden="true"
          />

          {/* Multi-Sponsor Responsive Grid Container */}
          <div className="w-full flex flex-col items-center">
            {activeTiers.map((tier, tierIdx) => (
              <div
                key={`${tier.tierLabel}-${tierIdx}`}
                className={(tierIdx === 0 ? '' : 'mt-8 ') + 'w-full flex flex-col items-center'}
              >
                <div className="font-mono text-xs uppercase tracking-[0.22em] text-[#FFBE55] text-center">
                  {tier.tierLabel}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-5 w-full mt-4">
                  {tier.partners.map((partner) => {
                    const targetUrl = partner.url || regTarget.href;
                    const cardInner = (
                      <>
                        <span className="prize-sheen-bar" aria-hidden="true" />
                        {renderPartnerLogo(partner.logo, partner.name, partner.id)}
                        <div
                          className="w-full h-px bg-white/12 my-4 relative z-10"
                          aria-hidden="true"
                        />
                        <div className="relative z-10 w-full flex flex-col items-center gap-1">
                          <span className="text-sm text-[#C8DCEF]">
                            Official Registration &amp; Hosting Partner
                          </span>
                          <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#FDE6B8] group-hover:text-white inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[32px]">
                            {targetUrl ? 'Visit event page' : 'Opening Soon'}
                            <span
                              className="rw-arrow-nudge inline-block"
                              aria-hidden="true"
                            >
                              {'\u2197'}
                            </span>
                          </span>
                        </div>
                      </>
                    );

                    return targetUrl ? (
                      <a
                        key={partner.id}
                        href={targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${tier.tierLabel} ${partner.name}`}
                        className="prize-monolith w-full max-w-[270px] sm:max-w-[290px] p-5 sm:p-6 rounded-2xl flex flex-col items-center text-center group hover:scale-[1.015] transition-transform duration-300 cursor-pointer relative overflow-hidden"
                      >
                        {cardInner}
                      </a>
                    ) : (
                      <button
                        key={partner.id}
                        type="button"
                        onClick={triggerRegistrationNotice}
                        aria-label={`${tier.tierLabel} ${partner.name} - Opening Soon`}
                        className="prize-monolith w-full max-w-[270px] sm:max-w-[290px] p-5 sm:p-6 rounded-2xl flex flex-col items-center text-center group hover:scale-[1.015] transition-transform duration-300 cursor-pointer relative overflow-hidden"
                      >
                        {cardInner}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
