import React from 'react';
import { isFilled } from '@prismicio/client';
import { cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { LineIcon } from '@components/slice-ui/line-icons';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { autoThumbnail, parseVideoSource, urlFromField } from '@components/media/media-utils';
import { ReplayPlayer, type Replay } from './ReplayPlayer';

import type { JSX } from 'react';

/**
 * Props for `LiveQa`.
 */
export type LiveQaProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const DEFAULT_POINTS = [
  'Send questions ahead if you can’t attend live',
  'Watch slide and open-tuning ideas demonstrated live',
  'Fix tricky technique like muting and hand position',
  'Get feedback on a clip of your playing, if you want it',
  'Ask anything. Nobody is put on the spot',
];

/**
 * Component for "LiveQa" Slices: the monthly live Q&A. Header, a player with a "replay vault"
 * list (newest first; picking one plays it), a caption and a checklist.
 */
const LiveQa = ({ slice }: LiveQaProps): JSX.Element => {
  const p = (slice?.primary || {}) as any;
  const replays: Replay[] = (Array.isArray(p.replays) ? p.replays : [])
    .filter((r: any) => r?.title || urlFromField(r?.video))
    .map((r: any) => {
      const url = urlFromField(r.video);
      return { url, thumb: isFilled.image(r.thumbnail) ? `${r.thumbnail.url}` : autoThumbnail(parseVideoSource(url)), title: r.title || 'Replay', duration: r.duration || '' };
    });
  const points: string[] = (Array.isArray(p.points) ? p.points : []).map((x: any) => x?.text).filter(Boolean);
  const c = {
    card: p.card_bg_color || '#292524',
    border: p.card_border_color || '#3a3430',
    text: p.text_color || '#f3efe6',
    muted: p.muted_color || '#a8a29e',
    accent: p.accent_color || '#e07b39',
  };

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('w-full px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: p.section_bg_color || '#1c1917', ...sectionPaddingStyle(p, 'Large') }}
    >
      <div className="max-w-[1280px] mx-auto">
        <SliceHeader
          primary={{ ...p, header_alignment: p.header_alignment || 'Left' }}
          fallbackBadge="Live with Paul"
          fallbackTitle="A live Q&A with Paul, every month"
          highlight={c.accent}
          defaults={{ badgeBg: 'rgba(216, 93, 24, 0.16)', badgeText: '#e07b39', title: '#f3efe6', description: '#a8a29e' }}
          className="mb-10 sm:mb-12"
        />
        {(() => {
          const checklist =
            p.show_points !== false ? (
              <ul className="flex flex-col gap-4">
                {(points.length ? points : DEFAULT_POINTS).map((t, i) => (
                  <li key={i} className="flex items-start gap-3 text-[1rem] sm:text-[1.0625rem] leading-snug" style={{ color: c.text }}>
                    <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(216, 93, 24, 0.16)', color: c.accent }}>
                      <LineIcon name="check" className="w-4 h-4" />
                    </span>
                    <span className="pt-0.5">{t}</span>
                  </li>
                ))}
              </ul>
            ) : null;
          return replays.length > 0 ? (
            <ReplayPlayer
              replays={replays}
              caption={p.caption ?? 'Can’t make it live? Every call is recorded and added to the replay vault the same week.'}
              vaultTitle={p.vault_title || 'Replay vault'}
              vaultNote={p.vault_note ?? 'Newest first · scroll for more'}
              colors={c}
            >
              {checklist}
            </ReplayPlayer>
          ) : (
            <>
              {process.env.NODE_ENV !== 'production' && <p style={{ color: c.muted }}>Live Q&A: add replays (video link, thumbnail, title, length) in Prismic.</p>}
              {checklist}
            </>
          );
        })()}
      </div>
    </section>
  );
};

export default LiveQa;
