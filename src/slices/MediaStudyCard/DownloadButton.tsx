'use client';

import React, { useState } from 'react';

const fileName = (url: string) => {
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').pop() || '') || 'backing-track.mp3';
  } catch {
    return 'backing-track.mp3';
  }
};

/**
 * Saves the backing track. Browsers ignore `download` for files on another domain and
 * open them instead, so the file is fetched first. If that isn't allowed, it opens in a new tab.
 */
export const DownloadButton = ({ urls, label, name, style }: { urls: string[]; label: string; name?: string | null; style: React.CSSProperties }) => {
  const [busy, setBusy] = useState(false);

  const download = async (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      for (const url of urls) {
        const blob = await fetch(url)
          .then((r) => (r.ok ? r.blob() : null))
          .catch(() => null);
        if (!blob) continue;
        const href = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = href;
        link.download = name || fileName(url);
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(href), 30000);
        return;
      }
      window.open(urls[urls.length - 1], '_blank', 'noopener');
    } finally {
      setBusy(false);
    }
  };

  return (
    <a href={urls[0]} onClick={download} className="lgc-download slice-custom-btn" style={style} aria-busy={busy} target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
      </svg>
      {busy ? 'Downloading…' : label}
    </a>
  );
};

export default DownloadButton;
