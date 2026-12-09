'use client';

import React, { useEffect, useState } from 'react';

/**
 * Adds a close button to the announcement bar. Once closed it stays closed in that browser
 * until the announcement's text changes.
 */
export const DismissibleBar = ({ id, color, children }: { id: string; color: string; children: React.ReactNode }) => {
  const key = `lgc-announcement:${id}`.slice(0, 200);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(key) === 'closed') setHidden(true);
    } catch {
      /* storage unavailable: just show the bar */
    }
  }, [key]);

  if (hidden) return null;
  return (
    <div className="relative">
      {children}
      <button
        type="button"
        onClick={() => {
          setHidden(true);
          try {
            window.localStorage.setItem(key, 'closed');
          } catch {
            /* ignore */
          }
        }}
        aria-label="Close announcement"
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center opacity-80 hover:opacity-100 hover:bg-white/10"
        style={{ color }}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
};

export default DismissibleBar;
