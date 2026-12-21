import 'server-only';
import { createClient } from '@/prismicio';

/**
 * MailerLite group IDs typed into Prismic (Lead Form, Footer newsletter: any slice with a
 * "mailerlite_group_id" field). The forms send their group ID from the browser, where a visitor
 * could change it, so the server only accepts IDs that editors actually put on a page.
 */
export type GroupUse = { where: string; id: string };

function collect(docs: any[]): GroupUse[] {
  const out: GroupUse[] = [];
  for (const d of docs) {
    for (const zone of Object.values(d?.data || {})) {
      if (!Array.isArray(zone)) continue;
      for (const s of zone as any[]) {
        const id = String(s?.primary?.mailerlite_group_id ?? '').trim();
        if (s?.slice_type && id) out.push({ where: `${d.type.replace(/_/g, ' ')}${d.uid ? ` “${d.uid}”` : ''} (${s.slice_type.replace(/_/g, ' ')})`, id });
      }
    }
  }
  return out;
}

/** Every group ID on a published page, with where it's used. `fresh` skips the cache (editor status page). */
export async function groupIdsInUse({ fresh = false } = {}): Promise<GroupUse[]> {
  const client = fresh ? createClient({ fetchOptions: { cache: 'no-store' } } as any) : createClient();
  return collect(await client.dangerouslyGetAll());
}

/**
 * The group ID a form sent, if an editor put it on a page; otherwise null (the default group is used).
 * While an editor previews drafts, their draft IDs count too, since the client reads the preview.
 */
export async function allowedGroupId(sent: string | null | undefined): Promise<string | null> {
  const id = String(sent ?? '').trim();
  if (!id) return null;
  try {
    const known = new Set((await groupIdsInUse()).map((u) => u.id));
    if (known.has(id)) return id;
    console.warn(`[mailerlite] A form sent group ${id.slice(0, 40)}, which isn't on any published page, so it was ignored.`);
  } catch (error) {
    // Prismic unreachable: the sign-up still goes through, to the default group
    console.error('[mailerlite] Could not check the group ID against Prismic:', error instanceof Error ? error.message : error);
  }
  return null;
}
