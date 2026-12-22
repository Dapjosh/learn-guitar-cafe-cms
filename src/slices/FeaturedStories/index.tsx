import React from 'react';
import { isFilled } from '@prismicio/client';
import { cn } from '@lgc_cms/util';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { StoriesHeader } from '@components/stories/StoriesHeader';
import { StoryCardView } from '@components/stories/StoryCards';
import { getStories, getStoriesByIds } from '@components/stories/stories';
import { SAMPLE_STORIES } from '@components/stories/sample-stories';
import { storyStyle, type StoryCard } from '@components/stories/story-types';

import type { JSX } from 'react';

/**
 * Props for `FeaturedStories`.
 */
export type FeaturedStoriesProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

/** Picked stories, else the newest video story and the two newest written ones. */
async function choose(p: any): Promise<StoryCard[]> {
  const ids = (Array.isArray(p.stories) ? p.stories : []).map((r: any) => (isFilled.contentRelationship(r?.story) ? r.story.id : null)).filter(Boolean);
  if (ids.length) return (await getStoriesByIds(ids)).slice(0, 3);
  let all = await getStories();
  if (!all.length && process.env.NODE_ENV !== 'production') all = SAMPLE_STORIES;
  const lead = all.find((s) => s.kind === 'video') ?? all[0];
  if (!lead) return [];
  const rest = all.filter((s) => s !== lead);
  const written = rest.filter((s) => s.kind === 'written');
  return [lead, ...(written.length >= 2 ? written : rest).slice(0, 2)];
}

/**
 * Component for "FeaturedStories" Slices: a few student stories for the home page or any other
 * page: one large story beside two smaller ones, with a button to the full story wall.
 */
const FeaturedStories = async ({ slice }: FeaturedStoriesProps): Promise<JSX.Element | null> => {
  const p = (slice?.primary || {}) as any;
  const [lead, ...side] = await choose(p);
  if (!lead) return null;

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn('lgc-st px-4 sm:px-6 lg:px-8', sectionPaddingClass)}
      style={{ ...storyStyle(p), ...sectionPaddingStyle(p, 'Large') } as React.CSSProperties}
    >
      <div className="lgc-st__wrap">
        <StoriesHeader
          p={p}
          alignEnd
          defaults={{ title: 'Players who started playing songs', intro: 'Short videos and notes from students around the world, in their own words.', buttonLabel: 'Read all stories', buttonUrl: '' }}
        />
        <div className={cn('lgc-st__featured', side.length === 0 && 'lgc-st__featured--single')}>
          <StoryCardView story={lead} featured />
          {side.length > 0 && (
            <div className="lgc-st__lane">
              {side.map((story) => (
                <StoryCardView key={story.id} story={story} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FeaturedStories;
