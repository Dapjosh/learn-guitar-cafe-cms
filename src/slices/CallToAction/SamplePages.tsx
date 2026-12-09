import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextImage } from '@prismicio/next';
import { cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { ButtonRow } from '@components/slice-ui/ButtonRow';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';

const SAMPLE = [
  { title: 'Open G turnaround', subtitle: 'Open G · D G D G B D' },
  { title: 'Vigilante man intro', subtitle: 'Open G · D G D G B D' },
  { title: 'Slide vibrato drills', subtitle: 'Open G · D G D G B D' },
];

/** Stand-in TAB staves for a page with no image: deterministic dots on six-line staves. */
const StaffSketch = ({ seed, line }: { seed: number; line: string }) => {
  const rows = 5;
  let n = seed * 9301 + 49297;
  const rand = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  return (
    <svg viewBox="0 0 300 330" className="w-full h-auto" aria-hidden="true">
      {Array.from({ length: rows }, (_, r) => {
        const top = 10 + r * 64;
        return (
          <g key={r}>
            {Array.from({ length: 6 }, (_, l) => (
              <line key={l} x1="0" x2="300" y1={top + l * 6} y2={top + l * 6} stroke={line} strokeWidth="0.7" />
            ))}
            {[75, 150, 225].map((x) => (
              <line key={x} x1={x} x2={x} y1={top} y2={top + 30} stroke={line} strokeWidth="0.7" />
            ))}
            {Array.from({ length: 10 }, (_, i) => (
              <rect key={i} x={8 + i * 29} y={top + Math.floor(rand() * 6) * 6 - 2} width="4" height="4" fill="currentColor" />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

/**
 * "Sample Pages" Call To Action: centred header and a fan of sample pages (e.g. from a TAB book),
 * each an uploaded page image or a drawn stand-in. On phones the pages scroll sideways.
 */
export const SamplePages = ({ slice }: { slice: any }) => {
  const p = (slice?.primary || {}) as any;
  const pages = (Array.isArray(p.pages) ? p.pages : []).filter((pg: any) => pg?.title || isFilled.image(pg?.image));
  const shown = pages.length ? pages : SAMPLE;
  const fan = p.fan_pages !== false && shown.length === 3;
  const c = {
    page: p.page_bg_color || '#fbf9f5',
    border: p.page_border_color || '#e7dfd2',
    title: p.page_title_color || '#1c1917',
    sub: p.page_subtitle_color || '#78716c',
    line: p.staff_line_color || '#a8a29e',
  };

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('w-full overflow-hidden px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: p.section_bg_color || '#f3efe6', ...sectionPaddingStyle(p, 'Large') }}
    >
      <div className="max-w-[1280px] mx-auto">
        <SliceHeader
          primary={p}
          fallbackBadge="Sample"
          fallbackTitle="Look inside the TAB book"
          highlight={p.accent_color || '#d85d18'}
          defaults={{ badgeBg: '#ffffff', badgeText: '#d85d18', title: '#1c1917', description: '#78716c' }}
          className="mb-10 sm:mb-14"
        />
        <ul className={cn('lgc-pages', fan && 'lgc-pages--fan')} aria-label="Sample pages">
          {shown.map((pg: any, i: number) => (
            <li key={i} className="lgc-pages__page" style={{ backgroundColor: c.page, borderColor: c.border }}>
              {isFilled.image(pg.image) ? (
                <div className="relative w-full aspect-[3/4]">
                  <PrismicNextImage field={pg.image} fill sizes="(max-width: 768px) 80vw, 380px" className="object-cover object-top" fallbackAlt="" />
                </div>
              ) : (
                <div className="px-5 sm:px-7 pt-8 pb-10" style={{ color: c.title }}>
                  <p className="text-center text-[0.95rem] font-semibold">{pg.title}</p>
                  {pg.subtitle && (
                    <p className="mt-3 mb-6 text-center text-[0.8rem]" style={{ color: c.sub }}>
                      {pg.subtitle}
                    </p>
                  )}
                  <StaffSketch seed={i + 3} line={c.line} />
                </div>
              )}
              {isFilled.image(pg.image) && pg.title && <span className="lgc-visually-hidden">{pg.title}</span>}
            </li>
          ))}
        </ul>
        <ButtonRow
          className="mt-10 justify-center"
          buttons={p.buttons}
          font={p.button_font}
          radius={p.button_radius}
          colors={{
            filledBg: p.button_bg_color || '#d85d18',
            filledText: p.button_text_color || '#ffffff',
            filledHoverBg: p.button_hover_bg_color || '#b94c10',
            filledHoverText: '#ffffff',
            outlineColor: '#1c1917',
            outlineHoverBg: '#1c1917',
            outlineHoverText: '#f3efe6',
          }}
        />
      </div>
    </section>
  );
};

export default SamplePages;
