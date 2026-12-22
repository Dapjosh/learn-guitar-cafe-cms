'use client';

import React, { useState } from 'react';
import { PrismicNextImage } from '@prismicio/next';
import { cn } from '@lgc_cms/util';
import type { StoryCard } from './story-types';

const Avatar = ({ story, large }: { story: StoryCard; large?: boolean }) => (
  <span className={cn('lgc-st__avatar', large && 'lgc-st__avatar--lg')} aria-hidden="true">
    {story.avatar ? <PrismicNextImage field={story.avatar} fill sizes="52px" className="object-cover" fallbackAlt="" /> : (story.name || '?').charAt(0).toUpperCase()}
  </span>
);

const Person = ({ story, large, withCourse }: { story: StoryCard; large?: boolean; withCourse?: boolean }) => {
  const meta = [story.place, withCourse ? story.course : ''].filter(Boolean).join(' · ');
  return (
    <div className={cn('lgc-st__person', large && 'lgc-st__person--lg')}>
      <Avatar story={story} large={large} />
      <span className="min-w-0">
        <span className="lgc-st__name">{story.name}</span>
        {meta && <span className="lgc-st__meta">{meta}</span>}
      </span>
    </div>
  );
};

const Poster = ({ poster, sizes }: { poster: StoryCard['poster']; sizes: string }) => {
  if (!poster) return null;
  if (typeof poster === 'string') return <img src={poster} alt="" loading="lazy" className="lgc-st__poster" />;
  return <PrismicNextImage field={poster} fill sizes={sizes} className="object-cover" fallbackAlt="" />;
};

/** A video story: cover with a play button; the player only loads when it's pressed. */
export function VideoStory({ story, featured = false }: { story: StoryCard; featured?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const label = `Play ${story.name}’s story`;
  return (
    <article className={cn('lgc-st__card lgc-st__card--video', featured && 'lgc-st__card--featured')}>
      <div className="lgc-st__video">
        {playing && story.video ? (
          story.video.type === 'file' ? (
            <video src={story.video.src} controls autoPlay playsInline />
          ) : (
            <iframe src={story.video.src} title={label} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
          )
        ) : (
          <button type="button" className="lgc-st__play-area" onClick={() => setPlaying(true)} aria-label={label}>
            <Poster poster={story.poster} sizes={featured ? '(max-width: 992px) 100vw, 840px' : '(max-width: 768px) 100vw, 420px'} />
            <span className="lgc-st__play" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M8.5 5.5v13l10-6.5z" />
              </svg>
            </span>
            {story.duration && <span className="lgc-st__duration">{story.duration}</span>}
          </button>
        )}
      </div>
      <div className="lgc-st__video-body">
        {story.quote && <p className="lgc-st__quote">“{story.quote}”</p>}
        <Person story={story} withCourse />
      </div>
    </article>
  );
}

const Stars = ({ count }: { count: number }) =>
  count > 0 ? (
    <p className="lgc-st__stars" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor" />
        </svg>
      ))}
    </p>
  ) : null;

/** A written story: stars, a larger quote, and who said it. */
export function WrittenStory({ story }: { story: StoryCard }) {
  return (
    <article className="lgc-st__card lgc-st__card--written">
      <Stars count={story.rating} />
      {story.quote && <p className="lgc-st__quote lgc-st__quote--lg">“{story.quote}”</p>}
      <Person story={story} large />
    </article>
  );
}

export const StoryCardView = ({ story, featured }: { story: StoryCard; featured?: boolean }) =>
  story.kind === 'video' ? <VideoStory story={story} featured={featured} /> : <WrittenStory story={story} />;
