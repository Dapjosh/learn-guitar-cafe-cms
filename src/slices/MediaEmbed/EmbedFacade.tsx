'use client';

import React, { useState } from 'react';
import { PrismicNextImage } from '@prismicio/next';

/**
 * Shows the Prismic poster image with a play button. The video player (Bunny, YouTube, Vimeo)
 * only loads when it's clicked, then starts playing. This keeps the poster independent of the
 * thumbnail set in Bunny (the same video can show a different cover elsewhere), and the page lighter.
 */
export const EmbedFacade = ({
  poster,
  src,
  title,
  playBg,
  playIcon,
}: {
  poster: any;
  /** Player address with autoplay switched on */
  src: string;
  title: string;
  playBg: string;
  playIcon: string;
}) => {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        src={src}
        title={title}
        className="absolute inset-0 w-full h-full"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }

  return (
    <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 w-full h-full" aria-label={`Play video: ${title}`}>
      <PrismicNextImage field={poster} fill sizes="(max-width: 768px) 100vw, 1100px" className="object-cover" fallbackAlt="" />
      <span className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/20" aria-hidden="true" />
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-full border border-white/50 backdrop-blur-sm transition-transform group-hover:scale-110"
        style={{ backgroundColor: playBg, color: playIcon }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 ml-[3px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M7 4.5v15l12.5-7.5z" />
        </svg>
      </span>
    </button>
  );
};

export default EmbedFacade;
