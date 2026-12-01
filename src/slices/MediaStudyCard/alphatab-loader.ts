import type * as AlphaTab from '@coderline/alphatab';

/** Must match the folder in /public/alphatab (see scripts/copy-alphatab.mjs). */
export const ALPHATAB_VERSION = '1.9.0';
export const ALPHATAB_BASE = `/alphatab/${ALPHATAB_VERSION}`;

export type AlphaTabModule = typeof AlphaTab;

let loading: Promise<AlphaTabModule> | null = null;

/**
 * Loads alphaTab from this site, once per page and only when a tab is needed.
 * A plain script (instead of a bundled import) lets alphaTab find its own file
 * for the background workers that draw the sheet and play the synth.
 */
export function loadAlphaTab(): Promise<AlphaTabModule> {
  loading ??= new Promise<AlphaTabModule>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${ALPHATAB_BASE}/alphaTab.min.js`;
    script.async = true;
    script.onload = () => {
      const mod = (window as any).alphaTab as AlphaTabModule | undefined;
      if (mod) resolve(mod);
      else reject(new Error('alphaTab did not start'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('alphaTab could not be loaded'));
    };
    document.head.appendChild(script);
  }).catch((error) => {
    loading = null; // allow another try
    throw error;
  });
  return loading;
}

/** Downloads the first address that works (e.g. Bunny, then Prismic). */
export async function fetchFirst(urls: string[], signal: AbortSignal): Promise<Uint8Array> {
  let last: unknown = new Error('No file');
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    } catch (error) {
      if (signal.aborted) throw error;
      last = error;
    }
  }
  throw last;
}

/** Audio type from the file's first bytes: browsers need it to play audio taken out of a .gp file. */
export function audioMime(bytes: Uint8Array): string {
  const ascii = (from: number, to: number) => String.fromCharCode(...Array.from(bytes.subarray(from, to)));
  if (ascii(0, 4) === 'OggS') return 'audio/ogg';
  if (ascii(0, 4) === 'RIFF') return 'audio/wav';
  if (ascii(0, 4) === 'fLaC') return 'audio/flac';
  if (ascii(4, 8) === 'ftyp') return 'audio/mp4';
  return 'audio/mpeg';
}
