import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextImage } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';

import type { JSX } from 'react';

/**
 * Props for `BonusStack`.
 */
export type BonusStackProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const SAMPLE = [
  { title: 'Essential chords for open tunings', description: 'A printable chart of the chord shapes you need in open D, open G and DADGAD, with fingerings.', value: '$47' },
  { title: 'One free guitar video critique', description: 'Send Paul a clip of you playing a piece from the course and get personal feedback on your slide technique.', value: '$99' },
  { title: 'How to play in the style of Lowell George', description: 'A mini-lesson on Lowell George’s compressed, singing slide tone and the licks that go with it.', value: '$47' },
];

/** Adds up values like "$47", "£1,299" or "47" and keeps the first currency symbol. */
function totalOf(values: string[]): string | null {
  let sum = 0;
  let symbol = '';
  let decimals = 0;
  for (const v of values) {
    const match = String(v).match(/^\s*([^\d\s.,-]*)\s*([\d,]+(?:\.\d+)?)/);
    if (!match) return null;
    symbol ||= match[1];
    const n = match[2].replace(/,/g, '');
    decimals = Math.max(decimals, n.split('.')[1]?.length || 0);
    sum += Number(n);
  }
  if (!values.length) return null;
  return `${symbol}${sum.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

/**
 * Component for "BonusStack" Slices: header, a stack of bonus cards (round illustration,
 * "Bonus 1" pill, title, description, value) and a total line ("Bonuses worth $193").
 */
const BonusStack = ({ slice }: BonusStackProps): JSX.Element | null => {
  const primary = (slice?.primary || {}) as any;
  let bonuses = (Array.isArray(primary.bonuses) ? primary.bonuses : []).filter((b: any) => b?.title);
  if (bonuses.length === 0) {
    if (process.env.NODE_ENV === 'production') return null;
    bonuses = SAMPLE;
  }

  const showRing = primary.show_icon_ring !== false;
  const itemFont = resolveFontFamily(primary.item_title_font, 'Inter Tight');
  const valueLabel = primary.value_label ?? 'value';
  const values = bonuses.map((b: any) => b.value).filter(Boolean);
  const total = primary.total_value || (values.length === bonuses.length ? totalOf(values) : null);

  const c = {
    bg: primary.section_bg_color || '#1c1917',
    card: primary.card_bg_color || '#292524',
    border: primary.card_border_color || '#3a3430',
    pillBg: primary.pill_bg_color || 'rgba(216, 93, 24, 0.16)',
    pillText: primary.pill_text_color || '#e07b39',
    title: primary.item_title_color || '#f3efe6',
    text: primary.item_text_color || '#a8a29e',
    value: primary.value_color || '#f3efe6',
    valueLabel: primary.value_label_color || '#a8a29e',
    ringFrom: primary.ring_color_1 || '#d85d18',
    ringTo: primary.ring_color_2 || '#f5a623',
    iconBg: primary.icon_bg_color || '#f3e6cf',
    totalText: primary.total_text_color || '#a8a29e',
    totalHighlight: primary.total_highlight_color || '#f3efe6',
  };

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('w-full px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: c.bg, ...sectionPaddingStyle(primary, 'Large') }}
    >
      <div className="max-w-[880px] mx-auto">
        <SliceHeader
          primary={primary}
          fallbackBadge="Bonus stack"
          fallbackTitle="Included free when you join"
          defaults={{ badgeBg: 'rgba(216, 93, 24, 0.16)', badgeText: '#e07b39', title: '#f3efe6', description: '#a8a29e' }}
          className="mb-10 sm:mb-12"
        />

        <ol className="flex flex-col gap-4">
          {bonuses.map((b: any, i: number) => (
            <li
              key={i}
              className="grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_auto] items-start sm:items-center gap-x-4 sm:gap-x-8 gap-y-3 rounded-[8px] border p-5 sm:p-8"
              style={{ backgroundColor: c.card, borderColor: c.border }}
            >
              {(isFilled.image(b.icon) || showRing) && (
                <span
                  className="relative w-16 h-16 sm:w-[88px] sm:h-[88px] shrink-0 rounded-full p-[4px] sm:p-[5px]"
                  style={showRing ? { background: `linear-gradient(135deg, ${c.ringFrom}, ${c.ringTo}, ${c.ringFrom})` } : undefined}
                  aria-hidden="true"
                >
                  <span className="relative block w-full h-full rounded-full overflow-hidden border-2" style={{ borderColor: showRing ? c.bg : 'transparent', backgroundColor: c.iconBg }}>
                    {isFilled.image(b.icon) && <PrismicNextImage field={b.icon} fill sizes="90px" className="object-cover" alt="" />}
                  </span>
                </span>
              )}
              <div className="min-w-0">
                <span className="inline-block rounded-[6px] px-2 py-0.5 text-[0.8125rem]" style={{ backgroundColor: c.pillBg, color: c.pillText }}>
                  {b.label || `${primary.label_prefix || 'Bonus'} ${i + 1}`}
                </span>
                <h3
                  className={cn(itemFont.className, 'mt-2.5 text-[1.125rem] sm:text-[1.5rem] leading-snug tracking-[-0.01em]')}
                  style={{ fontFamily: itemFont.fontFamily, color: c.title }}
                >
                  {b.title}
                </h3>
                {b.description && (
                  <p className="mt-2 text-[0.875rem] sm:text-[0.9375rem] leading-relaxed" style={{ color: c.text }}>
                    {b.description}
                  </p>
                )}
              </div>
              {b.value && (
                <p className="col-start-2 sm:col-start-3 sm:text-right flex sm:flex-col items-baseline sm:items-end gap-1.5 sm:gap-0">
                  <span className="text-[1.25rem] sm:text-[1.5rem] font-medium leading-none" style={{ color: c.value }}>
                    {b.value}
                  </span>
                  {valueLabel && (
                    <span className="text-[0.8125rem] sm:mt-1" style={{ color: c.valueLabel }}>
                      {valueLabel}
                    </span>
                  )}
                </p>
              )}
            </li>
          ))}
        </ol>

        {primary.show_total !== false && (total || primary.total_note) && (
          <p className="mt-10 sm:mt-12 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 text-center text-[1rem] sm:text-[1.125rem]">
            {total && (
              <span style={{ color: c.totalText }}>
                {primary.total_label || 'Bonuses worth'} {total}
              </span>
            )}
            {primary.total_note !== '' && (
              <span className="font-semibold" style={{ color: c.totalHighlight }}>
                {primary.total_note || 'Yours free with the masterclass'}
              </span>
            )}
          </p>
        )}
      </div>
    </section>
  );
};

export default BonusStack;
