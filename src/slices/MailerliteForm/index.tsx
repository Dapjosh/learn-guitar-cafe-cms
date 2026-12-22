import React from 'react';
import { isFilled } from '@prismicio/client';
import { PrismicRichText } from '@prismicio/react';
import { cn, resolveHeadingTypography } from '@lgc_cms/util';
import { sectionPaddingClass, sectionPaddingStyle } from '@components/slice-ui/section-style';
import { emptyHint } from '@components/slice-ui/ArticleBlock';
import { MailerliteEmbed } from './MailerliteEmbed';

import type { JSX } from 'react';

/**
 * Props for `MailerliteForm`.
 */
export type MailerliteFormProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

const DEFAULT_ACCOUNT_ID = '380649';

/**
 * The form ID from what the editor typed: either the ID itself ("aXakWC") or MailerLite's
 * whole embed snippet (`<div class="ml-embedded" data-form="aXakWC"></div>`).
 * Only letters, numbers, "-" and "_" are accepted, because the ID goes into a script address.
 */
export function parseFormId(raw: unknown): string | null {
  const text = typeof raw === 'string' ? raw.trim() : '';
  const id = (text.match(/data-form\s*=\s*["']([^"']+)["']/)?.[1] ?? text).trim();
  return /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : null;
}

/** Account ID from the slice, then NEXT_PUBLIC_MAILERLITE_ACCOUNT_ID, then the Learn Guitar Cafe account. Digits only. */
function accountIdFrom(raw: unknown): string {
  for (const v of [raw, process.env.NEXT_PUBLIC_MAILERLITE_ACCOUNT_ID, DEFAULT_ACCOUNT_ID]) {
    const s = typeof v === 'string' ? v.trim() : '';
    if (/^\d{1,12}$/.test(s)) return s;
  }
  return DEFAULT_ACCOUNT_ID;
}

/**
 * Component for "MailerliteForm" Slices: a MailerLite embedded form picked by its form ID, with an
 * optional label, title and text beside or above it. MailerLite's script loads only on pages that
 * have this slice.
 */
const MailerliteForm = ({ slice }: MailerliteFormProps): JSX.Element | null => {
  const p = (slice?.primary || {}) as any;
  const formId = parseFormId(p.form_id);
  if (!formId) {
    return emptyHint(
      p.form_id
        ? 'MailerLite form: that form ID doesn\'t look right. Use the ID from data-form="…", for example aXakWC.'
        : 'MailerLite form: add the form ID (the data-form="…" value from MailerLite\'s embed code).',
    );
  }

  const hasText = Boolean(p.eyebrow || p.title || isFilled.richText(p.text));
  const layout = String(p.layout || '').toLowerCase();
  const stacked = layout.startsWith('text above');
  const formFirst = layout.startsWith('form left');
  const centered = String(p.text_alignment || '').toLowerCase() === 'center';
  const position = String(p.form_position || '').toLowerCase();

  const typo = resolveHeadingTypography({
    size: p.title_size,
    font: p.title_font,
    color: p.title_color,
    fallbackFont: 'Bebas Neue',
    fallbackSize: 'Large',
    fallbackColor: '#1c1917',
  });

  const style = {
    ...sectionPaddingStyle(p, 'Large'),
    '--ml-bg': p.section_bg_color || 'transparent',
    '--ml-text': p.text_color || '#44403c',
    '--ml-eyebrow': p.eyebrow_color || '#d85d18',
    ...(p.form_bg_color ? { '--ml-form-bg': p.form_bg_color } : {}),
    ...(p.form_text_color ? { '--ml-form-text': p.form_text_color } : {}),
  } as React.CSSProperties;

  const embed = (
    <MailerliteEmbed
      formId={formId}
      accountId={accountIdFrom(p.account_id)}
      loadingText={p.loading_text ?? 'Loading the form…'}
      fallbackText={p.fallback_text ?? "The form didn't load. Please refresh the page, or turn off your ad blocker for this site."}
    />
  );

  return (
    <section
      data-slice-type={slice.slice_type}
      data-slice-variation={slice.variation}
      id={p.anchor_id || undefined}
      className={cn(
        'lgc-ml',
        sectionPaddingClass,
        ['left', 'center', 'right'].includes(position) && `lgc-ml--form-${position}`,
        p.form_bg_color && 'lgc-ml--form-bg',
        p.form_text_color && 'lgc-ml--form-text',
      )}
      style={style}
    >
      <div
        className={cn(
          'lgc-ml__wrap',
          hasText && (stacked ? 'lgc-ml__wrap--stacked' : 'lgc-ml__wrap--split'),
          hasText && !stacked && formFirst && 'lgc-ml__wrap--form-first',
        )}
      >
        {hasText && (
          <div className={cn('lgc-ml__copy', centered && 'lgc-ml__copy--center')}>
            {p.eyebrow && <p className="lgc-ml__eyebrow">{p.eyebrow}</p>}
            {p.title && (
              <h2 className={cn(typo.className, 'lgc-ml__title uppercase tracking-tight leading-[0.98]')} style={typo.style}>
                {p.title}
              </h2>
            )}
            {isFilled.richText(p.text) && (
              <div className="lgc-ml__text">
                <PrismicRichText field={p.text} />
              </div>
            )}
          </div>
        )}
        {embed}
      </div>
    </section>
  );
};

export default MailerliteForm;
