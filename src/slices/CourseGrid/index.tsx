import React from 'react';
import CourseCurriculum from '../CourseCurriculum';
import CourseGridView, { type CourseGridProps } from './CourseGridView';

import type { JSX } from 'react';

export type { CourseGridProps };

/**
 * Component for "CourseGrid" Slices. The "curriculum" variation is the Course Curriculum slice
 * (which fetches its courses on the server); the others are the filterable grid.
 */
const CourseGrid = (props: CourseGridProps): JSX.Element =>
  props.slice?.variation === 'curriculum' ? <CourseCurriculum {...props} /> : <CourseGridView {...props} />;

export default CourseGrid;
