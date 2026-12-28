import React from 'react';
import { createClient } from '@/prismicio';
import { SiteFooter, SiteHeader } from '@components/layout/SiteChrome';

/** Header, footer and back-to-top can be hidden (Guitar Vision Upload document → Layout tab). */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const page = await createClient()
    .getSingle('guitar_vision_upload_page' as any)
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
