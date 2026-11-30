import React from 'react';
import { asText, isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { PrismicNextLink } from '@prismicio/next';
import { resolveFontFamily, cn } from '@lgc_cms/util';
import { ArticleBlock, emptyHint } from '@components/slice-ui/ArticleBlock';
import { cardRadius } from '@components/blog/TocCard';

import type { JSX } from 'react';

/**
 * Props for `TableBlock`.
 */
export type TableBlockProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const textSizes: Record<string, string> = { small: '0.875rem', medium: '1rem', large: '1.125rem' };
const cellSpacing: Record<string, string> = { compact: '6px 10px', normal: '10px 14px', roomy: '16px 18px' };

/**
 * Component for "TableBlock" Slices: a Prismic table with editable colours, borders and alignment.
 * On phones it either scrolls sideways inside its own box or stacks each row as a card.
 */
const TableBlock = ({ slice, context }: TableBlockProps): JSX.Element | null => {
  const primary = (slice?.primary || {}) as any;
  const field = primary.table;
  if (!isFilled.table(field)) return emptyHint('Table: add rows and columns to the table field.');

  const headRows: any[] = field.head?.rows || [];
  const bodyRows: any[] = field.body?.rows || [];
  const columns = Math.max(...[...headRows, ...bodyRows].map((r) => r.cells.length));
  const labels: string[] = (headRows[0]?.cells || []).map((c: any) => asText(c.content) || '');
  const stack = primary.mobile_layout === 'Stack rows' && headRows.length > 0;
  const titleFont = resolveFontFamily(primary.title_font, 'Bebas Neue');
  const textFont = resolveFontFamily(primary.text_font, 'Inter Tight');
  const align = String(primary.text_align || 'Center').toLowerCase();

  const richText = {
    paragraph: ({ children }: any) => <p>{children}</p>,
    hyperlink: ({ node, children }: any) => (
      <PrismicNextLink field={node.data} className="underline underline-offset-2">
        {children}
      </PrismicNextLink>
    ),
  };
  const renderCell = (cell: any, i: number, inHead: boolean) => {
    const isHeader = cell.type === 'header';
    const Tag = isHeader ? 'th' : 'td';
    return (
      <Tag
        key={cell.key || i}
        role={isHeader ? (inHead ? 'columnheader' : 'rowheader') : 'cell'}
        scope={isHeader ? (inHead ? 'col' : 'row') : undefined}
        data-label={!inHead && labels[i] ? labels[i] : undefined}
      >
        {/* One wrapper, so a cell with several paragraphs stays together when stacked */}
        <div>
          <PrismicRichText field={cell.content} components={richText} />
        </div>
      </Tag>
    );
  };
  const renderRow = (row: any, i: number, inHead: boolean) => (
    <tr key={row.key || i} role="row">
      {row.cells.map((c: any, ci: number) => renderCell(c, ci, inHead))}
    </tr>
  );

  return (
    <ArticleBlock slice={slice} context={context}>
      <figure
        className="lgc-table"
        style={
          {
            '--table-head-bg': primary.header_bg_color || '#e3d5c5',
            '--table-head-text': primary.header_text_color || '#1c1917',
            '--table-text': primary.text_color || '#1c1917',
            '--table-row-bg': primary.row_bg_color || '#fbf9f5',
            '--table-row-alt': primary.striped ? primary.row_alt_bg_color || '#f3ebdf' : primary.row_bg_color || '#fbf9f5',
            '--table-border': primary.border_color || '#57534e',
            '--table-size': textSizes[String(primary.text_size || 'Medium').toLowerCase()] || textSizes.medium,
            '--table-pad': cellSpacing[String(primary.cell_spacing || 'Normal').toLowerCase()] || cellSpacing.normal,
            '--table-align': ['left', 'right'].includes(align) ? align : 'center',
            '--table-radius': cardRadius(primary.corner_radius || 'None'),
            '--table-min': `${columns * 104}px`,
          } as React.CSSProperties
        }
      >
        {primary.title && (
          <p className={cn('lgc-block-title', titleFont.className)} style={{ fontFamily: titleFont.fontFamily, color: primary.title_color || '#1c1917' }}>
            {primary.title}
          </p>
        )}
        <div className={cn('lgc-table__scroll', stack && 'lgc-table__scroll--stack')} role="region" aria-label={primary.title || primary.caption || 'Table'} tabIndex={0}>
          <table
            role="table"
            className={cn(textFont.className, primary.bold_text && 'lgc-table--bold', primary.bold_first_column !== false && 'lgc-table--first-bold')}
            style={{ fontFamily: textFont.fontFamily }}
          >
            {headRows.length > 0 && <thead role="rowgroup">{headRows.map((r, i) => renderRow(r, i, true))}</thead>}
            <tbody role="rowgroup">{bodyRows.map((r, i) => renderRow(r, i, false))}</tbody>
          </table>
        </div>
        {primary.caption && (
          <figcaption className="lgc-block-caption" style={{ color: primary.caption_color || '#78716c' }}>
            {primary.caption}
          </figcaption>
        )}
      </figure>
    </ArticleBlock>
  );
};

export default TableBlock;
