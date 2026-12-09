import React from 'react';
import { chaptersFromGroup, parseVideoSource, urlFromField } from '@components/media/media-utils';
import { getBunnyChapters } from '@/utils/bunny';
import { studyCardFileUrls } from '@/utils/bunny-storage';
import { streamEmbedUrl } from '@/utils/bunny-stream';
import { StudyCardView } from './StudyCardView';

import type { JSX } from 'react';

/**
 * Props for `MediaStudyCard`.
 */
export type MediaStudyCardProps = {
  slice: any;
  index?: number;
  slices?: readonly any[] | any[];
  context?: any;
};

/**
 * Component for "MediaStudyCard" Slices: a lesson card with a video (chapter tabs),
 * a play-along audio track (chapters, waveform, tempo), an interactive Guitar Pro tab and a practice tab.
 * Video chapters come from the CMS, or automatically from Bunny Stream.
 */
const MediaStudyCard = async ({ slice, context }: MediaStudyCardProps): Promise<JSX.Element> => {
  const primary = (slice?.primary || {}) as any;

  // An uploaded video plays from Bunny Stream once Bunny has converted it, otherwise from Prismic
  const uploaded = urlFromField(primary.video);
  const video = parseVideoSource((await streamEmbedUrl(uploaded)) || uploaded);
  let videoChapters = chaptersFromGroup(primary.video_chapters);
  if (videoChapters.length === 0 && video?.provider === 'bunny' && primary.use_bunny_chapters !== false) {
    videoChapters = await getBunnyChapters(video.libraryId, video.id);
  }

  // Uploaded files are served from Bunny once they've been copied there (see /api/bunny-sync)
  const [audioUrls, gpUrls, backingUrls, pdfUrls] = await Promise.all(
    [primary.audio_file, primary.gp_file, primary.backing_track, primary.pdf_file].map(studyCardFileUrls)
  );
  const audioChapters = chaptersFromGroup(primary.audio_chapters);

  return (
    <StudyCardView
      sliceType={slice.slice_type}
      variation={slice.variation}
      primary={primary}
      video={video}
      videoChapters={videoChapters}
      audioUrls={audioUrls}
      gpUrls={gpUrls}
      backingUrls={backingUrls}
      pdfUrls={pdfUrls}
      audioChapters={audioChapters}
      inPost={!!context?.inPost}
    />
  );
};

export default MediaStudyCard;
