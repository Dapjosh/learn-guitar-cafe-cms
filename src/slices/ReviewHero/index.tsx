import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { resolveHeadingTypography, cn } from '@lgc_cms/util';
import { BadgePill } from '../ContentImageSlice/shared';
import { LineIcon } from '@components/slice-ui/line-icons';
import { vinylBackground } from '@components/slice-ui/RingPortrait';
import {
  sectionPaddingClass,
  sectionPaddingStyle,
} from '@components/slice-ui/section-style';
import { urlFromField } from '@components/media/media-utils';
import { HeroVideo } from '../ProductHero/HeroVideo';
import { PrismicNextImage } from '@prismicio/next';
import { RetroFontLink, isRetro } from '@components/slice-ui/retro-heading';

import type { JSX } from 'react';

/**
 * Props for `ReviewHero`.
 */
export type ReviewHeroProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const DEFAULT_POINTS: [string, string][] = [
  ['Clock', 'Takes about 30 seconds'],
  ['Phone', 'A phone or webcam is all you need'],
  ['Lock', 'Shown on learnguitarcafe.com only, never on social media'],
];

/**
 * Component for "ReviewHero" Slices: badge, two-tone title (bold or italic words take the accent
 * colour), intro, icon checklist, and a video (or image) with a vinyl record behind it.
 */
const ReviewHero = ({ slice }: ReviewHeroProps): JSX.Element => {
  const p = (slice?.primary || {}) as any;
  const accent = p.accent_color || '#d85d18';
  const points: [string, string][] = (Array.isArray(p.points) ? p.points : [])
    .filter((x: any) => x?.text)
    .map((x: any) => [x.icon, x.text]);
  const shown = points.length ? points : DEFAULT_POINTS;
  const imageRight = p.media_position !== 'Left';
  const titleTypo = resolveHeadingTypography({
    size: p.title_size,
    font: p.title_font,
    color: p.title_color,
    fallbackFont: 'Bebas Neue',
    fallbackSize: 'Extra Large',
    fallbackColor: '#1c1917',
  });
  // "Retro (Fraunces Black)": the chunky Guitar Vision headline font
  const retroTitle = !!p.title_font && isRetro(p.title_font);
  if (retroTitle) {
    titleTypo.className = titleTypo.className.replace(/\bfont-\S+/g, '');
    titleTypo.style = { color: titleTypo.style.color };
  }
  const titleClass = cn(
    titleTypo.className,
    'uppercase leading-[0.98]',
    retroTitle ? 'lgc-retro-h--retro' : 'tracking-tight'
  );
  const videoUrl = urlFromField(p.video_url);
  const staticImage = !videoUrl && isFilled.image(p.image) ? p.image : null;
  const highlight = ({ children }: any) => (
    <span style={{ color: accent }}>{children}</span>
  );
  const poster = isFilled.image(p.poster_image) ? p.poster_image.url : null;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn(
        'w-full overflow-hidden px-4 sm:px-6 lg:px-8 font-sans',
        sectionPaddingClass
      )}
      style={{
        backgroundColor: p.section_bg_color || '#f3efe6',
        ...sectionPaddingStyle(p, 'Large'),
      }}
    >
      {retroTitle && <RetroFontLink />}
      <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center gap-12 lg:gap-16">
        <div
          className={cn('order-1', imageRight ? 'lg:order-1' : 'lg:order-2')}
        >
          <BadgePill
            text={p.badge_text || 'Share your story'}
            icon={p.badge_icon}
            preset={p.badge_icon_preset}
            bg={p.badge_bg_color || '#ffffff'}
            textColor={p.badge_text_color || accent}
            className="mb-5 sm:mb-6"
          />
          {isFilled.richText(p.title) ? (
            <PrismicRichText
              field={p.title}
              components={{
                heading1: ({ children }: any) => (
                  <h1 className={titleClass} style={titleTypo.style}>
                    {children}
                  </h1>
                ),
                heading2: ({ children }: any) => (
                  <h2 className={titleClass} style={titleTypo.style}>
                    {children}
                  </h2>
                ),
                strong: highlight,
                em: highlight,
              }}
            />
          ) : (
            <h1 className={titleClass} style={titleTypo.style}>
              Tell other players how{' '}
              <span style={{ color: accent }}>the lessons went</span>
            </h1>
          )}
          <div
            className="mt-6 max-w-xl text-[1rem] sm:text-[1.125rem] leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0"
            style={{ color: p.description_color || '#78716c' }}
          >
            {isFilled.richText(p.description) ? (
              <PrismicRichText field={p.description} />
            ) : (
              <p>
                A short video from you helps someone who is stuck where you were
                decide if Paul’s lessons are right for them. No guitar needed,
                just you talking.
              </p>
            )}
          </div>
          <ul className="mt-6 flex flex-col gap-3">
            {shown.map(([icon, text], i) => (
              <li
                key={i}
                className="flex items-start gap-3 text-[1rem] leading-snug"
                style={{ color: p.points_text_color || '#1c1917' }}
              >
                <span className="shrink-0" style={{ color: accent }}>
                  <LineIcon name={icon || 'check'} />
                </span>
                <span className="pt-[1px]">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className={cn(
            'order-2 relative',
            imageRight ? 'lg:order-2' : 'lg:order-1'
          )}
        >
          {p.show_vinyl !== false && (
            <div
              aria-hidden="true"
              className={cn(
                'absolute top-1/2 -translate-y-1/2 w-[64%] aspect-[1/1] rounded-full pointer-events-none',
                imageRight
                  ? 'right-[-6%] sm:right-[-10%]'
                  : 'left-[-6%] sm:left-[-10%]'
              )}
              style={{
                background: vinylBackground(
                  p.vinyl_color || '#1c1917',
                  p.vinyl_groove_color || 'rgba(216, 93, 24, 0.55)'
                ),
              }}
            />
          )}
          <div
            className={cn(
              'relative z-10',
              p.show_vinyl !== false && (imageRight ? 'mr-[8%]' : 'ml-[8%]')
            )}
          >
            {staticImage ? (
              <div className="lgc-rh__image">
                <PrismicNextImage field={staticImage} sizes="(max-width: 991px) 92vw, 600px" className="block w-full h-auto" priority fallbackAlt="" />
              </div>
            ) : !videoUrl ? (
              // No video and no image yet: an empty image slot instead of a black box
              <div className="lgc-rh__image lgc-rh__image--empty" aria-hidden="true">
                <LineIcon name="camera" className="w-10 h-10" />
              </div>
            ) : (
            <HeroVideo
              url={videoUrl}
              poster={poster}
              posterAlt={p.poster_image?.alt || ''}
              label={p.video_label ?? ''}
              playBg="rgba(255, 255, 255, 0.18)"
              playIcon="#ffffff"
              labelColor="#ffffff"
              aspectClass="aspect-[16/9]"
              radiusClass="rounded-[12px]"
              borderColor="rgba(28, 25, 23, 0.1)"
            />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReviewHero;
