import React from 'react';
import { isFilled } from '@prismicio/client';
import { cn } from '@lgc_cms/util';
import { SliceHeader } from '@components/slice-ui/SliceHeader';
import { ButtonRow } from '@components/slice-ui/ButtonRow';
import { vinylBackground } from '@components/slice-ui/RingPortrait';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { urlFromField } from '@components/media/media-utils';
import { HeroVideo } from './HeroVideo';

const aspects: Record<string, string> = {
  landscape: 'aspect-[16/9]',
  classic: 'aspect-[4/3]',
  cinema: 'aspect-[21/9]',
};
const widths: Record<string, string> = { medium: 'max-w-[760px]', large: 'max-w-[980px]', wide: 'max-w-[1180px]' };
const radii: Record<string, string> = { none: 'rounded-none', small: 'rounded-[6px]', medium: 'rounded-[12px]', large: 'rounded-[20px]' };

/** Four-point sparkle */
const Sparkle = ({ className, color }: { className: string; color: string }) => (
  <svg viewBox="0 0 24 24" className={cn('absolute pointer-events-none', className)} style={{ color }} aria-hidden="true">
    <path fill="currentColor" d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0z" />
  </svg>
);

/**
 * "Video Showcase" ProductHero: centred badge, title and intro over a dark gradient,
 * then a large video (or header image) with orange record grooves, a vinyl record and sparkles.
 */
export const VideoShowcase = ({ slice }: { slice: any }) => {
  const primary = (slice?.primary || {}) as any;
  const url = urlFromField(primary.video_url);
  const poster = isFilled.image(primary.poster_image) ? primary.poster_image.url : null;
  const showVinyl = primary.show_vinyl !== false;
  const showRings = primary.show_rings !== false;
  const showSparkles = primary.show_sparkles !== false;

  const c = {
    top: primary.bg_color_top || '#1c1917',
    bottom: primary.bg_color_bottom || '#3a2116',
    ring: primary.ring_color || 'rgba(216, 93, 24, 0.75)',
    sparkle: primary.sparkle_color || '#e07b39',
    vinyl: primary.vinyl_color || '#0f0d0c',
    groove: primary.vinyl_groove_color || 'rgba(216, 93, 24, 0.55)',
    label: primary.vinyl_label_color || '#efe6d6',
  };

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      className={cn('relative w-full overflow-hidden px-4 sm:px-6 lg:px-8 font-sans', sectionPaddingClass)}
      style={{ background: `linear-gradient(180deg, ${c.top} 0%, ${c.top} 35%, ${c.bottom} 100%)`, ...sectionPaddingStyle(primary, 'Large') }}
    >
      {showSparkles && (
        <>
          <Sparkle className="w-6 h-6 sm:w-10 sm:h-10 left-[6%] sm:left-[15%] top-[12%]" color={c.sparkle} />
          <Sparkle className="w-4 h-4 sm:w-6 sm:h-6 right-[8%] sm:right-[18%] top-[9%]" color={c.sparkle} />
          <Sparkle className="hidden sm:block w-4 h-4 right-[13%] top-[28%]" color={c.sparkle} />
          <Sparkle className="hidden sm:block w-4 h-4 left-[10%] top-[40%]" color={c.sparkle} />
        </>
      )}

      <div className="relative max-w-[1280px] mx-auto">
        <SliceHeader
          primary={primary}
          fallbackBadge="Lesson overview"
          fallbackTitle="Inside the masterclass"
          className="relative z-10"
          defaults={{ badgeBg: 'rgba(216, 93, 24, 0.16)', badgeText: '#e07b39', title: '#f3efe6', description: '#d6d3d1', titleSize: 'Extra Large' }}
        />
        <ButtonRow
          className="relative z-10 mt-8 justify-center"
          buttons={primary.buttons}
          font={primary.button_font}
          radius={primary.button_radius}
          colors={{
            filledBg: primary.button_bg_color || '#d85d18',
            filledText: primary.button_text_color || '#ffffff',
            filledHoverBg: primary.button_hover_bg_color || '#b94c10',
            filledHoverText: primary.button_hover_text_color || '#ffffff',
            outlineColor: primary.outline_button_color || '#f3efe6',
            outlineHoverBg: primary.outline_button_hover_bg_color || '#f3efe6',
            outlineHoverText: primary.outline_button_hover_text_color || '#1c1917',
          }}
        />

        <div className={cn('relative mx-auto mt-10 sm:mt-14', widths[String(primary.media_width || 'Large').toLowerCase()] || widths.large)}>
          {showRings && (
            <div
              aria-hidden="true"
              className="absolute rounded-full pointer-events-none"
              // Starts just above the video (4.5% of its width), so the grooves never cross the text
              style={{
                top: 0,
                left: '-27%',
                width: '154%',
                aspectRatio: '1 / 1',
                marginTop: '-4.5%',
                background: `repeating-radial-gradient(circle closest-side at center, ${c.ring} 0 1px, transparent 1px 14px)`,
              }}
            />
          )}
          {showVinyl && (
            <div
              aria-hidden="true"
              className="absolute right-[-10%] sm:right-[-18%] top-[-12%] w-[46%] aspect-[1/1] rounded-full pointer-events-none"
              style={{ background: vinylBackground(c.vinyl, c.groove), boxShadow: '0 0 0 1px rgba(255,255,255,0.06)' }}
            >
              <span className="absolute inset-[34%] rounded-full" style={{ backgroundColor: c.label }} />
            </div>
          )}
          <div className="relative z-10">
            <HeroVideo
              url={url}
              poster={poster}
              posterAlt={primary.poster_image?.alt || ''}
              label={primary.video_label}
              playBg={primary.play_button_bg_color || 'rgba(255, 255, 255, 0.18)'}
              playIcon={primary.play_button_icon_color || '#ffffff'}
              labelColor={primary.video_label_color || '#ffffff'}
              aspectClass={aspects[String(primary.media_aspect || 'Landscape').toLowerCase()] || aspects.landscape}
              radiusClass={radii[String(primary.media_radius || 'Medium').toLowerCase()] || radii.medium}
              borderColor={primary.media_border_color || 'rgba(255, 255, 255, 0.08)'}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default VideoShowcase;
