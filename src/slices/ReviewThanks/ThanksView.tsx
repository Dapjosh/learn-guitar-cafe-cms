'use client';

import React, { useEffect, useState } from 'react';
import { LineIcon } from '@components/slice-ui/line-icons';
import { readReviewHandoff, type ReviewHandoff } from '../VideoReviewForm/review-handoff';

type Google = { url: string; title: string; text: string; buttonLabel: string; copiedText: string };

/** Shown to editors (Prismic preview, development) when no student has just sent a story. */
const SAMPLE: ReviewHandoff = {
  name: 'Mark',
  place: 'Brisbane, AU',
  course: 'Open G Slide Guitar Mastery',
  quote: 'The 3-string triad map finally made open G make sense',
  duration: 48,
  poster: null,
  videoUrl: null,
  at: 0,
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** The student's story as it will look on the Stories page: their video, quote, name, place and course. */
function PreviewCard({ story }: { story: ReviewHandoff }) {
  const [playing, setPlaying] = useState(false);
  const meta = [story.place, story.course].filter(Boolean).join(' · ');
  return (
    <div className="lgc-rt__story">
      <div className="lgc-rt__video">
        {playing && story.videoUrl ? (
          <video src={story.videoUrl} controls autoPlay playsInline />
        ) : (
          <>
            {story.poster && <img src={story.poster} alt="" />}
            {story.videoUrl ? (
              <button type="button" className="lgc-rt__play" onClick={() => setPlaying(true)} aria-label="Play your video">
                <LineIcon name="play" className="w-6 h-6" />
              </button>
            ) : (
              <span className="lgc-rt__play" aria-hidden="true">
                <LineIcon name="play" className="w-6 h-6" />
              </span>
            )}
            {story.duration ? <span className="lgc-rt__duration">{clock(story.duration)}</span> : null}
          </>
        )}
      </div>
      {story.quote && <p className="lgc-rt__quote">“{story.quote}”</p>}
      <div className="lgc-rt__person">
        <span className="lgc-rt__avatar" aria-hidden="true">
          {story.poster ? <img src={story.poster} alt="" /> : (story.name || '?').charAt(0).toUpperCase()}
        </span>
        <span>
          <span className="lgc-rt__name">{story.name}</span>
          {meta && <span className="lgc-rt__person-meta">{meta}</span>}
        </span>
      </div>
    </div>
  );
}

function GoogleCard({ google, quote }: { google: Google; quote: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(quote);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the text can still be selected by hand */
    }
  };
  return (
    <div className="lgc-rt__card">
      <p className="lgc-rt__card-title">
        <span className="lgc-rt__card-icon lgc-rt__card-icon--g" aria-hidden="true">
          G
        </span>
        {google.title}
      </p>
      <p className="lgc-rt__card-text">{google.text}</p>
      <div className="lgc-rt__copy">
        <p>“{quote}”</p>
        <button type="button" onClick={copy} aria-label={copied ? google.copiedText : 'Copy your words'} title={copied ? google.copiedText : 'Copy'}>
          <LineIcon name={copied ? 'tick' : 'copy'} className="w-4 h-4" />
        </button>
        <span className="sr-only" aria-live="polite">
          {copied ? google.copiedText : ''}
        </span>
      </div>
      <a href={google.url} target="_blank" rel="noopener noreferrer" className="lgc-rt__btn lgc-rt__btn--outline">
        {google.buttonLabel}
        <LineIcon name="external" className="w-4 h-4" />
      </a>
    </div>
  );
}

/**
 * Lays out the thank-you page. The student's details come from their own browser after the
 * form hands them over; without them (someone opening the page directly) the preview and the
 * Google card are left out.
 */
export function ThanksView({
  left,
  gift,
  back,
  showPreview,
  previewLabel,
  google,
  showSample,
}: {
  left: React.ReactNode;
  gift: React.ReactNode;
  back: React.ReactNode;
  showPreview: boolean;
  previewLabel: string;
  google: Google | null;
  showSample: boolean;
}) {
  const [story, setStory] = useState<ReviewHandoff | null>(null);
  useEffect(() => setStory(readReviewHandoff() ?? (showSample ? SAMPLE : null)), [showSample]);

  const preview = showPreview && story;
  const googleCard = google && story?.quote ? <GoogleCard google={google} quote={story.quote} /> : null;

  return (
    <div className="lgc-rt__wrap">
      <div className={preview ? 'lgc-rt__top' : 'lgc-rt__top lgc-rt__top--single'}>
        {left}
        {preview && (
          <div className="lgc-rt__panel">
            <p className="lgc-rt__panel-label">{previewLabel}</p>
            <PreviewCard story={story} />
          </div>
        )}
      </div>
      {(googleCard || gift) && (
        <div className={googleCard && gift ? 'lgc-rt__cards' : 'lgc-rt__cards lgc-rt__cards--single'}>
          {googleCard}
          {gift}
        </div>
      )}
      {back}
    </div>
  );
}
