import React from 'react';
import { LandingLayout } from '@components/landing/LandingLayout';

/** Header, footer and back-to-top can be hidden per page ("Landing Page" document → Layout tab). */
export default function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ uid: string }> }) {
  return (
    <LandingLayout kind={{ type: 'landing_page', base: '/products' }} params={params}>
      {children}
    </LandingLayout>
  );
}
