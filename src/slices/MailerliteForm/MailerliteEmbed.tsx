'use client';

import React, { useEffect, useRef, useState } from 'react';

const SCRIPT_SRC = 'https://assets.mailerlite.com/js/universal.js';
const JSONP_HOST = 'https://assets.mailerlite.com';
/** How long to wait before telling the visitor the form didn't load (blocked or offline). */
const GIVE_UP_MS = 12000;

type Props = {
  formId: string;
  accountId: string;
  loadingText: string;
  fallbackText: string;
};

/**
 * One MailerLite embedded form (`<div class="ml-embedded" data-form="…">`).
 *
 * MailerLite's universal script is added only when this component is on the page. When it first
 * loads it fills every `.ml-embedded` box on the page by itself. It never looks again, so when the
 * visitor reaches a page through a link inside the site (the script is already loaded), this
 * component asks MailerLite for its form directly, the same way the script does.
 */
export function MailerliteEmbed({ formId, accountId, loadingText, fallbackText }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const w = window as any;

    // Watch for MailerLite filling the box
    const done = () => el.childElementCount > 0;
    const observer = new MutationObserver(() => {
      if (done()) {
        setState('ready');
        observer.disconnect();
      }
    });
    observer.observe(el, { childList: true });
    const timer = window.setTimeout(() => !done() && setState('failed'), GIVE_UP_MS);

    if (done()) {
      setState('ready');
    } else if (!document.querySelector(`script[src="${SCRIPT_SRC}"]`)) {
      // First MailerLite form on this visit: add the script; it fills this box when it loads
      w.ml =
        w.ml ||
        function (...args: unknown[]) {
          (w.ml.q = w.ml.q || []).push(args);
        };
      w.ml('account', accountId);
      const s = document.createElement('script');
      s.async = true;
      s.src = SCRIPT_SRC;
      document.head.appendChild(s);
    } else if (typeof w.ml?.fn?.renderEmbeddedForm === 'function') {
      // Script already running (page reached by a link inside the site): fetch this form ourselves
      const s = document.createElement('script');
      s.async = true;
      s.src = `${JSONP_HOST}/jsonp/${accountId}/forms/${formId}?callback=ml.fn.renderEmbeddedForm`;
      s.onload = () => s.remove();
      document.head.appendChild(s);
    }
    // Otherwise the script is still loading and will fill this box itself

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [formId, accountId]);

  return (
    <div className="lgc-ml__embed">
      {/* MailerLite writes the form into this box; React must never put children in it */}
      <div ref={box} key={formId} className="ml-embedded" data-form={formId} />
      {state === 'loading' && loadingText && (
        <p className="lgc-ml__status" role="status">
          <span className="lgc-ml__spinner" aria-hidden="true" />
          {loadingText}
        </p>
      )}
      {state === 'failed' && fallbackText && <p className="lgc-ml__status lgc-ml__status--failed">{fallbackText}</p>}
    </div>
  );
}
