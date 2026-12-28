/**
 * What /guitar-vision/upload shows until its "Guitar Vision Upload" document is published in
 * Prismic: a hero and the private check-in form, with the agreed copy.
 */
const text = (t: string) => [{ type: 'paragraph', text: t, spans: [] }];

export const DEFAULT_SLICES = [
  {
    id: 'default-hero',
    slice_type: 'review_hero',
    variation: 'default',
    version: 'initial',
    items: [],
    primary: {
      badge_text: 'Private video check-in',
      badge_icon_preset: 'Dot',
      title: [{ type: 'heading1', text: 'Get a tune-up on your playing', spans: [] }],
      title_font: 'Retro (Fraunces Black)',
      title_size: 'Large',
      description: text('Send a quick 2–3 minute video of what you’re working on. I’ll watch your clip and send back a personal, relaxed video reply with practical tweaks to help your playing.'),
      points: [
        { icon: 'Clock', text: 'Takes just 2–3 minutes' },
        { icon: 'Phone', text: 'Phone or tablet on a music stand is all you need' },
        { icon: 'Lock', text: '100% private — just you and me, never shared' },
      ],
      media_position: 'Right',
      show_vinyl: true,
    },
  },
  {
    id: 'default-form',
    slice_type: 'video_review_form',
    variation: 'default',
    version: 'initial',
    items: [],
    primary: {
      form_purpose: 'Private video check-in (Guitar Vision)',
      heading_font: 'Retro (Fraunces Black)',
      after_send: 'Show a message here',
      anchor_id: 'send-your-clip',
    },
  },
];
