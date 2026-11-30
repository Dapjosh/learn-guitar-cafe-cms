import React from 'react';
import { ArticleBlock, emptyHint } from '@components/slice-ui/ArticleBlock';
import { TocCard, manualEntries, tocEntries } from '@components/blog/TocCard';
import type { PostHeading } from '@components/blog/post-headings';

import type { JSX } from 'react';

/**
 * Props for `TableOfContents`.
 */
export type TableOfContentsProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

/**
 * Component for "TableOfContents" Slices: links to the article's headings, built
 * automatically or from hand-written rows.
 */
const TableOfContents = ({ slice, context }: TableOfContentsProps): JSX.Element | null => {
  const primary = (slice?.primary || {}) as any;
  const headings: PostHeading[] = context?.headings || [];
  const entries =
    primary.source === 'Manual' ? manualEntries(primary.items, headings) : tocEntries(headings, primary.levels);

  if (entries.length === 0) return emptyHint('Table of Contents: add headings to the article, or set Links to "Manual" and add rows.');
  return (
    <ArticleBlock slice={slice} context={context}>
      <TocCard entries={entries} settings={primary} />
    </ArticleBlock>
  );
};

export default TableOfContents;
