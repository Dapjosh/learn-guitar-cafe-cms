import React from 'react';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { ArticleBlock, emptyHint } from '@components/slice-ui/ArticleBlock';

import type { JSX } from 'react';

/**
 * Props for `SlidePositions`.
 */
export type SlidePositionsProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const isRepeat = (chord: unknown) => ['%', '𝄎'].includes(String(chord || '').trim());

/** Wraps text in brackets. Auto = square for a chord, round for a repeat bar (%). */
const bracket = (text: string, style: string, repeat: boolean) => {
  const kind = style === 'auto' ? (repeat ? 'round' : 'square') : style;
  if (kind === 'square') return `[ ${text} ]`;
  if (kind === 'round') return `(${text})`;
  return text;
};

/**
 * Component for "SlidePositions" Slices: a bar-by-bar chart (e.g. a 12-bar blues) with the
 * bar number, chord and slide position, and highlight colours for chosen bars.
 */
const SlidePositions = ({ slice, context }: SlidePositionsProps): JSX.Element | null => {
  const primary = (slice?.primary || {}) as any;
  const bars = (Array.isArray(primary.bars) ? primary.bars : []).filter((b: any) => b?.chord || b?.position || b?.label);
  if (bars.length === 0) return emptyHint('Slide Positions: add bars (chord and slide position).');

  const titleFont = resolveFontFamily(primary.title_font, 'Bebas Neue');
  const chordFont = resolveFontFamily(primary.chord_font, 'Inter Tight');
  const textFont = resolveFontFamily(primary.text_font, 'Inter Tight');
  const perRow = Number(primary.bars_per_row) || 4;
  const perRowMobile = Math.min(Number(primary.bars_per_row_mobile) || 4, perRow);
  const start = typeof primary.number_start === 'number' ? primary.number_start : 1;
  const prefix = primary.label_prefix || 'Bar';
  const brackets = String(primary.position_brackets || 'Auto').toLowerCase();
  const fills: Record<string, string> = {
    'color 1': primary.highlight_1_color || '#f8d592',
    'color 2': primary.highlight_2_color || '#f3e0cd',
  };

  return (
    <ArticleBlock slice={slice} context={context}>
      <figure
        className="lgc-bars"
        style={
          {
            '--bars-cols': perRow,
            '--bars-cols-sm': perRowMobile,
            '--bars-bg': primary.bar_bg_color || '#fbf9f5',
            '--bars-border': primary.border_color || '#57534e',
            '--bars-label': primary.label_color || '#1c1917',
            '--bars-chord': primary.chord_color || '#1c1917',
            '--bars-position': primary.position_color || '#44403c',
          } as React.CSSProperties
        }
      >
        {primary.title && (
          <p className={cn('lgc-block-title', titleFont.className)} style={{ fontFamily: titleFont.fontFamily, color: primary.title_color || '#1c1917' }}>
            {primary.title}
          </p>
        )}
        <ol className={cn('lgc-bars__grid', textFont.className)} style={{ fontFamily: textFont.fontFamily }}>
          {bars.map((bar: any, i: number) => {
            const repeat = isRepeat(bar.chord);
            const label = bar.label || `${prefix} ${i + start}`;
            return (
              <li key={i} className="lgc-bars__bar" style={{ backgroundColor: fills[String(bar.highlight || '').toLowerCase()] }}>
                {primary.show_labels !== false && (
                  <span className="lgc-bars__label">{primary.label_brackets === false ? label : `[ ${label} ]`}</span>
                )}
                {bar.chord && (
                  <span className={cn('lgc-bars__chord', chordFont.className)} style={{ fontFamily: chordFont.fontFamily }}>
                    {repeat ? (
                      <>
                        <span aria-hidden="true">{bar.chord}</span>
                        <span className="lgc-visually-hidden">repeat the previous bar</span>
                      </>
                    ) : (
                      bar.chord
                    )}
                  </span>
                )}
                {bar.position && <span className="lgc-bars__position">{bracket(bar.position, brackets, repeat)}</span>}
              </li>
            );
          })}
        </ol>
        {primary.caption && (
          <figcaption className="lgc-block-caption" style={{ color: primary.caption_color || '#78716c' }}>
            {primary.caption}
          </figcaption>
        )}
      </figure>
    </ArticleBlock>
  );
};

export default SlidePositions;
