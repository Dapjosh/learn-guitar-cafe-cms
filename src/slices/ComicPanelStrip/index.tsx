import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { PrismicNextImage } from '@prismicio/next';
import { cn, resolveHeadingTypography } from '@lgc_cms/util';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { emptyHint } from '@components/slice-ui/ArticleBlock';

import type { JSX } from 'react';

/**
 * Props for `ComicPanelStrip`.
 */
export type ComicPanelStripProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const THEMES = {
  cream: { bg: '#f3efe6', text: '#1c1917', heading: '#d85d18', dots: 'rgba(28, 25, 23, 0.07)' },
  dark: { bg: '#1c1917', text: '#f3efe6', heading: '#d85d18', dots: 'rgba(243, 239, 230, 0.06)' },
};

const SHAPES: Record<string, string> = {
  '4:3': 'lgc-cp__art--4x3',
  '16:9': 'lgc-cp__art--16x9',
  square: 'lgc-cp__art--square',
  'show the whole picture': 'lgc-cp__art--whole',
};

/** Image sizes for the browser to pick from: one column on phones, two on tablets, then 2 or 3. */
const sizesFor = (cols: number) => `(max-width: 767px) 100vw, (max-width: 991px) 50vw, ${Math.round(100 / cols)}vw`;

/**
 * Component for "ComicPanelStrip" Slices: course pain points as a 1970s comic strip. Numbered
 * panels (illustration, title, caption) in a grid, with an optional closing banner below.
 */
const ComicPanelStrip = ({ slice }: ComicPanelStripProps): JSX.Element | null => {
  const p = (slice?.primary || {}) as any;
  const panels = (Array.isArray(p.panels) ? p.panels : []).filter(
    (panel: any) => panel?.title || panel?.caption || isFilled.image(panel?.image),
  );
  if (!panels.length && !p.heading) return emptyHint('Comic Panel Strip: add a heading and some panels.');

  const theme = String(p.background_theme || 'Cream').toLowerCase() === 'dark' ? THEMES.dark : THEMES.cream;
  // Never more columns than panels, so 2 panels fill the row
  const cols = Math.max(1, Math.min(p.columns_desktop === '2' ? 2 : 3, panels.length || 1));
  const shape = SHAPES[String(p.image_shape || '4:3').toLowerCase()] || SHAPES['4:3'];
  const titleOver = !String(p.title_style || '').toLowerCase().startsWith('bar');
  const captionOver = !String(p.caption_style || '').toLowerCase().startsWith('bar');
  const centered = String(p.header_alignment || 'Center').toLowerCase() !== 'left';
  const comicHeading = !String(p.heading_style || '').toLowerCase().startsWith('plain');
  const calloutStyle = String(p.callout_style || 'Dark with orange bursts').toLowerCase();
  const hasCallout = Boolean(p.callout_heading || isFilled.richText(p.callout_body));

  const typo = resolveHeadingTypography({
    size: p.heading_size,
    font: 'Bebas Neue',
    color: p.heading_color,
    fallbackFont: 'Bebas Neue',
    fallbackSize: 'Large',
    fallbackColor: theme.heading,
  });

  const style = {
    ...sectionPaddingStyle(p, 'Large'),
    '--cp-bg': p.section_bg_color || theme.bg,
    '--cp-text': p.text_color || theme.text,
    '--cp-dots': theme.dots,
    '--cp-ink': p.ink_color || '#1c1917',
    // On the dark theme a charcoal shadow would vanish: use the accent colour there
    '--cp-shadow': p.ink_color || (theme === THEMES.dark ? p.accent_color || '#d85d18' : '#1c1917'),
    '--cp-panel-bg': p.panel_bg_color || '#fbf9f5',
    '--cp-title-bg': p.title_bg_color || '#e8b04b',
    '--cp-title-text': p.title_text_color || '#1c1917',
    '--cp-caption-bg': p.caption_bg_color || '#fbf9f5',
    '--cp-caption-text': p.caption_text_color || '#1c1917',
    '--cp-accent': p.accent_color || '#d85d18',
    '--cp-callout-heading': p.callout_heading_color || '#e8b04b',
    '--cp-callout-text': p.callout_text_color || '#f3efe6',
    '--cp-cols': cols,
  } as React.CSSProperties;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn('lgc-cp', sectionPaddingClass, p.show_texture !== false && 'lgc-cp--dots')}
      style={style}
    >
      <div className="lgc-cp__wrap">
        {(p.eyebrow || p.heading || isFilled.richText(p.subheading)) && (
          <header className={cn('lgc-cp__header', centered && 'lgc-cp__header--center')}>
            {p.eyebrow && <p className="lgc-cp__eyebrow">{p.eyebrow}</p>}
            {p.heading && (
              <h2
                className={cn(typo.className, 'lgc-cp__heading uppercase leading-[1]', comicHeading && 'lgc-cp__heading--comic')}
                style={typo.style}
              >
                {p.heading}
              </h2>
            )}
            {isFilled.richText(p.subheading) && (
              <div className="lgc-cp__lead">
                <PrismicRichText field={p.subheading} />
              </div>
            )}
          </header>
        )}

        {panels.length > 0 && (
          <ol className="lgc-cp__grid" role="list">
            {panels.map((panel: any, i: number) => {
              const number = panel.panel_number?.trim() || (p.auto_number !== false ? String(i + 1) : '');
              const label = [number && `${number.replace(/\.$/, '')}.`, panel.title].filter(Boolean).join(' ');
              const titleEl = label ? (
                <h3 className={cn('lgc-cp__title', titleOver ? 'lgc-cp__title--tab' : 'lgc-cp__title--bar')}>{label}</h3>
              ) : null;
              const captionEl = panel.caption ? (
                <figcaption className={cn('lgc-cp__caption', captionOver ? 'lgc-cp__caption--box' : 'lgc-cp__caption--bar')}>
                  {panel.caption}
                </figcaption>
              ) : null;
              return (
                <li key={i} className="lgc-cp__item">
                  <figure className="lgc-cp__panel">
                    {!titleOver && titleEl}
                    <div className={cn('lgc-cp__art', shape)}>
                      {isFilled.image(panel.image) ? (
                        <PrismicNextImage
                          field={panel.image}
                          fill={shape !== SHAPES['show the whole picture']}
                          sizes={sizesFor(cols)}
                          className="lgc-cp__img"
                          fallbackAlt=""
                        />
                      ) : (
                        <span className="lgc-cp__placeholder" aria-hidden="true" />
                      )}
                      {titleOver && titleEl}
                      {captionOver && captionEl}
                    </div>
                    {!captionOver && captionEl}
                  </figure>
                </li>
              );
            })}
          </ol>
        )}

        {hasCallout && (
          <div
            className={cn(
              'lgc-cp__callout',
              calloutStyle.startsWith('orange') && 'lgc-cp__callout--orange',
              calloutStyle.includes('burst') && 'lgc-cp__callout--bursts',
            )}
          >
            <div className="lgc-cp__callout-inner">
              {p.callout_heading && (
                <p className="lgc-cp__callout-heading">
                  <span className="lgc-cp__star" aria-hidden="true">✦</span>
                  {p.callout_heading}
                  <span className="lgc-cp__star" aria-hidden="true">✦</span>
                </p>
              )}
              {isFilled.richText(p.callout_body) && (
                <div className="lgc-cp__callout-body">
                  <PrismicRichText field={p.callout_body} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ComicPanelStrip;
