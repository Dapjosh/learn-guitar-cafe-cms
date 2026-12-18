/**
 * Adds (or updates) a subscriber in MailerLite, into a group when one is given.
 * Server-only. Needs MAILERLITE_API_KEY; MAILERLITE_GROUP_ID is the group used when a form has none.
 * Re-subscribing an existing email is fine: MailerLite updates it and keeps its other groups.
 */
type Result = { ok: true } | { ok: false; reason: 'not-configured' | 'invalid' | 'failed' };

const API = 'https://connect.mailerlite.com/api';

/** Group IDs are numbers; anything else (a group name, a typo) is ignored. */
const cleanGroup = (value?: string | null) => (value && /^\d{1,30}$/.test(value.trim()) ? value.trim() : null);

export const mailerLiteDefaultGroup = () => cleanGroup(process.env.MAILERLITE_GROUP_ID);

async function send(apiKey: string, body: object) {
  return fetch(`${API}/subscribers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
}

export async function addMailerLiteSubscriber({ email, name, groupId }: { email: string; name?: string; groupId?: string | null }): Promise<Result> {
  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) {
    console.error('[mailerlite] MAILERLITE_API_KEY is not set; cannot subscribe.');
    return { ok: false, reason: 'not-configured' };
  }

  const group = cleanGroup(groupId) || mailerLiteDefaultGroup();
  if (groupId?.trim() && !cleanGroup(groupId)) console.error('[mailerlite] Group ID is not a number, so it was ignored:', groupId.slice(0, 40));
  const subscriber = { email, ...(name ? { fields: { name } } : {}) };

  try {
    let res = await send(apiKey, { ...subscriber, ...(group ? { groups: [group] } : {}) });
    if (res.ok) return { ok: true }; // 201 new, 200 already on the list

    if (res.status === 422) {
      const body = await res.json().catch(() => ({}));
      const errors = Object.keys(body?.errors || {});
      if (errors.some((key) => key.startsWith('email'))) return { ok: false, reason: 'invalid' };
      if (group && errors.some((key) => key.startsWith('groups'))) {
        // The group doesn't exist (wrong ID in Prismic or MAILERLITE_GROUP_ID): keep the sign-up, without the group
        // MailerLite's own words help tell a typo from a key that belongs to another account
        const reason = JSON.stringify(body?.errors || body?.message || '').slice(0, 300);
        console.error(`[mailerlite] Group ${group} was not accepted (${reason}), so the subscriber was added without it. Check the group ID and that MAILERLITE_API_KEY is from the account that owns the group.`);
        res = await send(apiKey, subscriber);
        if (res.ok) return { ok: true };
      }
      console.error('[mailerlite] Not accepted:', errors.join(', ') || 'no details');
      return { ok: false, reason: 'failed' };
    }
    console.error('[mailerlite] Responded with', res.status, (await res.text().catch(() => '')).slice(0, 300));
  } catch (error) {
    console.error('[mailerlite] Request failed:', error instanceof Error ? error.message : error);
  }
  return { ok: false, reason: 'failed' };
}

/** One subscriber's status and groups, as MailerLite has them (for the editor status page). */
export async function lookupMailerLiteSubscriber(email: string): Promise<{ found: boolean; status?: string; groups?: { id: string; name: string }[] }> {
  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) throw new Error('MAILERLITE_API_KEY is not set');
  const res = await fetch(`${API}/subscribers/${encodeURIComponent(email)}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404) return { found: false };
  if (!res.ok) throw new Error(res.status === 401 ? 'the API key was refused' : `MailerLite answered ${res.status}`);
  const d = (await res.json())?.data || {};
  return { found: true, status: d.status, groups: (d.groups || []).map((g: any) => ({ id: String(g.id), name: String(g.name) })) };
}

/** Groups in the MailerLite account (for the editor status page). */
export async function listMailerLiteGroups(): Promise<{ id: string; name: string; active: number }[]> {
  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) throw new Error('MAILERLITE_API_KEY is not set');
  const res = await fetch(`${API}/groups?limit=1000&sort=name`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(res.status === 401 ? 'the API key was refused' : `MailerLite answered ${res.status}`);
  const body = await res.json();
  return (body.data || []).map((g: any) => ({ id: String(g.id), name: String(g.name), active: Number(g.active_count) || 0 }));
}
