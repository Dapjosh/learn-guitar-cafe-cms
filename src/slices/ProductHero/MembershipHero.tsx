import React from 'react';
import { isFilled } from '@prismicio/client';
import { cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { ButtonRow } from '@components/slice-ui/ButtonRow';
import { LineIcon } from '@components/slice-ui/line-icons';
import { vinylBackground } from '@components/slice-ui/RingPortrait';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { urlFromField } from '@components/media/media-utils';
import { HeroVideo } from './HeroVideo';

const DEFAULT_FEATURES: [string, string][] = [
  ['Infinity', 'New courses included'],
  ['Calendar', 'Cancel anytime in one click'],
  ['Lock', 'Secure checkout'],
];

/**
 * "Membership Hero" ProductHero: dark split hero. Two-tone title (bold or italic words take the
 * accent), intro, stacked buttons and a row of small features; a video with record grooves and a
 * vinyl record on the other side.
 */
export const MembershipHero = ({ slice }: { slice: any }) => {
  const p = (slice?.primary || {}) as any;
  const accent = p.accent_color || '#e07b39';
  const features: [string, string][] = (Array.isArray(p.features) ? p.features : []).filter((f: any) => f?.text).map((f: any) => [f.icon, f.text]);
  const videoRight = p.media_position !== 'Left';
  const ring = p.ring_color || 'rgba(216, 93, 24, 0.7)';

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('relative w-full overflow-hidden px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ backgroundColor: p.hero_bg_color || '#1c1917', ...sectionPaddingStyle(p, 'Large') }}
    >
      <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center gap-12 lg:gap-16">
        <div className={cn('relative z-10', videoRight ? 'lg:order-1' : 'lg:order-2')}>
          <SliceHeader
            primary={{ ...p, header_alignment: 'Left' }}
            fallbackBadge="All-Access membership"
            fallbackTitle="Every course I’ve made, all in one place"
            highlight={accent}
            defaults={{ badgeBg: 'rgba(216, 93, 24, 0.16)', badgeText: '#e07b39', title: '#f3efe6', description: '#a8a29e', titleSize: 'Extra Large' }}
          />
          <ButtonRow
            className="mt-8 flex-col items-stretch sm:w-fit sm:min-w-[280px]"
            buttons={p.buttons}
            font={p.button_font}
            radius={p.button_radius}
            colors={{
              filledBg: p.button_bg_color || '#d85d18',
              filledText: p.button_text_color || '#ffffff',
              filledHoverBg: p.button_hover_bg_color || '#b94c10',
              filledHoverText: '#ffffff',
              outlineColor: p.outline_button_color || '#f3efe6',
              outlineHoverBg: p.outline_button_color || '#f3efe6',
              outlineHoverText: '#1c1917',
            }}
          />
          <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-[0.9375rem]" style={{ color: p.features_text_color || '#a8a29e' }}>
            {(features.length ? features : DEFAULT_FEATURES).map(([icon, text], i) => (
              <li key={i} className="flex items-center gap-2">
                <span style={{ color: accent }}>
                  <LineIcon name={icon || 'check'} className="w-5 h-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className={cn('relative', videoRight ? 'lg:order-2' : 'lg:order-1')}>
          {p.show_vinyl !== false && (
            <div
              aria-hidden="true"
              className={cn('absolute top-1/2 -translate-y-1/2 w-[62%] aspect-[1/1] rounded-full pointer-events-none', videoRight ? 'right-[-8%] sm:right-[-12%]' : 'left-[-8%] sm:left-[-12%]')}
              style={{ background: vinylBackground(p.vinyl_color || '#0f0d0c', ring), boxShadow: '0 0 0 1px rgba(255,255,255,0.05)' }}
            />
          )}
          <div className={cn('relative z-10', p.show_vinyl !== false && (videoRight ? 'mr-[6%]' : 'ml-[6%]'))}>
            <HeroVideo
              url={urlFromField(p.video_url)}
              poster={isFilled.image(p.poster_image) ? p.poster_image.url : null}
              posterAlt={p.poster_image?.alt || ''}
              label={p.video_label ?? 'Inside the All-Access library'}
              playBg="rgba(255, 255, 255, 0.85)"
              playIcon="#1c1917"
              labelColor="#ffffff"
              aspectClass="aspect-[16/9]"
              radiusClass="rounded-[12px]"
              borderColor="rgba(255, 255, 255, 0.08)"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default MembershipHero;
