import React from 'react';
import { asLink, isFilled } from '@prismicio/client';
import { cn } from '@lgc_cms/util';
import { LineIcon } from '@components/slice-ui/line-icons';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { RetroFontLink } from '@components/slice-ui/retro-heading';
import { ReviewUploader, type ReviewTexts } from './ReviewUploader';

import type { JSX } from 'react';

/**
 * Props for `VideoReviewForm`.
 */
export type VideoReviewFormProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const DEFAULT_QUESTIONS = ['Where were you stuck before?', 'What clicked in Paul’s lessons?', 'Would you recommend them to a friend?'];
const DEFAULT_TIPS: [string, string][] = [
  ['Guitar', 'No guitar needed, playing is optional'],
  ['Sun', 'Face a window so the light falls on you'],
  ['Phone', 'Hold your phone sideways'],
  ['Mic', 'Find a quiet room and sit close to the camera'],
  ['Undo', 'Ums are fine, we trim the start and end'],
];

/** Private Guitar Vision check-in: defaults for the cards beside the form. */
const CHECKIN_QUESTIONS = ['A chord progression, lick, or song', 'Something you’re stuck on', 'Both hands clearly in frame'];
const CHECKIN_TIPS: [string, string][] = [
  ['Camera', 'No need to show your face'],
  ['Sun', 'Keep the light source behind the camera'],
  ['Sun', 'Natural outdoor light works great'],
  ['Phone', 'Hold your phone sideways'],
  ['Undo', 'Mistakes are completely fine'],
];

/**
 * Component for "VideoReviewForm" Slices: students record or upload a short video, watch it, add
 * their details and send it straight to Bunny Stream, with tip cards beside the form.
 * "Form purpose" picks a public video review (Student Reviews, with a quote and permission box)
 * or a private Guitar Vision check-in (name, email and a note; emailed to Paul, never shown).
 */
/** Where to go after a video is sent: the chosen link, else the Review Thank-You Page (null: show the message in place). */
export const DEFAULT_THANKS_PATH = '/share-your-story/thank-you';
const thanksUrlFor = (p: any): string | null => {
  if (p.after_send === 'Show a message here') return null;
  return (isFilled.link(p.thank_you_link) && asLink(p.thank_you_link)) || DEFAULT_THANKS_PATH;
};

const VideoReviewForm = ({ slice }: VideoReviewFormProps): JSX.Element => {
  const p = (slice?.primary || {}) as any;
  const checkin = String(p.form_purpose || '').toLowerCase().startsWith('private');
  const retro = String(p.heading_font || '').toLowerCase().startsWith('retro');
  const texts: ReviewTexts = checkin
    ? {
        step1Title: p.step1_title || 'Upload your video',
        step1Subtitle: p.step1_subtitle ?? '',
        dropTitle: p.drop_title || 'Drag & drop your video clip here, or choose a file',
        dropHint: p.drop_hint || `Aim for 2–3 minutes. MP4 or MOV, up to ${p.max_size_mb || 500} MB`,
        recordLabel: p.record_label || 'Record video',
        uploadLabel: p.upload_label || 'Upload a file',
        dropAnywhere: p.drop_anywhere_text || 'or drop a file anywhere in this box',
        rerecordLabel: p.rerecord_label || 'Re-record',
        chooseOtherLabel: p.choose_other_label || 'Choose a different video',
        step2Title: p.step2_title || 'Your details',
        nameLabel: p.name_label || 'Your name',
        namePlaceholder: p.name_placeholder || 'e.g. Mark',
        emailLabel: p.email_label || 'Your email',
        emailPlaceholder: p.email_placeholder || 'you@example.com',
        noteLabel: p.note_label || 'What are you working on? (optional)',
        notePlaceholder: p.note_placeholder || 'e.g. Having trouble muting strings on open G, or just let me know what song/lick you’re working on',
        courseLabel: '',
        coursePlaceholder: '',
        quoteLabel: '',
        quotePlaceholder: '',
        quoteHelp: '',
        consentLabel: '',
        submitLabel: p.submit_label || 'Send my clip to Paul',
        disabledHint: p.disabled_hint || 'Add a video, your name and your email to send',
        readyHint: p.ready_hint || 'Private: only Paul sees your clip',
        successTitle: p.success_title || 'Got it! Your clip is on its way to Paul',
        successMessage: p.success_message || 'He’ll watch it and email you a personal video reply, usually within 48 hours.',
      }
    : {
    step1Title: p.step1_title || 'Record or upload your video',
    step1Subtitle: p.step1_subtitle ?? 'Use the questions on the right if you’re not sure what to say',
    dropTitle: p.drop_title || 'Record a short video, or upload one',
    dropHint: p.drop_hint || `Aim for 30 to 90 seconds. MP4 or MOV, up to ${p.max_size_mb || 500} MB`,
    recordLabel: p.record_label || 'Record video',
    uploadLabel: p.upload_label || 'Upload a file',
    dropAnywhere: p.drop_anywhere_text || 'or drop a file anywhere in this box',
    rerecordLabel: p.rerecord_label || 'Re-record',
    chooseOtherLabel: p.choose_other_label || 'Choose a different video',
    step2Title: p.step2_title || 'Your details',
    nameLabel: p.name_label || 'Your first name and city',
    namePlaceholder: p.name_placeholder || 'e.g. Mark, Brisbane AU',
    courseLabel: p.course_label || 'Course or lesson (optional)',
    coursePlaceholder: p.course_placeholder || 'e.g. Open G Slide Guitar Mastery',
    quoteLabel: p.quote_label || 'A line we can quote (optional)',
    quotePlaceholder: p.quote_placeholder || 'e.g. The 3-string triad map finally made open G make sense',
    quoteHelp: p.quote_help ?? 'Shown under your video. One or two sentences is plenty',
    consentLabel: p.consent_label || 'You can show my video on learnguitarcafe.com, never on social media',
    submitLabel: p.submit_label || 'Send my video to Paul',
    disabledHint: p.disabled_hint || 'Add a video and tick the permission box to send',
    readyHint: p.ready_hint || 'Paul watches every one. We only trim the start and end',
    successTitle: p.success_title || 'Thank you! Your video is on its way to Paul',
    successMessage: p.success_message || 'He watches every one. If we use it on the site, we’ll only trim the start and end.',
  };

  const questions = (Array.isArray(p.questions) ? p.questions : []).map((q: any) => q?.text).filter(Boolean);
  const tips = (Array.isArray(p.tips) ? p.tips : []).filter((t: any) => t?.text).map((t: any) => [t.icon, t.text]);
  const shownQuestions: string[] = questions.length ? questions : checkin ? CHECKIN_QUESTIONS : DEFAULT_QUESTIONS;
  const shownTips: [string, string][] = tips.length ? tips : checkin ? CHECKIN_TIPS : DEFAULT_TIPS;
  const script = p.script_text ?? '“Hi, I’m [name] from [city]. Before Paul’s lessons I was stuck on [slide / open tunings / rhythm]. What clicked was [one thing]. If you’re where I was, give it a go.”';

  const style = {
    '--rv-bg': p.section_bg_color || '#f3efe6',
    '--rv-card': p.card_bg_color || '#fbf9f5',
    '--rv-border': p.card_border_color || '#e7dfd2',
    '--rv-text': p.text_color || '#1c1917',
    '--rv-muted': p.muted_color || '#78716c',
    '--rv-accent': p.accent_color || '#d85d18',
    '--rv-accent-hover': p.accent_hover_color || '#b94c10',
    '--rv-soft': p.accent_soft_color || '#fbe3d4',
    '--rv-drop': p.drop_bg_color || '#f1ebe1',
    ...sectionPaddingStyle(p, 'Large'),
  } as React.CSSProperties;

  const cardHead = (icon: string, title: string) => (
    <p className="lgc-rv__side-title">
      <span className="lgc-rv__side-icon">
        <LineIcon name={icon} className="w-4 h-4" />
      </span>
      {title}
    </p>
  );

  return (
    <section data-slice-type={slice.slice_type} data-slice-variation={slice.variation} id={p.anchor_id || 'send-your-video'} className={cn('lgc-rv px-4 sm:px-6 lg:px-8', sectionPaddingClass, retro && 'lgc-rv--retro')} style={style}>
      {retro && <RetroFontLink />}
      <div className="lgc-rv__layout">
        <ReviewUploader
          texts={texts}
          mode={checkin ? 'checkin' : 'review'}
          maxMb={Math.min(Math.max(Number(p.max_size_mb) || 500, 20), 1024)}
          maxSeconds={Math.min(Math.max(Number(p.max_record_seconds) || 180, 15), 600)}
          // Check-ins: the review thank-you page doesn't fit, so only a chosen link, else the message here
          thanksUrl={checkin ? (p.after_send !== 'Show a message here' && isFilled.link(p.thank_you_link) && asLink(p.thank_you_link)) || null : thanksUrlFor(p)}
        />

        <aside className="lgc-rv__side">
          {p.show_questions !== false && shownQuestions.length > 0 && (
            <div className="lgc-rv__side-card">
              {cardHead(checkin ? 'film' : 'question', p.questions_title || (checkin ? 'What to film' : 'Three questions to answer'))}
              <ol className="lgc-rv__list">
                {shownQuestions.map((q, i) => (
                  <li key={i}>
                    <span className="lgc-rv__list-num">{String(i + 1).padStart(2, '0')}</span>
                    {q}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {!checkin && p.show_script !== false && script && (
            <div className="lgc-rv__side-card">
              {cardHead('quote', p.script_title || 'Not sure how to start? Try this')}
              <p className="lgc-rv__script">{script}</p>
            </div>
          )}
          {p.show_tips !== false && shownTips.length > 0 && (
            <div className="lgc-rv__side-card">
              {cardHead('bulb', p.tips_title || 'Quick recording tips')}
              <ul className="lgc-rv__list">
                {shownTips.map(([icon, text], i) => (
                  <li key={i}>
                    <span className="lgc-rv__list-icon">
                      <LineIcon name={icon || 'check'} className="w-5 h-5" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {checkin && p.show_private !== false && (
            <div className="lgc-rv__side-card lgc-rv__side-card--private">
              {cardHead('lock', p.private_title || '100% Private')}
              <p className="lgc-rv__private">
                {p.private_text || 'Your clip goes directly to my private inbox. It is never shared publicly, never posted on the site, and never seen by anyone else.'}
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};

export default VideoReviewForm;
