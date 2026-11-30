import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { PrismicNextImage } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { ArticleBlock, emptyHint } from '@components/slice-ui/ArticleBlock';
import { postRichTextComponents } from '@components/blog/post-rich-text';
import { cardRadius } from '@components/blog/TocCard';

import type { JSX } from 'react';

/**
 * Props for `QuickNote`.
 */
export type QuickNoteProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

/**
 * Component for "QuickNote" Slices: a highlighted note card (title with optional emoji, rich text)
 * or, in the Quote variation, a pull quote with its author.
 */
const QuickNote = ({ slice, context }: QuickNoteProps): JSX.Element | null => {
  const primary = (slice?.primary || {}) as any;
  const isQuote = (slice?.variation as string) === 'quote';
  const body = isQuote ? primary.quote : primary.text;
  if (!isFilled.richText(body) && !primary.title) {
    return emptyHint(isQuote ? 'Quote: add the quote text.' : 'Quick Note: add a title or text.');
  }

  const accent = primary.accent_color || '#d85d18';
  const titleFont = resolveFontFamily(primary.title_font, 'Bebas Neue');
  const components = postRichTextComponents({
    bodyFont: primary.text_font || (isQuote ? 'Fraunces' : 'Inter Tight'),
    textColor: primary.text_color,
    linkColor: primary.link_color || accent,
    size: primary.text_size || (isQuote ? 'Large' : 'Medium'),
  });
  const style = {
    '--card-bg': primary.bg_color || '#fbf9f5',
    '--card-border': primary.border_color || '#e2d9cb',
    '--card-accent': accent,
    '--card-title': primary.title_color || '#1c1917',
    '--card-radius': cardRadius(primary.corner_radius),
  } as React.CSSProperties;
  const cardClass = cn('lgc-card', primary.show_accent_bar === false && 'lgc-card--no-bar');

  if (isQuote) {
    return (
      <ArticleBlock slice={slice} context={context}>
        <figure className={cn(cardClass, 'lgc-quote', primary.alignment === 'Center' && 'lgc-quote--center')} style={style}>
          {primary.show_quote_mark !== false && (
            <span className="lgc-quote__mark" aria-hidden="true">
              “
            </span>
          )}
          <blockquote className={cn(primary.italic !== false && 'italic')}>
            <PrismicRichText field={body} components={components} />
          </blockquote>
          {(primary.author || isFilled.image(primary.author_image)) && (
            <figcaption className="lgc-quote__by">
              {isFilled.image(primary.author_image) && (
                <span className="lgc-quote__photo">
                  <PrismicNextImage field={primary.author_image} fill sizes="48px" className="object-cover" alt="" />
                </span>
              )}
              <span>
                <span className="lgc-quote__name">{primary.author}</span>
                {primary.author_role && <span className="lgc-quote__role">{primary.author_role}</span>}
              </span>
            </figcaption>
          )}
        </figure>
      </ArticleBlock>
    );
  }

  return (
    <ArticleBlock slice={slice} context={context}>
      <aside className={cn(cardClass, 'lgc-note')} style={style} aria-label={primary.title || 'Note'}>
        {primary.title && (
          <p className={cn('lgc-note__title', titleFont.className, primary.uppercase_title === false && 'lgc-note__title--normal')} style={{ fontFamily: titleFont.fontFamily }}>
            {isFilled.image(primary.icon) ? (
              <span className="lgc-note__icon">
                <PrismicNextImage field={primary.icon} fill sizes="32px" className="object-contain" alt="" />
              </span>
            ) : (
              primary.emoji_before && <span aria-hidden="true">{primary.emoji_before}</span>
            )}
            <span>{primary.title}</span>
            {primary.emoji_after && <span aria-hidden="true">{primary.emoji_after}</span>}
          </p>
        )}
        {isFilled.richText(body) && <PrismicRichText field={body} components={components} />}
      </aside>
    </ArticleBlock>
  );
};

export default QuickNote;
