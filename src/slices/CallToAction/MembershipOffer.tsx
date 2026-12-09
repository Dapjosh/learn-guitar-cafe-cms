import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextImage, PrismicNextLink } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { LineIcon } from '@components/slice-ui/line-icons';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';

const DEFAULT_INCLUDES = ['All 26 courses with TABs and backing tracks', 'Every new course, added at no extra cost', 'Monthly live Q&A with Paul on Zoom', 'Replay vault and member forum', 'Interactive fretboard tools'];
const DEFAULT_NOTES: [string, string][] = [
  ['Lock', 'Secure checkout by ThriveCart'],
  ['Calendar', 'Cancel anytime in one click'],
];

/**
 * "Membership Offer" Call To Action: header and a testimonial on one side, and an offer card
 * (what's included, total, price, two buttons, small notes) on the other.
 */
export const MembershipOffer = ({ slice }: { slice: any }) => {
  const p = (slice?.primary || {}) as any;
  const accent = p.accent_color || '#d85d18';
  const includes: string[] = (Array.isArray(p.includes) ? p.includes : []).map((x: any) => x?.text).filter(Boolean);
  const notes: [string, string][] = (Array.isArray(p.notes) ? p.notes : []).filter((x: any) => x?.text).map((x: any) => [x.icon, x.text]);
  const priceFont = resolveFontFamily(p.price_font, 'Fraunces');
  const rating = Math.min(Math.max(Math.round(Number(p.rating ?? 5)), 0), 5);
  const quote = p.quote ?? '“Having every course in one place is great value. I jump between open D and slide depending on my mood.”';

  const button = (link: any, label: string, filled: boolean) =>
    label ? (
      <PrismicNextLink
        field={isFilled.link(link) ? link : { link_type: 'Web', url: '#' }}
        className="slice-custom-btn flex items-center justify-center w-full min-h-[48px] px-5 rounded-md border text-[0.95rem] font-medium"
        style={
          {
            '--btn-bg': filled ? accent : 'transparent',
            '--btn-text': filled ? '#ffffff' : p.card_text_color || '#1c1917',
            '--btn-border': filled ? accent : p.card_text_color || '#1c1917',
            '--btn-hover-bg': filled ? p.accent_hover_color || '#b94c10' : p.card_text_color || '#1c1917',
            '--btn-hover-text': filled ? '#ffffff' : p.card_bg_color || '#fbf9f5',
            '--btn-hover-border': filled ? p.accent_hover_color || '#b94c10' : p.card_text_color || '#1c1917',
          } as React.CSSProperties
        }
      >
        {label}
      </PrismicNextLink>
    ) : null;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('w-full px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: p.section_bg_color || '#f3efe6', ...sectionPaddingStyle(p, 'Large') }}
    >
      <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_520px] gap-10 lg:gap-24 items-center">
        <div>
          <SliceHeader
            primary={{ ...p, header_alignment: 'Left' }}
            fallbackBadge="Ready when you are"
            fallbackTitle="Start with every course today"
            highlight={accent}
            defaults={{ badgeBg: '#ffffff', badgeText: '#d85d18', title: '#1c1917', description: '#78716c' }}
          />
          {p.show_testimonial !== false && quote && (
            <figure className="mt-10 rounded-[12px] border p-6 sm:p-8" style={{ backgroundColor: p.testimonial_bg_color || '#ebe3d7', borderColor: p.testimonial_border_color || 'transparent' }}>
              {rating > 0 && (
                <p className="flex gap-1.5 mb-4" aria-label={`${rating} out of 5 stars`} style={{ color: p.star_color || '#d99a2b' }}>
                  {Array.from({ length: rating }, (_, i) => (
                    <svg key={i} viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true">
                      <path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" />
                    </svg>
                  ))}
                </p>
              )}
              <blockquote className="text-[1.125rem] sm:text-[1.375rem] leading-snug" style={{ color: p.quote_color || '#1c1917' }}>
                {quote}
              </blockquote>
              {(p.author || isFilled.image(p.author_image)) && (
                <figcaption className="mt-5 flex items-center gap-3">
                  {isFilled.image(p.author_image) && (
                    <span className="relative w-12 h-12 rounded-full overflow-hidden shrink-0">
                      <PrismicNextImage field={p.author_image} fill sizes="48px" className="object-cover" alt="" />
                    </span>
                  )}
                  <span className="leading-tight">
                    <span className="block font-semibold" style={{ color: p.quote_color || '#1c1917' }}>
                      {p.author}
                    </span>
                    {p.author_location && (
                      <span className="block mt-1 text-sm" style={{ color: p.description_color || '#78716c' }}>
                        {p.author_location}
                      </span>
                    )}
                  </span>
                </figcaption>
              )}
            </figure>
          )}
        </div>

        <div className="rounded-[16px] border p-6 sm:p-8 shadow-[0_30px_60px_-40px_rgba(28,25,23,0.35)]" style={{ backgroundColor: p.card_bg_color || '#fbf9f5', borderColor: p.card_border_color || '#e7dfd2', color: p.card_text_color || '#1c1917' }}>
          <p className="text-[1.375rem] sm:text-[1.625rem] tracking-[-0.01em]">{p.card_title || 'Your membership'}</p>
          <ul className="mt-5 flex flex-col gap-3">
            {(includes.length ? includes : DEFAULT_INCLUDES).map((item, i) => (
              <li key={i} className="flex gap-3 items-start text-[1rem] leading-snug">
                <span className="shrink-0" style={{ color: accent }}>
                  <LineIcon name="tick" className="w-5 h-5" strokeWidth={1.8} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-6 pt-6 border-t flex flex-wrap items-end justify-between gap-3" style={{ borderColor: p.card_border_color || '#e7dfd2' }}>
            <div>
              <p className="font-semibold">{p.total_label || 'Total today'}</p>
              {(p.total_note ?? 'About $16 a month, billed yearly') && (
                <p className="text-[0.8125rem]" style={{ color: p.description_color || '#78716c' }}>
                  {p.total_note ?? 'About $16 a month, billed yearly'}
                </p>
              )}
            </div>
            <p className={cn(priceFont.className, 'text-[2.5rem] sm:text-[3rem] leading-none tracking-[-0.02em]')} style={{ fontFamily: priceFont.fontFamily }}>
              {p.price || '$197'}
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            {button(p.primary_link, p.primary_label || 'Join All-Access', true)}
            {button(p.secondary_link, p.secondary_label ?? 'Browse single courses', false)}
          </div>
          <ul className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[0.875rem]" style={{ color: p.description_color || '#78716c' }}>
            {(notes.length ? notes : DEFAULT_NOTES).map(([icon, text], i) => (
              <li key={i} className="flex items-center gap-2">
                <span style={{ color: accent }}>
                  <LineIcon name={icon || 'check'} className="w-4 h-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default MembershipOffer;
