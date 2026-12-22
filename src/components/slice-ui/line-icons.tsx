import React from 'react';

/** Small outline icons for lists (stroke = currentColor). Pick by name in Prismic. */
const paths: Record<string, React.ReactNode> = {
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  phone: (<><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></>),
  lock: (<><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>),
  guitar: (<><path d="M14.5 9.5 20 4M18 3l3 3" /><path d="M10.6 10.2c1.6-1.6 3.9-1.8 5 .1.7 1.3 0 2.6-1.1 3.4-1 .8-1.4 2.2-1.6 3.4-.4 2.4-3.2 3.7-5.6 2.4a5 5 0 0 1-2.8-2.8c-1.3-2.4 0-5.2 2.4-5.6 1.2-.2 2.6-.6 3.4-1.6" /><circle cx="9.5" cy="14.5" r="1.3" /></>),
  sun: (<><circle cx="12" cy="12" r="3.8" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>),
  mic: (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" /></>),
  undo: (<><path d="M4 5v5h5" /><path d="M4.5 10A8 8 0 1 1 6 16.5" /></>),
  video: (<><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></>),
  check: (<><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.3 2.4 2.4 4.6-5" /></>),
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  star: <path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" />,
  camera: (<><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>),
  question: (<><circle cx="12" cy="12" r="8.5" /><path d="M9.8 9.5a2.3 2.3 0 1 1 3.2 2.1c-.6.3-1 .9-1 1.6v.3M12 16.5v.3" /></>),
  quote: <path d="M5 17c0-4 1-7 4-9M13 17c0-4 1-7 4-9M5 12h4v5H5zM13 12h4v5h-4z" />,
  bulb: (<><path d="M9 17h6M10 20h4" /><path d="M8.5 14.5a6 6 0 1 1 7 0c-.6.5-1 1.2-1 2v.5h-5v-.5c0-.8-.4-1.5-1-2z" /></>),
  upload: <path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15v4.5h14V15" />,
  film: (<><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4" /></>),
  trash: <path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 13h9l1-13" />,
  infinity: <path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z" />,
  calendar: (<><rect x="4" y="5.5" width="16" height="14.5" rx="2" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M9 14.5l2 2 4-4" /></>),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  tick: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  replay: (<><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="12" cy="12" r="3.2" /><path d="M12 10.6v1.6l1 .8" /></>),
  record: (<><rect x="3" y="7" width="13" height="10" rx="2" /><path d="m16 11 5-2.5v7L16 13" /></>),
  gift: (<><rect x="4" y="11" width="16" height="9" rx="1.5" /><path d="M3 7.5h18V11H3zM12 7.5V20M12 7.5C10.5 4.5 7 4 7 6s3 1.5 5 1.5zm0 0c1.5-3 5-3.5 5-1.5s-3 1.5-5 1.5z" /></>),
  copy: (<><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" /><path d="M15.5 8.5V5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5h3" /></>),
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  book: <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zm0 0v13" />,
  download: <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 15v4.5h14V15" />,
  play: <path d="M8.5 5.5v13l10-6.5z" />,
};
export const iconNames = Object.keys(paths);

export const LineIcon = ({ name, className = 'w-5 h-5', strokeWidth = 1.6 }: { name?: string | null; className?: string; strokeWidth?: number }) => {
  const key = String(name || '').toLowerCase().split(' ')[0];
  if (!paths[key]) return null;
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[key]}
    </svg>
  );
};
