import React from 'react';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { slugify, type PostHeading } from './post-headings';

export type TocSettings = {
  title?: string | null;
  /** "H2", "H2 + H3" or "H2 + H3 + H4" */
  levels?: string | null;
  /** Numbered, Bullets or Plain */
  list_style?: string | null;
  collapsible?: boolean | null;
  underline_links?: boolean | null;
  title_font?: string | null;
  link_font?: string | null;
  bg_color?: string | null;
  border_color?: string | null;
  accent_color?: string | null;
  title_color?: string | null;
  link_color?: string | null;
  link_hover_color?: string | null;
  corner_radius?: string | null;
};

type Entry = { href: string; text: string; level: number };

export const cardRadius = (value: unknown) =>
  (({ none: '0px', small: '6px', medium: '12px', large: '20px' }) as Record<string, string>)[String(value || 'Medium').toLowerCase()] || '12px';

const maxLevels: Record<string, number> = { h2: 2, 'h2 + h3': 3, 'h2 + h3 + h4': 4 };

/** Headings of the article, limited to the chosen levels. */
export const tocEntries = (headings: PostHeading[], levels?: string | null): Entry[] => {
  const max = maxLevels[String(levels || 'H2').toLowerCase()] || 2;
  return headings.filter((h) => h.level <= max).map((h) => ({ href: `#${h.id}`, text: h.text, level: h.level }));
};

/** Hand-written rows. `target` is a heading's text, a #section-id, or a page address. Empty = match by label. */
export const manualEntries = (items: any, headings: PostHeading[]): Entry[] =>
  (Array.isArray(items) ? items : [])
    .filter((i) => i?.label)
    .map((i) => {
      const target = String(i.target || i.label).trim();
      const level = i.indent ? 3 : 2;
      if (/^(https?:\/\/|\/|#)/i.test(target)) return { href: target, text: i.label, level };
      const match = headings.find((h) => slugify(h.text) === slugify(target));
      return { href: `#${match?.id || slugify(target)}`, text: i.label, level };
    });

/** "In this lesson" card: an accent bar, a title and links to the article's headings. */
export const TocCard = ({ entries, settings: s }: { entries: Entry[]; settings: TocSettings }) => {
  if (entries.length === 0) return null;
  const titleFont = resolveFontFamily(s.title_font, 'Bebas Neue');
  const linkFont = resolveFontFamily(s.link_font, 'Inter Tight');
  const style = String(s.list_style || 'Numbered').toLowerCase();
  const title = s.title || 'In this lesson';
  const top = Math.min(...entries.map((e) => e.level));

  let n = 0;
  const list = (
    <ul className="lgc-toc__list" style={{ fontFamily: linkFont.fontFamily }}>
      {entries.map((e, i) => {
        const nested = e.level > top;
        const marker = nested || style === 'bullets' ? '•' : style === 'numbered' ? `${++n}.` : null;
        return (
          <li key={i} className={cn('lgc-toc__item', linkFont.className)} style={{ paddingLeft: `${(e.level - top) * 22}px` }}>
            {style !== 'plain' && <span className="lgc-toc__marker" aria-hidden={marker === '•' || undefined}>{marker}</span>}
            <a href={e.href} className={cn('lgc-toc__link', s.underline_links === false && 'lgc-toc__link--plain')}>
              {e.text}
            </a>
          </li>
        );
      })}
    </ul>
  );
  const titleProps = { className: cn('lgc-toc__title', titleFont.className), style: { fontFamily: titleFont.fontFamily } };

  return (
    <nav
      aria-label={title}
      className="lgc-card lgc-toc"
      style={
        {
          '--card-bg': s.bg_color || '#fbf9f5',
          '--card-border': s.border_color || '#d6cdbf',
          '--card-accent': s.accent_color || '#d85d18',
          '--card-title': s.title_color || '#1c1917',
          '--card-text': s.link_color || '#1c1917',
          '--card-link-hover': s.link_hover_color || '#d85d18',
          '--card-radius': cardRadius(s.corner_radius),
        } as React.CSSProperties
      }
    >
      {s.collapsible ? (
        <details open>
          <summary {...titleProps}>{title}</summary>
          {list}
        </details>
      ) : (
        <>
          <p {...titleProps}>{title}</p>
          {list}
        </>
      )}
    </nav>
  );
};

export default TocCard;
