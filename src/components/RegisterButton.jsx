import React from 'react';
import { getRegistrationTarget } from '../config/siteConfig';

export default function RegisterButton({
  children,
  fallbackLabel = 'Get registration alerts',
  className = '',
  sheen = false,
  arrow = false,
  onClick,
  ...rest
}) {
  const { live, href } = getRegistrationTarget();
  const label = live ? children || 'Register' : fallbackLabel;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={className}
      {...rest}
    >
      {sheen ? <span className="prize-sheen-bar" aria-hidden="true" /> : null}
      <span className={sheen ? 'relative z-10' : ''}>{label}</span>
      {arrow ? (
        <span
          className={
            (sheen ? 'relative z-10 ' : '') + 'rw-arrow-nudge text-[#FFE8A3] inline-block'
          }
          aria-hidden="true"
        >
          {'\u2197'}
        </span>
      ) : null}
    </a>
  );
}
