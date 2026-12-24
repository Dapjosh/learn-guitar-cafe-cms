import React from 'react';
import { isFilled } from '@prismicio/client';
import { createClient } from '@/prismicio';
import { CourseCurriculumView, type CourseCurriculumProps } from './CurriculumView';

import type { JSX } from 'react';

export type { CourseCurriculumProps };

/**
 * The course documents picked in a curriculum slice's course list, keyed by document id.
 *
 * Fetched here instead of relying on each page route's `fetchLinks`, so every page type gets the
 * same title, summary, image and "View Course Link" (Catalog tab) as the All Courses page.
 */
export async function getCurriculumCourses(slice: any): Promise<Record<string, { uid: string | null; data: any }>> {
  const ids = Array.from(
    new Set(
      (Array.isArray(slice?.items) ? slice.items : [])
        .map((item: any) => (isFilled.contentRelationship(item?.course) ? item.course.id : null))
        .filter(Boolean) as string[],
    ),
  );
  if (!ids.length) return {};
  try {
    const docs = await createClient().getAllByIDs(ids);
    return Object.fromEntries(docs.map((doc) => [doc.id, { uid: doc.uid ?? null, data: doc.data }]));
  } catch (error) {
    console.error('[CourseCurriculum] Failed to fetch courses', error);
    return {};
  }
}

/**
 * Component for "CourseCurriculum" Slices: fetches the picked courses on the server, then renders
 * the curriculum grid (CurriculumView.tsx).
 */
const CourseCurriculum = async (props: CourseCurriculumProps): Promise<JSX.Element> => (
  <CourseCurriculumView {...props} courses={await getCurriculumCourses(props.slice)} />
);

export default CourseCurriculum;
