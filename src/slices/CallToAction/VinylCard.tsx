import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { PrismicNextLink } from '@prismicio/next';
import { cn } from '@lgc_cms/util';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { RetroFontLink, keepHyphenatedWords, retroHeading } from '@components/slice-ui/retro-heading';

/**
 * "Vinyl Card" Call To Action: a centred dark card on a cream background, with vinyl record
 * grooves behind an eyebrow, a retro headline (bold words in the accent colour), a value line,
 * a chunky button and a small note.
 */
export const VinylCard = ({ slice }: { slice: any }) => {
  const p = (slice?.primary || {}) as any;
  const head = retroHeading({
    font: p.headline_font,
    size: p.headline_size,
    color: p.headline_color || '#f3efe6',
    fallbackSize: 'Medium',
  });
  const label = p.button_label || 'Get All Access';
  const style = {
    ...sectionPaddingStyle(p, 'Large'),
    '--vc-bg': p.section_bg_color || '#f3efe6',
    '--vc-card': p.card_bg_color || '#1c1917',
    '--vc-border': p.card_border_color || '#d85d18',
    '--vc-accent': p.accent_color || '#d85d18',
    '--vc-text': p.text_color || '#d6cfc4',
    '--vc-btn-text': p.button_text_color || '#1c1917',
    '--vc-btn-shadow': p.button_shadow_color || '#9a3412',
  } as React.CSSProperties;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn('lgc-vc', sectionPaddingClass)}
      style={style}
    >
      {head.retro && <RetroFontLink />}
      <div className={cn('lgc-vc__card', p.show_grooves !== false && 'lgc-vc__card--grooves')}>
        {p.eyebrow && <p className="lgc-vc__eyebrow">{p.eyebrow}</p>}
        {isFilled.richText(p.headline) && (
          <div className={cn('lgc-vc__headline', head.className)} style={head.style}>
            <PrismicRichText
              field={p.headline}
              components={{
                heading1: ({ children }) => <h2>{children}</h2>,
                heading2: ({ children }) => <h2>{children}</h2>,
                paragraph: ({ children }) => <h2>{children}</h2>,
                strong: ({ children }) => <strong className="lgc-vc__hl">{children}</strong>,
                em: ({ children }) => <em className="lgc-vc__hl">{children}</em>,
                span: ({ text, key }) => <React.Fragment key={key}>{keepHyphenatedWords(text)}</React.Fragment>,
              }}
            />
          </div>
        )}
        {p.value_subtext && <p className="lgc-vc__value">{p.value_subtext}</p>}
        {label && (
          <PrismicNextLink field={isFilled.link(p.button_link) ? p.button_link : { link_type: 'Web', url: '#' }} className={cn('lgc-vc__btn', head.retro && 'lgc-vc__btn--retro')}>
            {label}
          </PrismicNextLink>
        )}
        {isFilled.richText(p.secondary_note) && (
          <div className="lgc-vc__note">
            <PrismicRichText field={p.secondary_note} />
          </div>
        )}
      </div>
    </section>
  );
};

export default VinylCard;
