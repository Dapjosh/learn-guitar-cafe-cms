import React from 'react';
import { asText } from '@prismicio/client';
import { cn } from '@lgc_cms/util';
import { alignClasses, sectionPaddingClass, sectionPaddingStyle, widthClass } from '@components/slice-ui/section-style';
import { emptyHint } from '@components/slice-ui/ArticleBlock';
import { buildFrameDocument } from './frame-document';
import { EmbedFrame } from './EmbedFrame';

import type { JSX } from 'react';

/**
 * Props for `CustomHtml`.
 */
export type CustomHtmlProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const radius: Record<string, number> = { none: 0, small: 6, medium: 12, large: 20 };

/** A whole number of pixels within limits, or the fallback. */
const px = (v: unknown, fallback: number | null, min = 80, max = 4000) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(Math.round(v), min), max) : fallback;

/**
 * Component for "CustomHtml" Slices: the editor's own HTML, CSS and JavaScript (a chord finder,
 * fretboard tool and so on), run in a sandboxed iframe so it can't affect the rest of the site.
 */
const CustomHtml = ({ slice }: CustomHtmlProps): JSX.Element | null => {
  const p = (slice?.primary || {}) as any;
  // Pasted as preformatted rich text (one or more blocks), or plain text
  const code = (typeof p.code === 'string' ? p.code : asText(p.code || [], { separator: '\n' })).trim();
  if (!code) return emptyHint('Custom HTML: paste your code into the code field (as Preformatted text).');

  const fit = String(p.height_mode || '').toLowerCase() !== 'fixed height';
  const height = px(p.height, 400) as number;
  const mobileHeight = fit ? null : px(p.mobile_height, null);
  const align = alignClasses(p.alignment || 'Center');

  const frameStyle = {
    '--ch-h': `${height}px`,
    '--ch-h-sm': `${mobileHeight ?? height}px`,
    borderRadius: radius[String(p.corner_radius || 'none').toLowerCase()] ?? 0,
    border: p.show_border ? `1px solid ${p.border_color || '#e2d9cb'}` : undefined,
  } as React.CSSProperties;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn('lgc-ch', sectionPaddingClass)}
      style={{ ...sectionPaddingStyle(p, 'Medium'), background: p.section_bg_color || undefined }}
    >
      <div className={cn('w-full', widthClass(p.width, 'Medium'), align.box)}>
        <EmbedFrame
          srcDoc={buildFrameDocument(code, { siteFonts: p.use_site_fonts !== false, background: p.frame_bg_color })}
          title={p.frame_title || 'Interactive tool'}
          fit={fit}
          height={height}
          className={cn('lgc-ch__frame', !fit && 'lgc-ch__frame--fixed')}
          style={frameStyle}
        />
      </div>
    </section>
  );
};

export default CustomHtml;
