import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextImage } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { ButtonRow } from '@components/slice-ui/ButtonRow';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.5 12.3l2.4 2.4 4.6-5" />
  </svg>
);

const radii: Record<string, string> = { none: 'rounded-none', small: 'rounded-[8px]', medium: 'rounded-[14px]', large: 'rounded-[24px]' };

/**
 * "Image Panel with Price" ProductHero: product image on a soft panel beside the badge,
 * title, intro, checklist, price and buttons. Light by default (e.g. a TAB book).
 */
export const ImagePanel = ({ slice }: { slice: any }) => {
  const primary = (slice?.primary || {}) as any;
  const imageRight = primary.image_position === 'Right';
  const checklist = (Array.isArray(primary.checklist) ? primary.checklist : []).map((i: any) => i?.text).filter(Boolean) as string[];
  const priceFont = resolveFontFamily(primary.price_font, 'Fraunces');

  const c = {
    bg: primary.section_bg_color || '#f3efe6',
    panel: primary.panel_bg_color || '#ebe3d7',
    listText: primary.checklist_text_color || '#1c1917',
    checkBg: primary.check_bg_color || 'rgba(216, 93, 24, 0.14)',
    check: primary.check_color || '#d85d18',
    price: primary.price_color || '#1c1917',
    priceNote: primary.price_note_color || '#78716c',
  };

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('w-full px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: c.bg, ...sectionPaddingStyle(primary, 'Large') }}
    >
      <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center gap-10 lg:gap-16">
        {/* Image panel */}
        <div className={cn('order-2', imageRight ? 'lg:order-2' : 'lg:order-1')}>
          <div
            className={cn('relative w-full aspect-[1/1] overflow-hidden', radii[String(primary.panel_radius || 'Medium').toLowerCase()] || radii.medium)}
            style={{ backgroundColor: c.panel }}
          >
            {isFilled.image(primary.product_image) ? (
              <PrismicNextImage
                field={primary.product_image}
                fill
                sizes="(max-width: 992px) 92vw, 600px"
                className={cn(primary.image_fit === 'Cover' ? 'object-cover' : 'object-contain p-[7%]', 'drop-shadow-[0_24px_30px_rgba(28,25,23,0.25)]')}
                priority
                fallbackAlt=""
              />
            ) : (
              <div className="absolute inset-[14%] rounded-[6px] bg-[#d9c7ab] shadow-[0_24px_40px_rgba(28,25,23,0.25)]" aria-hidden="true" />
            )}
          </div>
        </div>

        {/* Text */}
        <div className={cn('order-1', imageRight ? 'lg:order-1' : 'lg:order-2')}>
          <SliceHeader
            primary={{ ...primary, header_alignment: 'Left' }}
            fallbackBadge="Instant digital download"
            fallbackTitle="The complete TAB book"
            defaults={{ badgeBg: '#ffffff', badgeText: '#d85d18', title: '#1c1917', description: '#78716c', titleSize: 'Extra Large' }}
          />
          {checklist.length > 0 && (
            <ul className="mt-6 sm:mt-7 flex flex-col gap-3">
              {checklist.map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-[1px] w-7 h-7 shrink-0 rounded-md flex items-center justify-center" style={{ backgroundColor: c.checkBg, color: c.check }}>
                    <CheckIcon />
                  </span>
                  <span className="text-[1rem] sm:text-[1.0625rem] leading-snug pt-[3px]" style={{ color: c.listText }}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {primary.price && (
            <p className="mt-7 sm:mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                className={cn(priceFont.className, 'text-[2.75rem] sm:text-[3.5rem] leading-none tracking-[-0.02em]')}
                style={{ fontFamily: priceFont.fontFamily, color: c.price }}
              >
                {primary.price}
              </span>
              {primary.compare_at_price && (
                <span className="text-[1.25rem] line-through" style={{ color: c.priceNote }}>
                  {primary.compare_at_price}
                </span>
              )}
              {primary.price_note && (
                <span className="text-[1rem]" style={{ color: c.priceNote }}>
                  {primary.price_note}
                </span>
              )}
            </p>
          )}
          <ButtonRow
            className="mt-7 sm:mt-8"
            buttons={primary.buttons}
            font={primary.button_font}
            radius={primary.button_radius}
            colors={{
              filledBg: primary.button_bg_color || '#d85d18',
              filledText: primary.button_text_color || '#ffffff',
              filledHoverBg: primary.button_hover_bg_color || '#b94c10',
              filledHoverText: primary.button_hover_text_color || '#ffffff',
              outlineColor: primary.outline_button_color || '#1c1917',
              outlineHoverBg: primary.outline_button_hover_bg_color || '#1c1917',
              outlineHoverText: primary.outline_button_hover_text_color || '#f3efe6',
            }}
          />
        </div>
      </div>
    </section>
  );
};

export default ImagePanel;
