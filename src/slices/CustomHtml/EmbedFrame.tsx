'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FRAME_ALLOW, FRAME_SANDBOX, HEIGHT_KEY, PING_KEY } from './frame-document';

/** Highest a "Fit the content" frame may grow, so a tool that keeps growing can't run away. */
const MAX_HEIGHT = 10000;

type Props = {
  srcDoc: string;
  title: string;
  fit: boolean;
  height: number;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * The sandboxed iframe for the Custom HTML slice. With "Fit the content" it takes the height the
 * frame reports. It only listens to its own frame, and only uses a number from it.
 */
export function EmbedFrame({ srcDoc, title, fit, height, className, style }: Props) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [fitted, setFitted] = useState<number | null>(null);

  useEffect(() => {
    if (!fit) return;
    const onMessage = (e: MessageEvent) => {
      if (!ref.current || e.source !== ref.current.contentWindow) return;
      const h = e.data && typeof e.data === 'object' ? e.data[HEIGHT_KEY] : undefined;
      if (typeof h === 'number' && Number.isFinite(h)) setFitted(Math.min(Math.max(Math.round(h), 20), MAX_HEIGHT));
    };
    window.addEventListener('message', onMessage);
    // The frame may have reported before this page finished starting up: ask again
    ref.current?.contentWindow?.postMessage({ [PING_KEY]: 1 }, '*');
    return () => window.removeEventListener('message', onMessage);
  }, [fit, srcDoc]);

  return (
    <iframe
      ref={ref}
      title={title}
      srcDoc={srcDoc}
      sandbox={FRAME_SANDBOX}
      allow={FRAME_ALLOW}
      allowFullScreen
      loading="lazy"
      referrerPolicy="no-referrer"
      className={className}
      style={fit ? { ...style, height: fitted ?? height } : style}
    />
  );
}
