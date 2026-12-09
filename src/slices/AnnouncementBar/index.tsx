import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextLink } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { DismissibleBar } from './DismissibleBar';

import type { JSX } from 'react';

/**
 * Props for `AnnouncementBar`.
 */
export type AnnouncementBarProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const sizes: Record<string, string> = { small: 'text-[0.8125rem] min-h-[32px]', medium: 'text-[0.875rem] min-h-[38px]', large: 'text-[1rem] min-h-[46px]' };

/**
 * Component for "AnnouncementBar" Slices: a thin full-width strip with a bold label, a dot and a
 * message (e.g. "All-Access membership · Every course for $197 a year"). The whole bar can link
 * somewhere, it can stick to the top while scrolling, and visitors can close it.
 */
const AnnouncementBar = ({ slice }: AnnouncementBarProps): JSX.Element | null => {
  const p = (slice?.primary || {}) as any;
  if (!p.label && !p.message && process.env.NODE_ENV === 'production') return null;

  const label = p.label ?? 'All-Access membership';
  const message = p.message ?? 'Every course I have made for $197 a year. Cancel anytime in one click';
  const font = resolveFontFamily(p.font, 'Inter Tight');
  const text = p.text_color || '#ffffff';
  const linked = isFilled.link(p.link);
  const align = String(p.alignment || 'Center').toLowerCase() === 'left' ? 'justify-start text-left' : 'justify-center text-center';

  const content = (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
      {label && <strong className="font-semibold">{label}</strong>}
      {label && message && (
        <span aria-hidden="true" className="hidden sm:inline opacity-70">
          ·
        </span>
      )}
      {message && <span className="opacity-90">{message}</span>}
      {linked && p.link_text && <span className="underline underline-offset-2 font-medium">{p.link_text}</span>}
    </span>
  );

  const bar = (
    <div
      className={cn('w-full flex items-center px-4 sm:px-6 py-2 leading-snug', align, sizes[String(p.size || 'Medium').toLowerCase()] || sizes.medium, font.className)}
      style={{ backgroundColor: p.bg_color || '#d85d18', color: text, fontFamily: font.fontFamily }}
    >
      <div className={cn('w-full max-w-[1280px] mx-auto flex items-center gap-3', align)}>
        {linked ? (
          <PrismicNextLink field={p.link} className="hover:opacity-90 transition-opacity" style={{ color: text }}>
            {content}
          </PrismicNextLink>
        ) : (
          content
        )}
      </div>
    </div>
  );

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      aria-label={p.aria_label || 'Announcement'}
      // Sticky bars sit just under the site menu while scrolling (or at the very top when the menu is hidden)
      className={cn('w-full z-30', p.sticky === true && 'lgc-announce--sticky')}
    >
      {p.dismissible === true ? (
        <DismissibleBar id={`${slice.id || ''}:${label}:${message}`} color={text}>
          {bar}
        </DismissibleBar>
      ) : (
        bar
      )}
    </section>
  );
};

export default AnnouncementBar;
