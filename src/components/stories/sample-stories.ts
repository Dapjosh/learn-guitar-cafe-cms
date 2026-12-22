import type { StoryCard } from './story-types';

/** Example stories for Slice Machine and local development only (never shown on the live site). */
const story = (id: string, kind: 'video' | 'written', name: string, place: string, course: string, quote: string, duration = '', tags: string[] = []): StoryCard => ({
  id,
  kind,
  name,
  place,
  course,
  quote,
  avatar: null,
  rating: kind === 'written' ? 5 : 0,
  tags,
  video: kind === 'video' ? { type: 'embed', src: 'about:blank' } : null,
  poster: null,
  duration,
});

export const SAMPLE_STORIES: StoryCard[] = [
  story('s1', 'video', 'Mark D.', 'Brisbane, AU', 'Open G Slide Guitar Mastery', 'The 3-string triad map finally made open G make sense. I stopped guessing where the chords were.', '0:42', ['Slide guitar', 'Open tunings']),
  story('s2', 'written', 'Lisa M.', 'Wellington, New Zealand', '', 'I’m 62 and had never touched a slide. Paul is patient and clear, and never makes you feel slow.', '', ['Slide guitar']),
  story('s3', 'video', 'Tom W.', 'Leeds, UK', 'Delta Blues Essentials', 'Paul breaks every lick down slow enough to follow. The backing tracks make practice feel like playing.', '1:12'),
  story('s4', 'written', 'Antonio D.', 'Rome, Italy', '', 'After buying Paul’s Open D course, everything finally clicked. Having every course in one place is great value.', '', ['Open tunings']),
  story('s5', 'video', 'Sandra K.', 'Ontario, CA', 'Open D Blues & Fingerstyle', 'Thirty years in standard tuning. Two weeks in open D and I was writing my own little blues tunes.', '0:58', ['Open tunings', 'Fingerstyle']),
  story('s6', 'written', 'James T.', 'Perth, Australia', '', 'Paul explains tone and feel better than anybody. My slide playing finally sounds like a record instead of years of bad habits.', '', ['Slide guitar']),
  story('s7', 'video', 'Greg H.', 'Austin, US', 'Slide Setup & Tuning Masterclass', 'My slide finally sounds in tune. The lesson on muting behind the slide was worth it on its own.', '0:51', ['Slide guitar']),
  story('s8', 'written', 'Rob P.', 'Cork, Ireland', '', 'The TABs are clean and the backing tracks come in the keys I need. I practise more because it’s fun now.', '', ['Fingerstyle']),
  story('s9', 'video', 'Priya S.', 'Toronto, CA', 'All-Access member', 'I watch the replays on my lunch break. The vault has an answer for nearly every question I’ve had.', '0:47'),
  story('s10', 'written', 'Dave R.', 'Glasgow, UK', '', 'Clear, friendly and no filler. Exactly what I needed to get unstuck.', ''),
];
