'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { StoryCardView } from '@components/stories/StoryCards';
import type { StoryCard } from '@components/stories/story-types';

export type WallTab = { key: string; label: string };

/** Columns for the screen width: 3 from 992px, 2 from 768px, else 1 (matches the site's breakpoints). */
function useColumns() {
  const [columns, setColumns] = useState(3);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 992px)');
    const medium = window.matchMedia('(min-width: 768px)');
    const update = () => setColumns(wide.matches ? 3 : medium.matches ? 2 : 1);
    update();
    wide.addEventListener('change', update);
    medium.addEventListener('change', update);
    return () => {
      wide.removeEventListener('change', update);
      medium.removeEventListener('change', update);
    };
  }, []);
  return columns;
}

const matches = (story: StoryCard, key: string) =>
  key === 'all' ? true : key === 'video' ? story.kind === 'video' : key === 'written' ? story.kind === 'written' : story.tags.some((t) => t.toLowerCase() === key.slice(4).toLowerCase());

/**
 * The story wall: tabs to filter, cards in staggered columns (left to right, row by row, so the
 * newest stay at the top), and "Show more" for the rest.
 */
export function StoryWallView({ stories, tabs, perPage, moreLabel, emptyMessage }: { stories: StoryCard[]; tabs: WallTab[]; perPage: number; moreLabel: string; emptyMessage: string }) {
  const columns = useColumns();
  // Tabs with nothing in them are left out
  const shownTabs = useMemo(() => tabs.filter((t) => t.key === 'all' || stories.some((s) => matches(s, t.key))), [tabs, stories]);
  const [active, setActive] = useState('all');
  const [count, setCount] = useState(perPage);

  const filtered = stories.filter((s) => matches(s, active));
  const visible = filtered.slice(0, count);
  const lanes: StoryCard[][] = Array.from({ length: columns }, () => []);
  visible.forEach((story, i) => lanes[i % columns].push(story));

  return (
    <>
      {shownTabs.length > 1 && (
        <div className="lgc-st__tabs" role="group" aria-label="Filter stories">
          {shownTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className="lgc-st__tab"
              aria-pressed={active === tab.key}
              onClick={() => {
                setActive(tab.key);
                setCount(perPage);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <p className="lgc-st__empty">{emptyMessage}</p>
      ) : (
        <div className="lgc-st__wall" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {lanes.map((lane, i) => (
            <div key={i} className="lgc-st__lane">
              {lane.map((story) => (
                <StoryCardView key={story.id} story={story} />
              ))}
            </div>
          ))}
        </div>
      )}

      {filtered.length > count && (
        <div className="lgc-st__more">
          <button type="button" className="lgc-st__btn lgc-st__btn--outline" onClick={() => setCount((c) => c + perPage)}>
            {moreLabel}
          </button>
        </div>
      )}
    </>
  );
}
