'use client';

import React, { useState } from 'react';
import { cn } from '@lgc_cms/util';
import { LineIcon } from '@components/slice-ui/line-icons';
import { HeroVideo } from '../ProductHero/HeroVideo';

export type Replay = { url: string; thumb: string | null; title: string; duration: string };

/** The main player and the "replay vault" list beside it: picking a replay plays it in the player. */
export const ReplayPlayer = ({
  replays,
  caption,
  vaultTitle,
  vaultNote,
  colors,
  children,
}: {
  replays: Replay[];
  caption?: string | null;
  vaultTitle: string;
  vaultNote?: string | null;
  colors: { card: string; border: string; text: string; muted: string; accent: string };
  /** Shown under the replay list (e.g. the checklist), beside the caption */
  children?: React.ReactNode;
}) => {
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState(false);
  const current = replays[active];

  return (
    // Row 1: player | replay vault (same height). Row 2: caption | checklist. Phones: player, caption, vault, checklist.
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_480px] gap-x-6 gap-y-6 lg:gap-y-8">
      <div className="order-1">
        <HeroVideo
          key={active}
          url={current?.url || ''}
          poster={current?.thumb || null}
          posterAlt=""
          label={current?.title}
          playBg="rgba(255, 255, 255, 0.85)"
          playIcon="#1c1917"
          labelColor="#ffffff"
          aspectClass="aspect-[16/9]"
          radiusClass="rounded-[12px]"
          borderColor="rgba(255, 255, 255, 0.06)"
          startPlaying={picked}
        />
      </div>
      {caption && (
        <p className="order-2 lg:order-3 -mt-2 lg:mt-0 text-[0.875rem]" style={{ color: colors.muted }}>
          {caption}
        </p>
      )}

      {replays.length > 1 && (
        // On desktop the vault is exactly as tall as the player column and scrolls inside
        <div className="order-3 lg:order-2 relative min-h-0">
        <div className="lg:absolute lg:inset-0 rounded-[12px] border flex flex-col min-h-0" style={{ backgroundColor: colors.card, borderColor: colors.border }}>
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <p className="flex items-center gap-2.5 font-medium" style={{ color: colors.text }}>
              <span style={{ color: colors.accent }}>
                <LineIcon name="replay" className="w-5 h-5" />
              </span>
              {vaultTitle}
            </p>
            {vaultNote && (
              <p className="text-[0.75rem] text-right" style={{ color: colors.muted }}>
                {vaultNote}
              </p>
            )}
          </div>
          <ol className="overflow-y-auto px-3 pb-3 max-h-[360px] lg:max-h-none lg:flex-1 lg:min-h-0" aria-label={vaultTitle}>
            {replays.map((r, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    setActive(i);
                    setPicked(true);
                  }}
                  aria-current={i === active ? 'true' : undefined}
                  className={cn('w-full flex items-center gap-4 rounded-[8px] p-2 text-left transition-colors hover:bg-white/5', i === active && 'bg-white/[0.06]')}
                >
                  <span className="relative w-24 aspect-[16/9] shrink-0 overflow-hidden rounded-[4px] bg-black/40">
                    {r.thumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.thumb} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.9rem] leading-snug" style={{ color: i === active ? colors.accent : colors.text }}>
                      {r.title}
                    </span>
                    {r.duration && (
                      <span className="block mt-1 text-[0.75rem] tabular-nums" style={{ color: colors.muted }}>
                        {r.duration}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        </div>
      )}
      {children && <div className={replays.length > 1 ? 'order-4' : 'order-3 lg:col-span-2'}>{children}</div>}
    </div>
  );
};

export default ReplayPlayer;
