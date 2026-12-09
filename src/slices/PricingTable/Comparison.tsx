import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextLink } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { LineIcon } from '@components/slice-ui/line-icons';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';

type Feature = { text: string; included: boolean };
type Plan = {
  name: string;
  price: string;
  suffix: string;
  note: string;
  struck: string;
  badge: string;
  features: Feature[];
  buttonLabel: string;
  buttonLink: any;
  dark: boolean;
};

const DEFAULT_A: Feature[] = [
  ['Lessons, TABs and backing tracks for one course', true],
  ['Keep that course for good', true],
  ['The other 25 courses', false],
  ['New courses as they launch', false],
  ['Monthly live Q&A with Paul', false],
  ['Replay vault and member forum', false],
].map(([text, included]) => ({ text: text as string, included: included as boolean }));
const DEFAULT_B: Feature[] = [
  'Lessons, TABs and backing tracks for all 26 courses',
  'Every new course, added at no extra cost',
  'Monthly live Q&A with Paul on Zoom',
  'Replay vault and member forum',
  'Interactive fretboard tools',
  'Cancel anytime in one click',
].map((text) => ({ text, included: true }));

const features = (rows: any, fallback: Feature[]): Feature[] => {
  const list = (Array.isArray(rows) ? rows : []).filter((r: any) => r?.text).map((r: any) => ({ text: r.text, included: r.included !== false }));
  return list.length ? list : fallback;
};

/**
 * "Comparison" PricingTable: centred header and two plan cards side by side (e.g. single courses vs
 * All-Access), each with a price, a note (with an optional crossed-out value), ticked or crossed-out
 * features and a button. Either card can use the dark style; the dark one can carry a badge.
 */
export const Comparison = ({ slice }: { slice: any }) => {
  const p = (slice?.primary || {}) as any;
  const accent = p.accent_color || '#d85d18';
  const priceFont = resolveFontFamily(p.price_font, 'Fraunces');

  const plans: Plan[] = [
    {
      name: p.plan_a_name || 'Single courses',
      price: p.plan_a_price || '$47–97',
      suffix: p.plan_a_suffix ?? 'per course',
      note: p.plan_a_note ?? 'Buy one course and keep it. A good fit if you only want one tuning',
      struck: p.plan_a_struck || '',
      badge: p.plan_a_badge || '',
      features: features(p.plan_a_features, DEFAULT_A),
      buttonLabel: p.plan_a_button_label ?? 'Browse single courses',
      buttonLink: p.plan_a_button_link,
      dark: p.plan_a_style === 'Dark',
    },
    {
      name: p.plan_b_name || 'All-Access membership',
      price: p.plan_b_price || '$197',
      suffix: p.plan_b_suffix ?? 'per year',
      note: p.plan_b_note ?? 'Total value {struck}. About $16 a month, billed once a year',
      struck: p.plan_b_struck ?? '$1,562',
      badge: p.plan_b_badge ?? 'Best value',
      features: features(p.plan_b_features, DEFAULT_B),
      buttonLabel: p.plan_b_button_label ?? 'Join All-Access for $197 a year',
      buttonLink: p.plan_b_button_link,
      dark: (p.plan_b_style || 'Dark') === 'Dark',
    },
  ];

  const card = (plan: Plan, i: number) => {
    const t = plan.dark
      ? { bg: p.dark_card_bg_color || '#2a2421', border: p.dark_card_border_color || accent, text: '#f3efe6', muted: '#a8a29e', rule: 'rgba(255,255,255,0.1)' }
      : { bg: p.card_bg_color || '#fbf9f5', border: p.card_border_color || '#e7dfd2', text: p.text_color || '#1c1917', muted: p.muted_color || '#78716c', rule: p.card_border_color || '#e7dfd2' };
    // "{struck}" in the note becomes the crossed-out value, e.g. "Total value $1,562."
    const [before, after] = plan.note.includes('{struck}') ? plan.note.split('{struck}') : [plan.note, ''];
    const filled = plan.dark;

    return (
      <div key={i} className="flex flex-col rounded-[16px] border p-6 sm:p-8" style={{ backgroundColor: t.bg, borderColor: t.border, color: t.text }}>
        <div className="flex items-start justify-between gap-4">
          <p className="text-[1.375rem] sm:text-[1.625rem] tracking-[-0.01em] leading-tight">{plan.name}</p>
          {plan.badge && (
            <span className="shrink-0 rounded-full px-3 py-1 text-[0.875rem]" style={{ backgroundColor: plan.dark ? '#f3efe6' : p.badge_bg_color || '#fbe3d4', color: plan.dark ? '#1c1917' : accent }}>
              {plan.badge}
            </span>
          )}
        </div>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5">
          <span className={cn(priceFont.className, 'text-[3rem] sm:text-[3.75rem] leading-none tracking-[-0.03em]')} style={{ fontFamily: priceFont.fontFamily }}>
            {plan.price}
          </span>
          {plan.suffix && (
            <span className="text-[1rem]" style={{ color: t.muted }}>
              {plan.suffix}
            </span>
          )}
        </p>
        {plan.note && (
          <p className="mt-5 text-[0.875rem] leading-relaxed" style={{ color: t.muted }}>
            {before}
            {plan.struck && after !== undefined && plan.note.includes('{struck}') && <s>{plan.struck}</s>}
            {after}
          </p>
        )}
        <ul className="mt-6 pt-6 border-t flex flex-col gap-3.5 flex-1" style={{ borderColor: t.rule }}>
          {plan.features.map((f, j) => (
            <li key={j} className="flex items-start gap-3 text-[1rem] leading-snug" style={{ color: f.included ? t.text : t.muted }}>
              <span className="shrink-0" style={{ color: f.included ? accent : t.muted }}>
                <LineIcon name={f.included ? 'tick' : 'x'} className="w-5 h-5" strokeWidth={1.6} />
              </span>
              <span>
                {f.text}
                {!f.included && <span className="lgc-visually-hidden"> (not included)</span>}
              </span>
            </li>
          ))}
        </ul>
        {plan.buttonLabel && (
          <PrismicNextLink
            field={isFilled.link(plan.buttonLink) ? plan.buttonLink : { link_type: 'Web', url: '#' }}
            className="slice-custom-btn mt-8 flex items-center justify-center gap-2 w-full min-h-[48px] px-5 rounded-md border text-[0.95rem] font-medium"
            style={
              {
                '--btn-bg': filled ? accent : 'transparent',
                '--btn-text': filled ? '#ffffff' : t.text,
                '--btn-border': filled ? accent : t.text,
                '--btn-hover-bg': filled ? p.accent_hover_color || '#b94c10' : t.text,
                '--btn-hover-text': filled ? '#ffffff' : t.bg,
                '--btn-hover-border': filled ? p.accent_hover_color || '#b94c10' : t.text,
              } as React.CSSProperties
            }
          >
            {plan.buttonLabel}
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14m-5-5 5 5-5 5" />
            </svg>
          </PrismicNextLink>
        )}
      </div>
    );
  };

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn('w-full px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: p.section_bg_color || '#f3efe6', ...sectionPaddingStyle(p, 'Large') }}
    >
      <div className="max-w-[1224px] mx-auto">
        <SliceHeader
          primary={p}
          fallbackBadge="Pricing"
          fallbackTitle="Pay for one course, or get them all"
          highlight={accent}
          defaults={{ badgeBg: '#ffffff', badgeText: '#d85d18', title: '#1c1917', description: '#78716c' }}
          className="mb-10 sm:mb-12"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">{plans.map(card)}</div>
        {(p.footnote ?? 'Prices in US dollars. Checkout is handled securely by ThriveCart') && (
          <p className="mt-10 text-center text-[0.875rem]" style={{ color: p.muted_color || '#a8a29e' }}>
            {p.footnote ?? 'Prices in US dollars. Checkout is handled securely by ThriveCart'}
          </p>
        )}
      </div>
    </section>
  );
};

export default Comparison;
