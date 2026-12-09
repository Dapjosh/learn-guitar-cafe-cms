import React from 'react';
import { createClient } from '@/prismicio';
import { listMailerLiteGroups, mailerLiteDefaultGroup } from '@/utils/mailerlite';
import { isBunnyStorageConfigured } from '@/utils/bunny-storage';
import { checkBunnyStream, isBunnyStreamConfigured } from '@/utils/bunny-stream';

type Check = { name: string; state: 'ok' | 'warn' | 'off'; summary: string; details?: React.ReactNode };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const set = (name: string) => !!process.env[name]?.trim();
const why = (error: unknown) => (error instanceof Error ? error.message : 'request failed');
/** p…@example.com: enough to recognise the address without showing it in full */
const mask = (email: string) => email.replace(/^(.).*(@.*)$/, '$1…$2');

async function mailerLite(): Promise<Check> {
  if (!set('MAILERLITE_API_KEY')) return { name: 'MailerLite (sign-up forms)', state: 'off', summary: 'Add MAILERLITE_API_KEY to turn on sign-ups.' };
  try {
    const groups = await listMailerLiteGroups();
    const fallback = mailerLiteDefaultGroup();
    const fallbackName = fallback && groups.find((g) => g.id === fallback)?.name;
    return {
      name: 'MailerLite (sign-up forms)',
      state: fallback && !fallbackName ? 'warn' : 'ok',
      summary: fallback
        ? fallbackName
          ? `Connected. Forms without a group use “${fallbackName}”.`
          : `Connected, but MAILERLITE_GROUP_ID (${fallback}) isn’t one of your groups.`
        : 'Connected. Forms without a group add people to the main list only.',
      details: groups.length ? (
        <table className="lgc-integrations__table">
          <thead>
            <tr>
              <th>Group</th>
              <th>Group ID (paste into Prismic)</th>
              <th>Subscribers</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.id}>
                <td>{g.name}</td>
                <td>
                  <code>{g.id}</code>
                </td>
                <td>{g.active}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No groups yet. Create one in MailerLite to send sign-ups to it.</p>
      ),
    };
  } catch (error) {
    return { name: 'MailerLite (sign-up forms)', state: 'warn', summary: `Key is set, but ${why(error)}.` };
  }
}

async function contactEmail(): Promise<Check> {
  const name = 'Contact form email (Resend)';
  const fromCms = await createClient()
    .getSingle('contact')
    .then((d: any) => String(d?.data?.email_address || '').trim())
    .catch(() => '');
  const to = fromCms || process.env.CONTACT_TO_EMAIL || '';
  const where = EMAIL.test(to) ? `Messages go to ${mask(to)} (${fromCms ? 'Contact document' : 'CONTACT_TO_EMAIL'}).` : 'No recipient: add an email address to the Contact document.';
  if (!set('RESEND_API_KEY')) return { name, state: 'off', summary: `Add RESEND_API_KEY to send messages. ${where}` };
  if (!EMAIL.test(to)) return { name, state: 'warn', summary: where };

  const from = process.env.CONTACT_FROM_EMAIL?.trim() || '';
  const fromDomain = from.match(/@([^>\s]+)>?\s*$/)?.[1]?.toLowerCase();
  if (!fromDomain) {
    return { name, state: 'warn', summary: `${where} Set CONTACT_FROM_EMAIL to an address on your verified Resend domain; Resend’s test sender only delivers to the Resend account’s own email.` };
  }
  try {
    const res = await fetch('https://api.resend.com/domains', { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` }, cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (res.status === 401 || res.status === 403) return { name, state: 'ok', summary: `${where} Key is set (a sending-only key, so the domain can’t be checked from here).` };
    if (!res.ok) throw new Error(`Resend answered ${res.status}`);
    const domain = ((await res.json())?.data || []).find((d: any) => String(d?.name).toLowerCase() === fromDomain);
    if (!domain) return { name, state: 'warn', summary: `${where} ${fromDomain} isn’t a domain in Resend yet.` };
    return domain.status === 'verified'
      ? { name, state: 'ok', summary: `${where} Sending from ${fromDomain} (verified).` }
      : { name, state: 'warn', summary: `${where} ${fromDomain} is “${domain.status}” in Resend: finish verifying it.` };
  } catch (error) {
    return { name, state: 'warn', summary: `${where} Couldn’t check Resend: ${why(error)}.` };
  }
}

async function bunny(): Promise<Check[]> {
  const sync = set('BUNNY_SYNC_SECRET') ? '' : ' Copies start once BUNNY_SYNC_SECRET is set and the Prismic webhook is added.';
  const files: Check = isBunnyStorageConfigured()
    ? { name: 'Bunny Storage (study card files)', state: sync ? 'warn' : 'ok', summary: `Set up.${sync}` }
    : { name: 'Bunny Storage (study card files)', state: 'off', summary: 'Add BUNNY_STORAGE_ZONE, BUNNY_STORAGE_PASSWORD and BUNNY_CDN_URL to copy Guitar Pro, audio and PDF files.' };
  let videos: Check;
  if (!isBunnyStreamConfigured()) {
    videos = { name: 'Bunny Stream (study card videos)', state: 'off', summary: 'Add BUNNY_STREAM_API_KEY and BUNNY_STREAM_LIBRARY_ID to copy uploaded videos.' };
  } else {
    try {
      const count = await checkBunnyStream();
      videos = { name: 'Bunny Stream (study card videos)', state: sync ? 'warn' : 'ok', summary: `Connected (${count} ${count === 1 ? 'video' : 'videos'} in the library).${sync}` };
    } catch (error) {
      videos = { name: 'Bunny Stream (study card videos)', state: 'warn', summary: `Keys are set, but ${why(error)}.` };
    }
  }
  return [files, videos];
}

/** Which services are connected, checked live. Never shows the keys themselves. */
export async function Integrations() {
  const checks = [...(await Promise.all([mailerLite(), contactEmail()])), ...(await bunny())];
  const labels = { ok: 'Working', warn: 'Needs attention', off: 'Not set up' };
  return (
    <details className="lgc-links__group" open>
      <summary className="lgc-links__summary">Integrations</summary>
      <ul className="lgc-links__list">
        {checks.map((c) => (
          <li key={c.name} className="lgc-integrations__item">
            <p className="lgc-links__name">
              <span className={`lgc-integrations__state lgc-integrations__state--${c.state}`}>{labels[c.state]}</span> {c.name}
            </p>
            <p className="lgc-integrations__summary">{c.summary}</p>
            {c.details}
          </li>
        ))}
      </ul>
    </details>
  );
}
