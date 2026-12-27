import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { cn } from '@lgc_cms/util';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { emptyHint } from '@components/slice-ui/ArticleBlock';
import { RetroFontLink, keepHyphenatedWords, retroHeading } from '@components/slice-ui/retro-heading';

import type { JSX } from 'react';

/**
 * Props for `FeaturesGrid`.
 */
export type FeaturesGridProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

/**
 * Component for "FeaturesGrid" Slices: a title, a subheadline and a grid of cards, each with a
 * number in an orange circle, a title and a description (e.g. "How it works"). One card per row
 * on phones, two on tablets, then 2–4 on desktop.
 */
const FeaturesGrid = ({ slice }: FeaturesGridProps): JSX.Element | null => {
  const p = (slice?.primary || {}) as any;
  const cards = (Array.isArray(p.cards) ? p.cards : []).filter((c: any) => c?.title || isFilled.richText(c?.description));
  if (!cards.length && !p.section_title) return emptyHint('Features Grid: add a title and some cards.');

  const wanted = Number(p.columns_desktop) || 3;
  // Never more columns than cards, so 2 cards fill the row
  const cols = Math.max(1, Math.min([2, 3, 4].includes(wanted) ? wanted : 3, cards.length || 1));
  const halftone = !String(p.background_style || '').toLowerCase().startsWith('plain');
  const head = retroHeading({
    font: p.title_font,
    size: p.title_size,
    color: p.title_color || '#1c1917',
    shadow: p.title_shadow_color || null,
    fallbackSize: 'Large',
  });

  const style = {
    ...sectionPaddingStyle(p, 'Large'),
    '--fg-bg': p.section_bg_color || '#f3efe6',
    '--fg-sub': p.subheadline_color || '#d85d18',
    '--fg-card-bg': p.card_bg_color || '#faf6ef',
    '--fg-card-border': p.card_border_color || '#e2d9cb',
    '--fg-badge-bg': p.badge_bg_color || '#d85d18',
    '--fg-badge-text': p.badge_text_color || '#ffffff',
    '--fg-card-title': p.card_title_color || '#1c1917',
    '--fg-card-text': p.card_text_color || '#57534e',
    '--fg-cols': cols,
  } as React.CSSProperties;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn('lgc-fg', sectionPaddingClass, halftone && 'lgc-fg--halftone')}
      style={style}
    >
      {head.retro && p.section_title && <RetroFontLink />}
      <div className="lgc-fg__wrap">
        {(p.section_title || p.subheadline) && (
          <header className="lgc-fg__header">
            {p.section_title && (
              <h2 className={head.className} style={head.style}>
                {keepHyphenatedWords(p.section_title)}
              </h2>
            )}
            {p.subheadline && <p className="lgc-fg__sub">{p.subheadline}</p>}
          </header>
        )}
        {cards.length > 0 && (
          <ol className={cn('lgc-fg__grid', String(p.card_alignment || '').toLowerCase() === 'left' && 'lgc-fg__grid--left')} role="list">
            {cards.map((card: any, i: number) => {
              const number = card.step_number?.trim() || (p.auto_number !== false ? String(i + 1) : '');
              return (
                <li key={i} className="lgc-fg__card">
                  {number && (
                    <span className="lgc-fg__badge" aria-hidden="true">
                      {number}
                    </span>
                  )}
                  {card.title && (
                    <h3 className="lgc-fg__title">
                      {number && <span className="sr-only">{`Step ${number}: `}</span>}
                      {card.title}
                    </h3>
                  )}
                  {isFilled.richText(card.description) && (
                    <div className="lgc-fg__text">
                      <PrismicRichText field={card.description} />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};

export default FeaturesGrid;
