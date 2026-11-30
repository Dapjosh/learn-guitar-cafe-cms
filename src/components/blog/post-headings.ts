import { asText } from '@prismicio/client';

/** A heading in the article that the table of contents can link to. */
export type PostHeading = { id: string; text: string; level: number };

export const slugify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), '-')
    .replace(/^-+|-+$/g, '') || 'section';

const plain = (field: any): string => (typeof field === 'string' ? field : Array.isArray(field) ? asText(field as any) || '' : '').trim();

/**
 * Finds every heading in a post (body text, text slices, and the titles of FAQ / section header slices)
 * in reading order and gives each a unique id. `idFor` looks an id up by its rich text block;
 * `sliceIds` holds ids for headings that belong to a whole slice (by slice position).
 */
export function collectPostHeadings(post: any) {
  const headings: PostHeading[] = [];
  const nodeIds = new Map<unknown, string>();
  const sliceIds = new Map<number, string>();
  const used = new Set<string>();

  const add = (text: string, level: number) => {
    const base = slugify(text);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    headings.push({ id, text, level });
    return id;
  };
  const addRichText = (field: any) => {
    if (!Array.isArray(field)) return;
    for (const node of field) {
      const level = /^heading([1-6])$/.exec(node?.type)?.[1];
      const text = String(node?.text || '').trim();
      // Heading 1 and 2 are both main sections (the post title is the page's h1)
      if (level && text) nodeIds.set(node, add(text, Math.max(2, Number(level))));
    }
  };

  addRichText(post?.main);
  (Array.isArray(post?.slices) ? post.slices : []).forEach((slice: any, i: number) => {
    const p = slice?.primary || {};
    if (slice?.slice_type === 'rich_text_slice') {
      if (slice.variation === 'heading') return addRichText(p.heading);
      if (slice.variation !== 'styledText' && p.heading) sliceIds.set(i, add(plain(p.heading), 2));
      return addRichText(p.text);
    }
    if (slice?.slice_type === 'faqs' || slice?.slice_type === 'section_headers') {
      const text = plain(p.title) || plain(p.heading);
      if (text) sliceIds.set(i, add(text, 2));
    }
  });

  return { headings, sliceIds, idFor: (node: unknown) => nodeIds.get(node) };
}
