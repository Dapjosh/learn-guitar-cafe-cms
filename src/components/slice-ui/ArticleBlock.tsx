import React from 'react';

/** Wrapper for article slices: no own spacing inside a post (the article column handles it), a padded column elsewhere. */
export const ArticleBlock = ({ slice, context, children }: { slice: any; context?: any; children: React.ReactNode }) => (
  <section
    data-slice-type={slice?.slice_type}
    data-slice-variation={slice?.variation}
    className={context?.inPost ? 'w-full font-sans' : 'lgc-article-block font-sans'}
  >
    {children}
  </section>
);

/** Editor hint for an empty slice: shown in development only. */
export const emptyHint = (text: string) =>
  process.env.NODE_ENV === 'production' ? null : <p className="lgc-article-hint">{text}</p>;
