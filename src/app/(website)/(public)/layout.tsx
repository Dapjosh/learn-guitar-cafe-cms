import React from 'react';
import { SiteFooter, SiteHeader } from '@components/layout/SiteChrome';

/** Header and footer for every public page (product landing pages have their own layout). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
