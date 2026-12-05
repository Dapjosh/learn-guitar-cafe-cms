import React from 'react';
import { createClient } from '@/prismicio';
import { SiteFooter, SiteHeader } from '@components/layout/SiteChrome';

/**
 * Product landing pages can hide the site header, footer and back-to-top button
 * (Landing Page document → Layout tab), e.g. for a focused sales page.
 */
export default async function LandingLayout({ children, params }: { children: React.ReactNode; params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  // Same request as the page's, so Next.js only fetches it once
  const page = await createClient()
    .getByUID('landing_page' as any, uid)
    .catch(() => null);
  const d = (page?.data ?? {}) as any;

  return (
    <>
      {d.show_header !== false && <SiteHeader />}
      {children}
      <SiteFooter showFooter={d.show_footer !== false} showBackToTop={d.show_back_to_top !== false} />
    </>
  );
}
