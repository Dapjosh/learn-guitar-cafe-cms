import React from 'react';
import { draftMode } from 'next/headers';
import { asLink, isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { PrismicNextLink } from '@prismicio/next';
import { cn, resolveHeadingTypography } from '@lgc_cms/util';
import { LineIcon } from '@components/slice-ui/line-icons';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { ThanksView } from './ThanksView';

import type { JSX } from 'react';

/**
 * Props for `ReviewThanks`.
 */
export type ReviewThanksProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const DEFAULT_STEPS: [string, string][] = [
  ['Received', 'Your video and details are safely with us'],
  ['Paul watches it', 'He sees every story himself. We only trim the start and end'],
  ['It goes on the Stories page', 'Shown on learnguitarcafe.com only, never on social media'],
];

/**
 * Component for "ReviewThanks" Slices: the page a student lands on after sending a video review.
 * Next steps beside a preview of their own story (read from their browser, see review-handoff.ts),
 * then a Google review prompt with their quote, a thank-you download and a way back.
 */
const ReviewThanks = async ({ slice }: ReviewThanksProps): Promise<JSX.Element> => {
  const p = (slice?.primary || {}) as any;
  // Editors previewing in Prismic (and Slice Machine) see an example story instead of an empty panel
  const showSample = (await draftMode()).isEnabled || process.env.NODE_ENV !== 'production';

  const titleTypo = resolveHeadingTypography({
    size: p.title_size,
    font: p.title_font,
    color: p.title_color,
    fallbackFont: 'Bebas Neue',
    fallbackSize: 'Extra Large',
    fallbackColor: p.text_color || '#1c1917',
  });
  const steps: [string, string][] = (Array.isArray(p.steps) ? p.steps : []).filter((s: any) => s?.title).map((s: any) => [s.title, s.text || '']);
  const shownSteps = steps.length ? steps : DEFAULT_STEPS;
  const badgeIcon = p.badge_icon === 'None' ? null : String(p.badge_icon || 'Check').toLowerCase();

  const style = {
    '--rt-bg': p.section_bg_color || '#f3efe6',
    '--rt-text': p.text_color || '#1c1917',
    '--rt-muted': p.muted_color || '#78716c',
    '--rt-accent': p.accent_color || '#d85d18',
    '--rt-accent-hover': p.accent_hover_color || '#b94c10',
    '--rt-soft': p.accent_soft_color || '#fbe3d4',
    '--rt-badge-bg': p.badge_bg_color || '#ffffff',
    '--rt-num-bg': p.step_number_bg_color || '#1c1917',
    '--rt-num-text': p.step_number_text_color || '#ffffff',
    '--rt-preview-bg': p.preview_bg_color || '#ebe3d7',
    '--rt-card': p.card_bg_color || '#fbf9f5',
    '--rt-border': p.card_border_color || '#e7dfd2',
    '--rt-box': p.copy_box_bg_color || '#f1ebe1',
    ...sectionPaddingStyle(p, 'Large'),
  } as React.CSSProperties;

  const intro = (
    <div className="lgc-rt__intro">
      {isFilled.richText(p.intro) ? (
        <PrismicRichText field={p.intro} />
      ) : (
        <p>Thank you for taking the time. A few honest seconds from you help the next player decide if these lessons are right for them.</p>
      )}
    </div>
  );

  const left = (
    <div className="lgc-rt__main">
      {p.badge_text !== '' && (
        <p className="lgc-rt__badge">
          {badgeIcon && <LineIcon name={badgeIcon} className="w-4 h-4" />}
          {p.badge_text || 'Story received'}
        </p>
      )}
      <h1 className={cn(titleTypo.className, 'lgc-rt__title uppercase tracking-tight leading-[0.98]')} style={titleTypo.style}>
        {p.title || 'Your story is on its way to Paul'}
      </h1>
      {intro}
      {shownSteps.length > 0 && (
        <>
          <p className="lgc-rt__label">{p.steps_label || 'What happens next'}</p>
          <ol className="lgc-rt__steps">
            {shownSteps.map(([title, text], i) => (
              <li key={i}>
                <span className="lgc-rt__num">{i + 1}</span>
                <span>
                  <span className="lgc-rt__step-title">{title}</span>
                  {text && <span className="lgc-rt__step-text">{text}</span>}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );

  const googleUrl = isFilled.link(p.google_review_link) ? asLink(p.google_review_link) : null;
  const gift =
    p.show_gift !== false && isFilled.link(p.gift_file) ? (
      <div className="lgc-rt__card">
        <p className="lgc-rt__card-title">
          <span className="lgc-rt__card-icon">
            <LineIcon name="gift" className="w-4 h-4" />
          </span>
          {p.gift_title || 'A small thank-you from Paul'}
        </p>
        <p className="lgc-rt__card-text">{p.gift_text || 'A backing track and TAB pack to play along with tonight. Yours to keep, whether or not your story goes on the site.'}</p>
        <PrismicNextLink field={p.gift_file} className="lgc-rt__btn lgc-rt__btn--accent" target="_blank" rel="noopener">
          {p.gift_button_label || 'Download the bonus pack'}
          <LineIcon name="download" className="w-4 h-4" />
        </PrismicNextLink>
        {p.gift_meta && <p className="lgc-rt__meta">{p.gift_meta}</p>}
      </div>
    ) : null;

  const back = isFilled.link(p.back_link) ? (
    <div className="lgc-rt__back">
      <PrismicNextLink field={p.back_link} className="lgc-rt__btn lgc-rt__btn--outline">
        {p.back_label || 'Back to your lessons'}
        <LineIcon name="book" className="w-4 h-4" />
      </PrismicNextLink>
    </div>
  ) : null;

  return (
    <section data-slice-type={slice.slice_type} data-slice-variation={slice.variation} className={cn('lgc-rt px-4 sm:px-6 lg:px-8', sectionPaddingClass)} style={style}>
      <ThanksView
        left={left}
        gift={gift}
        back={back}
        showPreview={p.show_preview !== false}
        previewLabel={p.preview_label || 'Preview · how your story will look on the Stories page'}
        google={
          p.show_google !== false && googleUrl
            ? {
                url: googleUrl,
                title: p.google_title || 'Want to post your line publicly too?',
                text: p.google_text || 'Optional. Copy what you wrote and paste it as a Google review. It helps other players find Paul, and it is your words, not your video.',
                buttonLabel: p.google_button_label || 'Open Google reviews',
                copiedText: p.copied_text || 'Copied',
              }
            : null
        }
        showSample={showSample}
      />
    </section>
  );
};

export default ReviewThanks;
