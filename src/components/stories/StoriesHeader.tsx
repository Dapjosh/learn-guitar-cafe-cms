import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextLink } from '@prismicio/next';
import { cn, resolveHeadingTypography } from '@lgc_cms/util';

/** Badge, big title, intro and an outline button: the top of the Story Wall and Featured Stories slices. */
export function StoriesHeader({ p, defaults, alignEnd }: { p: any; defaults: { title: string; intro: string; buttonLabel: string; buttonUrl: string }; alignEnd?: boolean }) {
  const typo = resolveHeadingTypography({
    size: p.title_size,
    font: p.title_font,
    color: p.title_color,
    fallbackFont: 'Bebas Neue',
    fallbackSize: 'Extra Large',
    fallbackColor: p.text_color || '#1c1917',
  });
  // No link and no default address (Featured Stories): no button
  const label = isFilled.link(p.button_link) || defaults.buttonUrl ? p.button_label || defaults.buttonLabel : '';
  const intro = p.intro ?? defaults.intro;
  const arrow = (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
  return (
    <div className={cn('lgc-st__header', alignEnd && 'lgc-st__header--end')}>
      <div>
        {p.badge_text !== '' && (
          <p className="lgc-st__badge">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8" cy="8" r="2.5" fill="currentColor" />
            </svg>
            {p.badge_text || 'Student stories'}
          </p>
        )}
        <h2 className={cn(typo.className, 'lgc-st__title uppercase tracking-tight leading-[0.98]')} style={typo.style}>
          {p.title || defaults.title}
        </h2>
      </div>
      {(intro || label) && (
        <div className="lgc-st__header-side">
          {intro && <p className="lgc-st__intro">{intro}</p>}
          {label && p.show_button !== false && (
            isFilled.link(p.button_link) ? (
              <PrismicNextLink field={p.button_link} className="lgc-st__btn lgc-st__btn--outline">
                {label}
                {arrow}
              </PrismicNextLink>
            ) : (
              defaults.buttonUrl && <a href={defaults.buttonUrl} className="lgc-st__btn lgc-st__btn--outline">
                {label}
                {arrow}
              </a>
            )
          )}
        </div>
      )}
    </div>
  );
}
