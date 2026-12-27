import React from 'react';
import { resolveFontFamily, cn } from '@lgc_cms/util';

/**
 * The chunky 1970s headline style (Guitar Vision pages): Fraunces Black with its "soft" rounded
 * setting. The site already loads Fraunces 400–700; this adds only the 900 weight, and only on
 * pages with a slice that uses it (React puts the stylesheet in <head> once).
 */
export const RETRO_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT,WONK@9..144,900,100,0&display=swap';

export const RetroFontLink = () => <link rel="stylesheet" href={RETRO_FONT_HREF} precedence="default" />;

/** Headline font options shown in Prismic (the first is the retro style). */
export const HEADLINE_FONTS = ['Retro (Fraunces Black)', 'Bebas Neue', 'Fraunces', 'Inter Tight', 'Anton'];

/** Headline sizes: phone → large screen (CSS clamp). */
const SIZES: Record<string, string> = {
  small: 'clamp(1.75rem, 4.2vw, 2.5rem)',
  medium: 'clamp(2rem, 5.4vw, 3.25rem)',
  large: 'clamp(2.25rem, 6.6vw, 4rem)',
  'extra large': 'clamp(2.5rem, 8vw, 5rem)',
};

export const isRetro = (font: unknown) => !font || String(font).toLowerCase().startsWith('retro');

/** Class and style for a headline: retro font (or another site font), size, colour and offset shadow. */
export function retroHeading(opts: { font?: unknown; size?: unknown; color: string; shadow?: string | null; fallbackSize?: string }) {
  const retro = isRetro(opts.font);
  const other = retro ? null : resolveFontFamily(String(opts.font), 'Bebas Neue');
  const size = SIZES[String(opts.size || opts.fallbackSize || 'Large').toLowerCase()] || SIZES.large;
  return {
    retro,
    className: cn('lgc-retro-h', retro ? 'lgc-retro-h--retro' : other?.className),
    style: {
      fontSize: size,
      color: opts.color,
      ...(other ? { fontFamily: other.fontFamily } : {}),
      ...(opts.shadow ? { textShadow: `0.055em 0.055em 0 ${opts.shadow}` } : {}),
    } as React.CSSProperties,
  };
}

/**
 * Keeps hyphenated words such as "ALL-ACCESS" or "CHECK-IN" on one line in big headlines
 * (browsers otherwise break after the hyphen). Line breaks typed in Prismic are kept.
 */
export function keepHyphenatedWords(text: string): React.ReactNode {
  return String(text)
    .split('\n')
    .flatMap((line, li) => [
      ...(li ? [<br key={`br${li}`} />] : []),
      ...line.split(/(\S*\w-\w\S*)/).map((part, i) =>
        /\w-\w/.test(part) ? (
          <span key={`${li}-${i}`} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          part
        ),
      ),
    ]);
}
