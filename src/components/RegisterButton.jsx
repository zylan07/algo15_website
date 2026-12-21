import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getRegistrationTarget } from '../config/siteConfig';

const NOTICE_EVENT = 'algo15:registration-soon';
export const REGISTRATION_SOON_MESSAGE =
  'Unstop registration link will be live shortly.';

let portalMountCount = 0;

export function triggerRegistrationNotice() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTICE_EVENT));
  }
}

function RegistrationNoticePortal() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timerId = null;

    function onNotice() {
      setVisible(true);
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(() => {
        setVisible(false);
        timerId = null;
      }, 3600);
    }

    function onKeyDown(ev) {
      if (ev.key === 'Escape') {
        setVisible(false);
        if (timerId) {
          clearTimeout(timerId);
          timerId = null;
        }
      }
    }

    window.addEventListener(NOTICE_EVENT, onNotice);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      if (timerId) clearTimeout(timerId);
      window.removeEventListener(NOTICE_EVENT, onNotice);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (!visible || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      data-registration-notice="true"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[90] w-[calc(100%-2rem)] max-w-md rounded-2xl bg-[#04182B]/95 backdrop-blur-md border border-[#FFBE55]/55 px-4 py-3 shadow-[0_18px_48px_rgba(0,6,14,0.85)] flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-mono text-xs uppercase tracking-[0.12em] px-2 py-0.5 rounded-full bg-[#FFBE55]/18 border border-[#FFD68C]/45 text-[#FFE8A3] shrink-0">
          Opening Soon
        </span>
        <span className="text-sm text-[#EDF3F9] leading-snug">
          {REGISTRATION_SOON_MESSAGE}
        </span>
      </div>
      <button
        type="button"
        aria-label="Dismiss registration notice"
        onClick={() => setVisible(false)}
        className="w-8 h-8 rounded-full bg-[#061D33] border border-[#93C5FD]/30 text-[#C8DCEF] hover:text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
      >
        {'\u00d7'}
      </button>
    </div>,
    document.body
  );
}

export default function RegisterButton({
  children,
  className = '',
  sheen = false,
  arrow = false,
  onClick,
  ...rest
}) {
  const { live, href } = getRegistrationTarget();
  const label = children || 'Register on Unstop';
  const [isPortalOwner, setIsPortalOwner] = useState(false);

  useEffect(() => {
    if (portalMountCount === 0) {
      portalMountCount += 1;
      setIsPortalOwner(true);
      return () => {
        portalMountCount = Math.max(0, portalMountCount - 1);
      };
    }
    return undefined;
  }, []);

  function handlePendingClick(ev) {
    if (onClick) onClick(ev);
    if (ev.defaultPrevented) return;
    triggerRegistrationNotice();
  }

  const inner = (
    <>
      {sheen ? <span className="prize-sheen-bar" aria-hidden="true" /> : null}
      <span className={sheen ? 'relative z-10' : ''}>{label}</span>
      {arrow ? (
        <span
          className={
            (sheen ? 'relative z-10 ' : '') +
            'rw-arrow-nudge text-[#FFE8A3] inline-block'
          }
          aria-hidden="true"
        >
          {'\u2197'}
        </span>
      ) : null}
    </>
  );

  return (
    <>
      {live ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClick}
          className={className}
          {...rest}
        >
          {inner}
        </a>
      ) : (
        <button
          type="button"
          data-registration-pending="true"
          title={REGISTRATION_SOON_MESSAGE}
          onClick={handlePendingClick}
          className={className}
          {...rest}
        >
          {inner}
        </button>
      )}
      {isPortalOwner ? <RegistrationNoticePortal /> : null}
    </>
  );
}
