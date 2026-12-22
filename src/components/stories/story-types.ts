import type { ImageField } from '@prismicio/client';

/** A student story as the cards need it (built on the server from a Story document). */
export type StoryCard = {
  id: string;
  kind: 'video' | 'written';
  name: string;
  place: string;
  course: string;
  quote: string;
  avatar: ImageField | null;
  /** Stars on written stories (0 = none) */
  rating: number;
  /** Prismic document tags, used by the Story Wall's topic tabs */
  tags: string[];
  /** embed: an iframe player (Bunny, YouTube, Vimeo) that autoplays; file: a video file */
  video: { type: 'embed' | 'file'; src: string } | null;
  /** A Prismic image, or an image address (Bunny or YouTube cover) */
  poster: ImageField | string | null;
  /** "0:42", or empty */
  duration: string;
};

/** Colours shared by the story cards (CSS variables on the section). */
export const storyStyle = (p: any) =>
  ({
    '--st-bg': p.section_bg_color || '#f3efe6',
    '--st-text': p.text_color || '#1c1917',
    '--st-muted': p.muted_color || '#78716c',
    '--st-accent': p.accent_color || '#d85d18',
    '--st-accent-hover': p.accent_hover_color || '#b94c10',
    '--st-card': p.card_bg_color || '#fbf9f5',
    '--st-border': p.card_border_color || '#e7dfd2',
    '--st-written': p.written_bg_color || '#ebe3d7',
    '--st-star': p.star_color || '#e0a030',
    '--st-badge-bg': p.badge_bg_color || '#ffffff',
  }) as Record<string, string>;
