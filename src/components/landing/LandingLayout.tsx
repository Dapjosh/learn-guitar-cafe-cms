import React from 'react';
import { SiteFooter, SiteHeader } from '@components/layout/SiteChrome';
import { getLandingPage, type LandingPageType } from './landing-pages';

/**
 * Landing and sales pages can hide the site header, footer and back-to-top button
 * (the document's Layout tab), e.g. for a focused sales page.
 */
export async function LandingLayout({ kind, children, params }: { kind: LandingPageType; children: React.ReactNode; params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  // Same request as the page's, so Next.js only fetches it once
  const page = await getLandingPage(kind, uid);
  const d = (page?.data ?? {}) as any;

  return (
    <>
      {d.show_header !== false && <SiteHeader />}
      {children}
      <SiteFooter showFooter={d.show_footer !== false} showBackToTop={d.show_back_to_top !== false} />
    </>
  );
}
