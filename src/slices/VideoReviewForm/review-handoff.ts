/**
 * What the student just sent, handed from the review form to the thank-you page so it can show
 * a preview of their story. Stays in this browser: kept in memory (with the video itself, so it
 * can play) and in sessionStorage (text and a still frame only, so a reload still shows it).
 * Nothing here is sent anywhere.
 */
export type ReviewHandoff = {
  name: string;
  place: string;
  course: string;
  quote: string;
  duration: number | null;
  /** A still frame of the video (JPEG data URL), or null */
  poster: string | null;
  /** The video itself (blob: URL), only while the tab stays open */
  videoUrl: string | null;
  at: number;
};

const KEY = 'lgc-review-thanks';
const MAX_AGE = 6 * 60 * 60 * 1000;
let current: ReviewHandoff | null = null;

/** "Mark, Brisbane AU" → name "Mark", place "Brisbane AU" */
export function splitName(raw: string) {
  const [first, ...rest] = raw.split(',');
  return { name: first.trim(), place: rest.join(',').trim() };
}

export function saveReviewHandoff(handoff: ReviewHandoff) {
  current = handoff;
  const stored = { ...handoff, videoUrl: null };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Storage full or blocked: try again without the still frame
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ ...stored, poster: null }));
    } catch {
      /* the in-memory copy still works */
    }
  }
}

export function readReviewHandoff(): ReviewHandoff | null {
  if (current) return current;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (saved && typeof saved.at === 'number' && Date.now() - saved.at < MAX_AGE) return { ...saved, videoUrl: null };
  } catch {
    /* nothing saved */
  }
  return null;
}

/** A still frame from about a second in (JPEG, up to 640px wide), or null if the browser can't decode the video. */
export function capturePoster(videoUrl: string, timeoutMs = 4000): Promise<string | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    let finished = false;
    const done = (value: string | null) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      resolve(value);
    };
    const timer = window.setTimeout(() => done(null), timeoutMs);
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onerror = () => done(null);
    video.onloadeddata = () => {
      const d = Number.isFinite(video.duration) ? video.duration : 2;
      video.currentTime = Math.min(1, d * 0.25);
    };
    video.onseeked = () => {
      try {
        const width = Math.min(640, video.videoWidth || 640);
        const height = Math.round((width / (video.videoWidth || 16)) * (video.videoHeight || 9));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')!.drawImage(video, 0, 0, width, height);
        done(canvas.toDataURL('image/jpeg', 0.72));
      } catch {
        done(null);
      }
    };
    video.src = videoUrl;
  });
}
