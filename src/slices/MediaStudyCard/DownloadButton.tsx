'use client';

import React, { useState } from 'react';

const fileName = (url: string) => {
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').pop() || '') || 'download';
  } catch {
    return 'download';
  }
};

/**
 * Saves a file (backing track, PDF). Browsers ignore `download` for files on another domain and
 * open them instead, so the file is fetched first. If that isn't allowed, it opens in a new tab.
 */
const icons = {
  audio: <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />,
  pdf: (
    <>
      <path d="M14 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z" />
      <path d="M14 3.5V8h4.5M12 11v6m0 0l-2.5-2.5M12 17l2.5-2.5" />
    </>
  ),
};

export const DownloadButton = ({
  urls,
  label,
  name,
  icon = 'audio',
  style,
}: {
  urls: string[];
  label: string;
  name?: string | null;
  icon?: keyof typeof icons;
  style: React.CSSProperties;
}) => {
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
        {icons[icon]}
      </svg>
      <span>{busy ? 'Downloading…' : label}</span>
    </a>
  );
};

export default DownloadButton;
