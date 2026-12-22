import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicNextLink } from '@prismicio/next';
import { cn, resolveHeadingTypography } from '@lgc_cms/util';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { StoriesHeader } from '@components/stories/StoriesHeader';
import { getStories } from '@components/stories/stories';
import { SAMPLE_STORIES } from '@components/stories/sample-stories';
import { storyStyle } from '@components/stories/story-types';
import { StoryWallView, type WallTab } from './StoryWallView';

import type { JSX } from 'react';

/**
 * Props for `StoryWall`.
 */
export type StoryWallProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const DEFAULT_TOPICS = ['Slide guitar', 'Open tunings', 'Fingerstyle'];

/**
 * Component for "StoryWall" Slices: every published Story document (video and written reviews)
 * with filter tabs (All, Video, Written, and topics from the stories' Prismic tags), staggered
 * columns and "Show more", then an optional "Got a story of your own?" band.
 */
const StoryWall = async ({ slice }: StoryWallProps): Promise<JSX.Element> => {
  const p = (slice?.primary || {}) as any;
  let stories = await getStories();
  // Slice Machine and local development: example stories until real ones are published
  if (!stories.length && process.env.NODE_ENV !== 'production') stories = SAMPLE_STORIES;

  const topicRows = (Array.isArray(p.topic_tabs) ? p.topic_tabs : []).filter((t: any) => t?.label);
  const topics: WallTab[] = (topicRows.length ? topicRows.map((t: any) => [t.label, t.tag || t.label]) : DEFAULT_TOPICS.map((t) => [t, t])).map(([label, tag]: [string, string]) => ({ key: `tag:${tag}`, label }));
  const tabs: WallTab[] =
    p.show_tabs === false
      ? []
      : [
          { key: 'all', label: p.all_tab_label || 'All stories' },
          ...(p.show_type_tabs !== false
            ? [
                { key: 'video', label: p.video_tab_label || 'Video reviews' },
                { key: 'written', label: p.written_tab_label || 'Written reviews' },
              ]
            : []),
          ...topics,
        ];

  const ctaTypo = resolveHeadingTypography({ size: p.cta_title_size, font: 'Bebas Neue', color: p.cta_title_color, fallbackFont: 'Bebas Neue', fallbackSize: 'Large', fallbackColor: '#f3efe6' });
  const ctaLabel = p.cta_button_label || 'Record your story';

  return (
    <>
      <section
        data-slice-type={slice.slice_type}
        data-slice-variation={slice.variation}
        id={p.anchor_id || undefined}
        className={cn('lgc-st px-4 sm:px-6 lg:px-8', sectionPaddingClass)}
        style={{ ...storyStyle(p), '--st-tab-active': p.tab_active_bg_color || p.accent_color || '#d85d18', '--st-tab-active-text': p.tab_active_text_color || '#ffffff', '--st-tab-bg': p.tab_bg_color || '#fbf9f5', ...sectionPaddingStyle(p, 'Large') } as React.CSSProperties}
      >
        <div className="lgc-st__wrap">
          <StoriesHeader
            p={p}
            defaults={{
              title: 'Stories from players like you',
              intro: 'Video and written reviews from students learning slide, open tunings and fingerstyle with Paul. Every one is shared with the student’s permission.',
              buttonLabel: 'Share your story',
              buttonUrl: '/share-your-story',
            }}
          />
          <StoryWallView
            stories={stories}
            tabs={tabs}
            perPage={Math.min(Math.max(Number(p.per_page) || 9, 3), 60)}
            moreLabel={p.more_label || 'Show more stories'}
            emptyMessage={p.empty_message || 'New stories are on their way.'}
          />
        </div>
      </section>

      {p.show_cta !== false && (
        <section className="lgc-st-cta px-4 sm:px-6 lg:px-8" style={{ backgroundColor: p.cta_bg_color || '#1c1917' }}>
          <div className="lgc-st-cta__wrap">
            <div>
              <h2 className={cn(ctaTypo.className, 'uppercase tracking-tight leading-[0.98]')} style={ctaTypo.style}>
                {p.cta_title || 'Got a story of your own?'}
              </h2>
              {(p.cta_text ?? 'Thirty seconds on your phone is plenty. Tell other players where you started and what changed.') && (
                <p className="lgc-st-cta__text" style={{ color: p.cta_text_color || '#a8a29e' }}>
                  {p.cta_text ?? 'Thirty seconds on your phone is plenty. Tell other players where you started and what changed.'}
                </p>
              )}
            </div>
            {isFilled.link(p.cta_button_link) ? (
              <PrismicNextLink field={p.cta_button_link} className="lgc-st__btn lgc-st__btn--accent" style={{ backgroundColor: p.cta_button_bg_color || undefined, color: p.cta_button_text_color || undefined }}>
                {ctaLabel}
                <CameraIcon />
              </PrismicNextLink>
            ) : (
              <a href="/share-your-story" className="lgc-st__btn lgc-st__btn--accent" style={{ backgroundColor: p.cta_button_bg_color || undefined, color: p.cta_button_text_color || undefined }}>
                {ctaLabel}
                <CameraIcon />
              </a>
            )}
          </div>
        </section>
      )}
    </>
  );
};

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="7" width="13" height="10" rx="2" />
    <path d="m16 11 5-2.5v7L16 13" />
  </svg>
);

export default StoryWall;
