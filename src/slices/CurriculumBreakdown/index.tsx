import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextLink } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';

import type { JSX } from 'react';

/**
 * Props for `CurriculumBreakdown`.
 */
export type CurriculumBreakdownProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M10 8.6v6.8l5.6-3.4z" fill="currentColor" stroke="none" />
  </svg>
);

const SAMPLE = [
  ['Slide guitar basics', '3 lessons · 24 min', true],
  ['Slide technique in open G', '4 lessons · 32 min', true],
  ['Muting and clean intonation', '4 lessons · 28 min', false],
  ['Vibrato that sings', '3 lessons · 22 min', false],
  ['Classic open G licks', '5 lessons · 41 min', false],
  ['Turnarounds in open G', '4 lessons · 35 min', false],
].map(([title, details, free_preview]) => ({ title, details, free_preview }));

/**
 * Component for "CurriculumBreakdown" Slices: centred header and a numbered list of
 * modules (title, lessons/duration, optional "Free preview" pill and play icon),
 * in one or two columns. Two columns read down the left column first (01–06, then 07–12).
 */
const CurriculumBreakdown = ({ slice }: CurriculumBreakdownProps): JSX.Element | null => {
  const primary = (slice?.primary || {}) as any;
  let modules = (Array.isArray(primary.modules) ? primary.modules : []).filter((m: any) => m?.title);
  if (modules.length === 0) {
    if (process.env.NODE_ENV === 'production') return null;
    modules = SAMPLE;
  }

  const twoColumns = String(primary.columns || '2') !== '1';
  const showNumbers = primary.show_numbers !== false;
  const showPlay = primary.show_play_icon !== false;
  const startAt = Number.isFinite(Number(primary.number_start)) && primary.number_start !== null ? Number(primary.number_start) : 1;
  const titleFont = resolveFontFamily(primary.module_title_font, 'Inter Tight');

  const c = {
    bg: primary.section_bg_color || '#f3efe6',
    card: primary.card_bg_color || 'transparent',
    cardHover: primary.card_hover_bg_color || '#fbf9f5',
    border: primary.card_border_color || '#e2d9cb',
    number: primary.number_color || '#a8a29e',
    title: primary.module_title_color || '#1c1917',
    details: primary.details_color || '#78716c',
    pillBg: primary.pill_bg_color || 'rgba(216, 93, 24, 0.14)',
    pillText: primary.pill_text_color || '#d85d18',
    icon: primary.icon_color || '#1c1917',
  };

  const half = twoColumns ? Math.ceil(modules.length / 2) : modules.length;
  const columns = twoColumns ? [modules.slice(0, half), modules.slice(half)] : [modules];

  const renderModule = (m: any, i: number) => {
    const number = String(i + startAt).padStart(2, '0');
    const body = (
      <>
        {showNumbers && (
          <span className="w-9 sm:w-12 shrink-0 text-[1.25rem] sm:text-[1.5rem] font-light tabular-nums" style={{ color: c.number }} aria-hidden="true">
            {number}
          </span>
        )}
        <span className="flex-1 min-w-0">
          <span className={cn(titleFont.className, 'block text-[1rem] sm:text-[1.0625rem] font-medium leading-snug')} style={{ fontFamily: titleFont.fontFamily, color: c.title }}>
            {m.title}
          </span>
          {m.details && (
            <span className="block mt-0.5 text-[0.8125rem]" style={{ color: c.details }}>
              {m.details}
            </span>
          )}
        </span>
        {m.free_preview && (
          <span className="shrink-0 rounded-full px-2.5 sm:px-3 py-1 text-[0.75rem] sm:text-[0.875rem]" style={{ backgroundColor: c.pillBg, color: c.pillText }}>
            {m.preview_label || primary.preview_label || 'Free preview'}
          </span>
        )}
        {showPlay && (
          <span className="shrink-0" style={{ color: c.icon }}>
            <PlayIcon />
          </span>
        )}
      </>
    );
    const cls = 'lgc-curriculum-item flex items-center gap-3 sm:gap-4 rounded-[6px] border px-3 sm:px-4 py-3.5 sm:py-4 min-h-[72px]';
    const style = { backgroundColor: c.card, borderColor: c.border, '--hover-bg': c.cardHover } as React.CSSProperties;
    return (
      <li key={i}>
        {isFilled.link(m.link) ? (
          <PrismicNextLink field={m.link} className={cn(cls, 'transition-colors')} style={style}>
            {body}
          </PrismicNextLink>
        ) : (
          <div className={cls} style={style}>
            {body}
          </div>
        )}
      </li>
    );
  };

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('w-full px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: c.bg, ...sectionPaddingStyle(primary, 'Large') }}
    >
      <div className={cn('mx-auto', twoColumns ? 'max-w-[1120px]' : 'max-w-[760px]')}>
        <SliceHeader
          primary={primary}
          fallbackBadge="Curriculum"
          fallbackTitle="What you’ll learn"
          defaults={{ badgeBg: '#ffffff', badgeText: '#d85d18', title: '#1c1917', description: '#78716c' }}
          className="mb-10 sm:mb-12"
        />
        <div className={cn('grid grid-cols-1 gap-3', twoColumns && 'md:grid-cols-2 md:gap-8')}>
          {columns.map((col, ci) => (
            <ol key={ci} className="flex flex-col gap-3">
              {col.map((m: any, i: number) => renderModule(m, ci * half + i))}
            </ol>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CurriculumBreakdown;
