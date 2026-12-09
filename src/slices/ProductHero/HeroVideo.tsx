'use client';

import React, { useState } from 'react';
import { cn } from '@lgc_cms/util';
import { autoThumbnail, embedUrl, parseVideoSource } from '@components/media/media-utils';

/**
 * Poster + label + play button. The real player (Bunny, YouTube, Vimeo or a video file)
 * only loads when the visitor presses play, so the hero stays fast.
 * With no video, the poster is shown as a plain header image.
 */
export const HeroVideo = ({
  url,
  poster,
  posterAlt,
  label,
  playBg,
  playIcon,
  labelColor,
  aspectClass,
  radiusClass,
  borderColor,
  startPlaying = false,
}: {
  url: string;
  poster: string | null;
  posterAlt: string;
  label?: string | null;
  playBg: string;
  playIcon: string;
  labelColor: string;
  aspectClass: string;
  radiusClass: string;
  borderColor: string;
  /** Start playing straight away (e.g. after picking a replay from a list) */
  startPlaying?: boolean;
}) => {
  const [playing, setPlaying] = useState(startPlaying);
  const video = parseVideoSource(url);
  const cover = poster || autoThumbnail(video);
  const canPlay = !!video;

  let player: React.ReactNode = null;
  if (playing && video) {
    if (video.provider === 'file') {
      player = <video src={video.url} className="absolute inset-0 w-full h-full object-contain bg-black" controls autoPlay playsInline />;
    } else {
      player = (
        <iframe
          src={embedUrl(video, { autoplay: true }) || ''}
          title={label || 'Video'}
          className="absolute inset-0 w-full h-full"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      );
    }
  }

  return (
    <div
      className={cn('relative w-full overflow-hidden border bg-[#0f0d0c] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]', aspectClass, radiusClass)}
      style={{ borderColor }}
    >
      {player || (
        <>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={posterAlt} className="absolute inset-0 w-full h-full object-cover" loading="eager" />
          )}
          {label && (
            <>
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />
              <p className="absolute left-4 top-4 sm:left-6 sm:top-6 text-[0.85rem] sm:text-[1rem] font-medium" style={{ color: labelColor }}>
                {label}
              </p>
            </>
          )}
          {canPlay && (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="absolute inset-0 flex items-center justify-center group"
              aria-label={label ? `Play: ${label}` : 'Play video'}
            >
              <span
                className="flex items-center justify-center w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-full border border-white/50 backdrop-blur-sm transition-transform group-hover:scale-110"
                style={{ backgroundColor: playBg, color: playIcon }}
              >
                <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 ml-[3px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 4.5v15l12.5-7.5z" />
                </svg>
              </span>
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default HeroVideo;
