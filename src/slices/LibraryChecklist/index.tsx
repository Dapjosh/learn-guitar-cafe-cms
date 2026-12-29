import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextLink } from '@prismicio/next';
import { cn } from '@lgc_cms/util';
import { createClient } from '@/prismicio';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { LineIcon } from '@components/slice-ui/line-icons';
import {
  sectionPaddingClass,
  sectionPaddingStyle,
} from '@components/slice-ui/section-style';

import type { JSX } from 'react';

/**
 * Props for `LibraryChecklist`.
 */
export type LibraryChecklistProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

/** price: crossed out (the price on its own); sale: the real price shown beside it, when lower */
type Row = {
  title: string;
  subtitle: string;
  price: number | null;
  sale: number | null;
};

/** A number, or null when empty (also accepts numbers written as text) */
const num = (v: unknown): number | null =>
  v === null || v === undefined || v === '' || !Number.isFinite(Number(v))
    ? null
    : Number(v);

/** Crossed-out price and real price. The real price only shows when it's lower; with one price, it's the crossed-out one. */
const prices = (full: number | null, real: number | null) =>
  full !== null && real !== null && real < full
    ? { price: full, sale: real }
    : { price: full ?? real, sale: null };

/** Courses for the list: every published Course document, or the rows typed into the slice. */
async function courses(p: any): Promise<Row[]> {
  if (p.course_source === 'Course documents') {
    const docs = await createClient()
      .getAllByType('course' as any, {
        orderings: [
          { field: 'my.course.display_order', direction: 'asc' },
          { field: 'document.first_publication_date', direction: 'asc' },
        ],
      })
      .catch(() => []);
    // Left out: courses switched to "Hide From Library Checklists", and courses excluded in this slice
    const excluded = new Set(
      (Array.isArray(p.excluded_courses) ? p.excluded_courses : [])
        .map((c: any) =>
          isFilled.contentRelationship(c?.course) ? c.course.id : null
        )
        .filter(Boolean)
    );
    return docs
      .filter(
        (d: any) => d.data?.hide_from_library !== true && !excluded.has(d.id)
      )
      .map((d: any) => ({
        title: d.data?.title || 'Untitled course',
        subtitle: d.data?.meta_line || '',
        ...prices(num(d.data?.original_price), num(d.data?.current_price)),
      }));
  }
  return (Array.isArray(p.courses) ? p.courses : [])
    .filter((c: any) => c?.title)
    .map((c: any) => ({
      title: c.title,
      subtitle: c.subtitle || '',
      ...prices(num(c.price), num(c.sale_price)),
    }));
}

const SAMPLE: Row[] = [
  ['Open G Slide Guitar Mastery', 'Slide · Open G', 97],
  ['Open D Blues & Fingerstyle', 'Blues · Open D', 67],
  ['Delta Blues Essentials', 'Blues · Standard and open', 67],
  ['3-String Triad Fretboard Map', 'Fretboard · Theory you can play', 67],
  ['Ry Cooder Slide Grooves', 'Artist style · Slide', 67],
  ['Muddy Waters Open G Riffs', 'Artist style · Open G', 67],
  ['Acoustic Slide in Standard Tuning', 'Slide · Standard', 67],
  ['Travis Picking Patterns', 'Fingerstyle · Patterns', 47],
].map(([title, subtitle, price]) => ({
  title: title as string,
  subtitle: subtitle as string,
  price: price as number,
  sale: Math.round((price as number) * 0.7),
}));

/**
 * Component for "LibraryChecklist" Slices: what a membership includes. Header and a savings card
 * (courses bought one by one vs the membership price) beside the course list in two "sides",
 * then membership extras and what's not included.
 */
const LibraryChecklist = async ({
  slice,
}: LibraryChecklistProps): Promise<JSX.Element> => {
  const p = (slice?.primary || {}) as any;
  let rows = await courses(p);
  if (!rows.length && process.env.NODE_ENV !== 'production') rows = SAMPLE;

  const symbol = p.currency_symbol || '$';
  const money = (n: number) =>
    `${symbol}${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  const price = num(p.membership_price) ?? 197;
  const extras = (Array.isArray(p.extras) ? p.extras : []).filter(
    (e: any) => e?.title
  );
  // Crossed-out total: the course prices plus any extras' values, unless typed in by hand
  const extrasValue = extras.reduce(
    (sum: number, e: any) => sum + Math.max(0, num(e.value) ?? 0),
    0
  );
  const total =
    num(p.separate_total) ??
    rows.reduce((sum, r) => sum + (r.price || 0), 0) + extrasValue;
  const saving = total - price;

  const half = Math.ceil(rows.length / 2);
  const sides =
    rows.length > 3 && p.split_in_two !== false
      ? [rows.slice(0, half), rows.slice(half)]
      : [rows];
  const sideLabel = (i: number, from: number, to: number) =>
    (i === 0
      ? p.side_a_label || 'Side A - Courses {from}–{to}'
      : p.side_b_label || 'Side B - Courses {from}–{to}'
    )
      .replace('{from}', String(from).padStart(2, '0'))
      .replace('{to}', String(to).padStart(2, '0'));

  const notIncluded = (Array.isArray(p.not_included) ? p.not_included : [])
    .map((x: any) => x?.text)
    .filter(Boolean);
  const extraSides =
    extras.length > 3
      ? [
          extras.slice(0, Math.ceil(extras.length / 2)),
          extras.slice(Math.ceil(extras.length / 2)),
        ]
      : [extras];

  const c = {
    accent: p.accent_color || '#d85d18',
    card: p.card_bg_color || '#fbf9f5',
    border: p.card_border_color || '#e7dfd2',
    text: p.text_color || '#1c1917',
    muted: p.muted_color || '#78716c',
  };

  const check = (
    <span className="shrink-0" style={{ color: c.accent }}>
      <LineIcon name="check" className="w-5 h-5" />
    </span>
  );
  const list = (
    title: React.ReactNode,
    items: React.ReactNode[],
    key: number
  ) => (
    <div
      key={key}
      className="rounded-[14px] border px-4 sm:px-4 py-2"
      style={{ backgroundColor: c.card, borderColor: c.border }}
    >
      {title}
      <ul>{items}</ul>
    </div>
  );

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn(
        'w-full px-4 sm:px-6 lg:px-8 font-sans',
        sectionPaddingClass
      )}
      style={{
        backgroundColor: p.section_bg_color || '#ebe3d7',
        color: c.text,
        ...sectionPaddingStyle(p, 'Large'),
      }}
    >
      <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)] gap-10 lg:gap-16">
        {/* Header and savings */}
        <div className="lg:sticky lg:top-28 self-start">
          <SliceHeader
            primary={{ ...p, header_alignment: 'Left' }}
            fallbackBadge="The library"
            fallbackTitle="26 courses, one membership"
            highlight={c.accent}
            defaults={{
              badgeBg: '#ffffff',
              badgeText: '#d85d18',
              title: '#1c1917',
              description: '#78716c',
            }}
          />
          {p.show_savings !== false && (
            <div
              className="mt-8 rounded-[14px] border p-6"
              style={{ backgroundColor: c.card, borderColor: c.border }}
            >
              <p
                className="flex justify-between gap-4 text-[0.95rem]"
                style={{ color: c.muted }}
              >
                <span>
                  {(
                    p.separate_label ||
                    (extrasValue > 0 && num(p.separate_total) === null
                      ? '{count} courses + extras bought one by one'
                      : '{count} courses bought one by one')
                  ).replace('{count}', String(rows.length))}
                </span>
                <s>{money(total)}</s>
              </p>
              <p className="mt-3 flex justify-between gap-4 text-[0.95rem]">
                <span style={{ color: c.muted }}>
                  {p.membership_label || 'All-Access for a year'}
                </span>
                <span className="font-semibold">{money(price)}</span>
              </p>
              {saving > 0 && (
                <p
                  className="mt-5 pt-5 border-t flex justify-between items-baseline gap-4"
                  style={{ borderColor: c.border }}
                >
                  <span style={{ color: c.muted }}>
                    {p.savings_label || 'You save'}
                  </span>
                  <span
                    className="text-[1.5rem] sm:text-[1.625rem] font-medium"
                    style={{ color: c.accent }}
                  >
                    {money(saving)}{' '}
                    {total > 0 && `(${Math.round((saving / total) * 100)}%)`}
                  </span>
                </p>
              )}
              {p.button_label && (
                <PrismicNextLink
                  field={
                    isFilled.link(p.button_link)
                      ? p.button_link
                      : { link_type: 'Web', url: '#' }
                  }
                  className="slice-custom-btn mt-5 flex items-center justify-center w-full min-h-[48px] rounded-md border text-[0.95rem] font-medium"
                  style={
                    {
                      '--btn-bg': c.accent,
                      '--btn-text': '#fff',
                      '--btn-border': c.accent,
                      '--btn-hover-bg': p.accent_hover_color || '#b94c10',
                      '--btn-hover-text': '#fff',
                      '--btn-hover-border': p.accent_hover_color || '#b94c10',
                    } as React.CSSProperties
                  }
                >
                  {p.button_label}
                </PrismicNextLink>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0">
          {/* Courses */}
          <div
            className={cn(
              'grid grid-cols-1 gap-6',
              sides.length > 1 && 'md:grid-cols-2'
            )}
          >
            {sides.map((side, si) => {
              const start = si === 0 ? 1 : half + 1;
              return list(
                <p
                  className="flex items-center gap-2 px-0 sm:px-1 pt-4 pb-2 text-[0.875rem]"
                  style={{ color: c.accent }}
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                  >
                    <circle
                      cx="8"
                      cy="8"
                      r="6.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <circle cx="8" cy="8" r="2.5" fill="currentColor" />
                  </svg>
                  {sides.length > 1
                    ? sideLabel(si, start, start + side.length - 1)
                    : p.single_label || 'The courses'}
                </p>,
                side.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 sm:gap-4 py-3.5 border-b"
                    style={{ borderColor: c.border }}
                  >
                    <span
                      className="w-6 shrink-0 text-[0.8125rem] tabular-nums"
                      style={{ color: c.muted }}
                    >
                      {String(start + i).padStart(2, '0')}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[1rem] font-medium leading-snug">
                        {r.title}
                      </span>
                      {r.subtitle && (
                        <span
                          className="block text-[0.75rem] mt-0.5"
                          style={{ color: c.muted }}
                        >
                          {r.subtitle}
                        </span>
                      )}
                    </span>
                    {p.show_prices !== false && r.price !== null && (
                      <span className="shrink-0 flex items-baseline gap-2 tabular-nums">
                        <s
                          className="text-[0.875rem]"
                          style={{ color: c.muted }}
                        >
                          {money(r.price)}
                        </s>
                        {p.show_real_prices !== false && r.sale !== null && (
                          <span
                            className="text-[0.9375rem] font-semibold"
                            style={{ color: p.real_price_color || c.text }}
                          >
                            {r.sale === 0
                              ? p.free_label || 'Free'
                              : money(r.sale)}
                          </span>
                        )}
                      </span>
                    )}
                    {p.show_prices === false &&
                      (r.price !== null || r.sale !== null) && (
                        <span className="shrink-0 flex items-baseline gap-2 tabular-nums">
                          {r.price === 0
                            ? p.free_label || 'Free'
                            : money(r.price || r.sale || 0)}
                        </span>
                      )}
                    {check}
                  </li>
                )),
                si
              );
            })}
          </div>

          {/* Extras */}
          {extras.length > 0 && (
            <>
              <h3
                className="mt-12 mb-5 text-[1.5rem] sm:text-[1.75rem] tracking-[-0.01em] font-normal"
                style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}
              >
                {p.extras_title || 'Membership extras'}
              </h3>
              <div
                className={cn(
                  'grid grid-cols-1 gap-6',
                  extraSides.length > 1 && 'md:grid-cols-2'
                )}
              >
                {extraSides.map((side, si) =>
                  list(
                    null,
                    side.map((e: any, i: number) => (
                      <li
                        key={i}
                        className="flex items-center gap-4 py-3.5 border-b last:border-b-0"
                        style={{ borderColor: c.border }}
                      >
                        <span className="shrink-0" style={{ color: c.accent }}>
                          <LineIcon
                            name={e.icon || 'star'}
                            className="w-5 h-5"
                          />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[1rem] font-medium leading-snug">
                            {e.title}
                          </span>
                          {e.subtitle && (
                            <span
                              className="block text-[0.75rem] mt-0.5"
                              style={{ color: c.muted }}
                            >
                              {e.subtitle}
                            </span>
                          )}
                        </span>
                        {(num(e.value) ?? 0) > 0 && (
                          <span className="shrink-0 tabular-nums">
                            {p.show_prices !== false ? (
                              <s
                                className="text-[0.875rem]"
                                style={{ color: c.muted }}
                              >
                                {money(num(e.value)!)}
                              </s>
                            ) : (
                              money(num(e.value)!)
                            )}
                          </span>
                        )}
                        {check}
                      </li>
                    )),
                    si
                  )
                )}
              </div>
            </>
          )}

          {notIncluded.length > 0 && (
            <p
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[1rem]"
              style={{ color: c.muted }}
            >
              <span className="text-[0.875rem]">
                {p.not_included_label || 'Not included'}
              </span>
              {notIncluded.map((t: string, i: number) => (
                <span key={i} className="flex items-center gap-2">
                  <LineIcon name="x" className="w-4 h-4" />
                  {t}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default LibraryChecklist;
