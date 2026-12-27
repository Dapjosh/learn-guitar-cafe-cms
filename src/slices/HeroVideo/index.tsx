import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { PrismicNextImage } from '@prismicio/next';
import { cn } from '@lgc_cms/util';
import { embedUrl, parseVideoSource, urlFromField } from '@components/media/media-utils';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { RetroFontLink, keepHyphenatedWords, retroHeading } from '@components/slice-ui/retro-heading';

import type { JSX } from 'react';

/**
 * Props for `HeroVideo`.
 */
export type HeroVideoProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const SHAPES: Record<string, string> = { classic: 'lgc-hv__video--4x3', vertical: 'lgc-hv__video--9x16' };

/** Player address. A Bunny embed link keeps its own settings; other links get the standard player. */
function playerSrc(url: string, video: NonNullable<ReturnType<typeof parseVideoSource>>) {
  if (video.provider === 'bunny' && /mediadelivery\.net\/embed\//i.test(url)) return url;
  return embedUrl(video) || '';
}

/**
 * Component for "HeroVideo" Slices: a centred dark hero with an optional logo, a retro headline,
 * a subheadline, a video in a rounded frame, a small line under it, and retro stripes along the
 * bottom.
 */
const HeroVideo = ({ slice, index }: HeroVideoProps): JSX.Element => {
  const p = (slice?.primary || {}) as any;
  const url = urlFromField(p.video_embed);
  const video = url ? parseVideoSource(url) : null;
  const shape = SHAPES[String(p.video_shape || '').toLowerCase().split(' ')[0]] || '';
  const logoWidth = typeof p.logo_width === 'number' && p.logo_width > 0 ? Math.min(p.logo_width, 600) : 220;
  const head = retroHeading({
    font: p.headline_font,
    size: p.headline_size,
    color: p.headline_color || '#f3efe6',
    shadow: p.headline_shadow_color || '#d85d18',
    fallbackSize: 'Large',
  });
  const videoTitle = p.video_title || p.headline || 'Video';
  // The first slice on the page carries the page's main heading
  const Heading = index === 0 ? 'h1' : 'h2';

  const style = {
    ...sectionPaddingStyle(p, 'Large'),
    '--hv-bg': p.section_bg_color || '#1c1917',
    '--hv-text': p.text_color || '#e7e0d4',
    '--hv-caption': p.caption_color || '#a8a29e',
    '--hv-border': p.video_border_color || '#f3efe6',
    '--hv-stripe-1': p.stripe_color_1 || '#e8b04b',
    '--hv-stripe-2': p.stripe_color_2 || '#d85d18',
    '--hv-stripe-3': p.stripe_color_3 || '#9a3412',
  } as React.CSSProperties;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn('lgc-hv', p.show_stripes !== false && 'lgc-hv--stripes')}
      style={style}
    >
      {head.retro && <RetroFontLink />}
      <div className={cn('lgc-hv__wrap', sectionPaddingClass)}>
        {isFilled.image(p.logo) && (
          <div className="lgc-hv__logo" style={{ width: logoWidth }}>
            <PrismicNextImage field={p.logo} sizes={`${logoWidth}px`} className="block w-full h-auto" priority={index === 0} fallbackAlt="" />
          </div>
        )}
        {p.headline && (
          <Heading className={head.className} style={head.style}>
            {keepHyphenatedWords(p.headline)}
          </Heading>
        )}
        {isFilled.richText(p.subheadline) && (
          <div className="lgc-hv__sub">
            <PrismicRichText field={p.subheadline} />
          </div>
        )}
        {video && (
          <figure className="lgc-hv__figure">
            <div className={cn('lgc-hv__video', shape)}>
              {video.provider === 'file' ? (
                <video src={video.url} controls playsInline preload="metadata" title={videoTitle} />
              ) : (
                <iframe
                  src={playerSrc(url, video)}
                  title={videoTitle}
                  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
              )}
            </div>
            {p.video_caption && <figcaption className="lgc-hv__caption">{p.video_caption}</figcaption>}
          </figure>
        )}
        {!video && process.env.NODE_ENV !== 'production' && (
          <p className="lgc-article-hint">Hero Video: add a Bunny, YouTube or Vimeo link, or a video file.</p>
        )}
      </div>
    </section>
  );
};

export default HeroVideo;
