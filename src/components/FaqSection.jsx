import React, { useState } from 'react';
import { FAQ_FILTER_TABS, FAQ_ITEMS } from '../config/siteConfig';
import { prefersReducedMotion } from '../utils/motion';

export default function FaqSection() {
  const reducedMotion = prefersReducedMotion();
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [openIds, setOpenIds] = useState([]);

  const visibleItems =
    activeFilter === 'ALL'
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.filterGroup === activeFilter);

  const allVisibleOpen =
    visibleItems.length > 0 &&
    visibleItems.every((item) => openIds.indexOf(item.num) !== -1);

  function toggleItem(num) {
    setOpenIds((prev) => {
      if (prev.indexOf(num) !== -1) {
        return prev.filter((id) => id !== num);
      }
      return prev.concat([num]);
    });
  }

  function handleToggleAll() {
    if (allVisibleOpen) {
      const visibleNums = visibleItems.map((it) => it.num);
      setOpenIds((prev) =>
        prev.filter((id) => visibleNums.indexOf(id) === -1)
      );
    } else {
      setOpenIds((prev) => {
        const next = prev.slice();
        for (let i = 0; i < visibleItems.length; i++) {
          if (next.indexOf(visibleItems[i].num) === -1) {
            next.push(visibleItems[i].num);
          }
        }
        return next;
      });
    }
  }

  return (
    <section
      id="faq"
      className="section-contain relative z-20 pt-[76px] pb-6 sm:pb-8 lg:pb-10 bg-[#001220]"
    >
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5">
        <div className="h-auto rounded-[24px] sm:rounded-[30px] bg-[#001220] border border-[#93C5FD]/22 py-8 sm:py-10 lg:py-12 px-5 sm:px-8 flex flex-col overflow-hidden relative">
          {/* Centered Editorial Header + Filter Strip */}
          <div className="shrink-0">
            <div className="text-center max-w-xl mx-auto">
              <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6B8] font-medium">
                {'09 \u2022 FREQUENTLY ASKED QUESTIONS'}
              </div>
              <h2
                className="leading-[1.02] tracking-[-0.03em] text-white font-normal mt-1.5"
                style={{
                  fontFamily: "'Instrument Serif', serif",
                  fontSize: 'clamp(26px, 3vw, 38px)',
                }}
              >
                Answers before{' '}
                <em className="not-italic text-[#C8DCEF]">you build.</em>
              </h2>
              <p className="hidden sm:block text-[#B6C9DC] text-xs sm:text-sm leading-relaxed mt-1.5">
                Quick answers on teams, deliverables, and campus facilities.
              </p>
            </div>

            <div className="w-full max-w-[760px] mx-auto h-px bg-white/12 my-5 sm:my-6" />

            <div className="w-full max-w-[760px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                className="flex flex-wrap justify-center sm:justify-start items-center gap-2"
                role="tablist"
                aria-label="FAQ categories"
              >
                {FAQ_FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(tab)}
                      className={
                        'font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.13em] px-3.5 min-h-[44px] lg:min-h-0 lg:py-1.5 rounded-full transition-colors cursor-pointer shrink-0 whitespace-nowrap ' +
                        (isActive
                          ? 'bg-[#FFBE55] text-[#041526] font-medium'
                          : 'bg-[#041526]/90 border border-[#93C5FD]/25 text-[#C8DCEF] hover:border-[#FFBE55]/60 hover:text-white')
                      }
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleToggleAll}
                className="font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.13em] px-3.5 min-h-[44px] lg:min-h-0 lg:py-1.5 rounded-full bg-[#041526]/90 border border-[#FFD68C]/35 text-[#FDE6B8] hover:border-[#FFBE55] hover:text-white transition-colors cursor-pointer self-center sm:self-auto shrink-0"
              >
                {allVisibleOpen ? 'Collapse All' : 'Expand All'}
              </button>
            </div>
          </div>

          {/* Centered Single-Column Vertical Accordion List */}
          <div className="w-full max-w-[760px] mx-auto flex flex-col mt-4">
            {visibleItems.map((item) => {
              const isOpen = openIds.indexOf(item.num) !== -1;
              const panelId = `faq-panel-${item.num}`;
              const buttonId = `faq-btn-${item.num}`;
              return (
                <div
                  key={item.num}
                  className="border-b border-white/12 transition-colors"
                >
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.num)}
                    className="w-full min-h-[48px] py-3.5 sm:py-4 flex items-center justify-between gap-3 text-left cursor-pointer group focus:outline-none"
                  >
                    <div className="flex items-baseline sm:items-center gap-2 sm:gap-2.5">
                      <span className="font-mono text-[10.5px] text-[#FFBE55] shrink-0">
                        {item.num}
                      </span>
                      <span className="hidden sm:inline-block font-mono text-[9px] uppercase tracking-[0.12em] px-2 py-0.5 rounded-full bg-[#061C30] border border-[#93C5FD]/25 text-[#93C5FD] shrink-0">
                        {item.category}
                      </span>
                      <span
                        className={
                          'text-[15.5px] sm:text-[17px] lg:text-[clamp(14.5px,1.95svh,18px)] leading-snug font-normal transition-colors ' +
                          (isOpen
                            ? 'text-[#FFE8A3]'
                            : 'text-white group-hover:text-[#FDE6B8]')
                        }
                        style={{ fontFamily: "'Instrument Serif', serif" }}
                      >
                        {item.question}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className={
                        'w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center shrink-0 transition-all duration-300 ' +
                        (isOpen
                          ? 'bg-[#FFBE55] border-[#FFBE55] text-[#041526]'
                          : 'bg-[#041526] border-[#FFD68C]/35 text-[#FDE6B8] group-hover:border-[#FFBE55]')
                      }
                    >
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 14 14"
                        fill="none"
                        style={{
                          transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                          transition: reducedMotion
                            ? 'none'
                            : 'transform 0.35s var(--rw-spring)',
                        }}
                      >
                        <path
                          d="M7 1V13M1 7H13"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </button>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    style={{
                      display: 'grid',
                      gridTemplateRows: isOpen ? '1fr' : '0fr',
                      transition: reducedMotion
                        ? 'none'
                        : 'grid-template-rows 0.38s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <div className="overflow-hidden">
                      <div className="pl-6 sm:pl-9 pr-2 pb-4 text-xs sm:text-[13px] text-[#DCE8F4] leading-relaxed">
                        {item.answer}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Grounded Quick Facts & Support Bar */}
          <div className="w-full max-w-[760px] mx-auto border-t border-[#93C5FD]/15 pt-5 mt-6 flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.14em] px-3 py-1.5 rounded-full bg-[#041526]/90 border border-[#93C5FD]/25 text-[#DCE8F4]">
                {'TEAMS: 2\u20134 MEMBERS'}
              </span>
              <span className="font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.14em] px-3 py-1.5 rounded-full bg-[#041526]/90 border border-[#FFD68C]/35 text-[#FDE6B8]">
                {'ROUND 1: \u20b9150 / MEMBER'}
              </span>
              <span className="font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.14em] px-3 py-1.5 rounded-full bg-[#041526]/90 border border-[#93C5FD]/25 text-[#93C5FD]">
                ROUND 2 FINALE: FREE FOR FINALISTS
              </span>
            </div>
            <a
              href="#contact"
              onClick={(ev) => {
                ev.preventDefault();
                const target = document.getElementById('contact');
                if (target) {
                  const top = Math.max(
                    0,
                    target.getBoundingClientRect().top +
                      (window.scrollY || window.pageYOffset || 0)
                  );
                  window.scrollTo({
                    top,
                    behavior: reducedMotion ? 'auto' : 'smooth',
                  });
                }
              }}
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFBE55] hover:text-white transition-colors min-h-[44px] lg:min-h-0 shrink-0"
            >
              <span>Still have a question? Reach Coordinators</span>
              <span aria-hidden="true">{'\u2193'}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
