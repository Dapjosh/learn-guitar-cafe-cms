import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { resolveHeadingTypography, cn } from '@lgc_cms/util';
import { BadgePill } from '../../slices/ContentImageSlice/shared';

/**
 * Shared section header (badge pill, Bebas title, description) driven by the
 * standard header fields: badge_*, title, title_font/size/color, description,
 * description_color, header_alignment.
 */
export const SliceHeader = ({
  primary,
  fallbackTitle,
  fallbackBadge,
  defaults,
  className,
  highlight,
}: {
  primary: any;
  fallbackTitle?: string;
  fallbackBadge?: string;
  defaults: { badgeBg: string; badgeText: string; title: string; description: string; titleSize?: string };
  className?: string;
  /** Colour for bold or italic words in the title (two-tone titles) */
  highlight?: string;
}) => {
  const isCentered = String(primary.header_alignment || 'Center').toLowerCase() === 'center';
  const titleTypo = resolveHeadingTypography({
    size: primary.title_size,
    font: primary.title_font,
    color: primary.title_color,
    fallbackFont: 'Bebas Neue',
    fallbackSize: defaults.titleSize || 'Large',
    fallbackColor: defaults.title,
  });
  const titleClass = cn(titleTypo.className, 'uppercase tracking-tight leading-[1.02]');
  const badgeText = primary.badge_text || fallbackBadge;
  const hasTitle = isFilled.richText(primary.title);

  if (!badgeText && !hasTitle && !fallbackTitle && !isFilled.richText(primary.description)) return null;

  return (
    <div
      className={cn(
        'flex flex-col',
        isCentered ? 'items-center text-center max-w-3xl mx-auto' : 'items-start text-left max-w-3xl',
        className
      )}
    >
      {badgeText && (
        <BadgePill
          text={badgeText}
          icon={primary.badge_icon}
          preset={primary.badge_icon_preset}
          bg={primary.badge_bg_color || defaults.badgeBg}
          textColor={primary.badge_text_color || defaults.badgeText}
          iconColor={primary.badge_icon_color}
          borderColor={primary.badge_border_color}
          className="mb-5 sm:mb-6"
        />
      )}
      {hasTitle ? (
        <PrismicRichText
          field={primary.title}
          components={{
            heading1: ({ children }: any) => <h1 className={titleClass} style={titleTypo.style}>{children}</h1>,
            heading2: ({ children }: any) => <h2 className={titleClass} style={titleTypo.style}>{children}</h2>,
            heading3: ({ children }: any) => <h3 className={titleClass} style={titleTypo.style}>{children}</h3>,
            ...(highlight && {
              strong: ({ children }: any) => <span style={{ color: highlight }}>{children}</span>,
              em: ({ children }: any) => <span style={{ color: highlight }}>{children}</span>,
            }),
          }}
        />
      ) : (
        fallbackTitle && (
          <h2 className={titleClass} style={titleTypo.style}>
            {fallbackTitle}
          </h2>
        )
      )}
      {isFilled.richText(primary.description) && (
        <div
          className="mt-4 sm:mt-5 max-w-2xl text-[1rem] sm:text-[1.0625rem] leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 [&_a]:underline"
          style={{ color: primary.description_color || defaults.description }}
        >
          <PrismicRichText field={primary.description} />
        </div>
      )}
    </div>
  );
};

export default SliceHeader;
