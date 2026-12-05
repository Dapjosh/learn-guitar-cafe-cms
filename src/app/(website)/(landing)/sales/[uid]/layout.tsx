import React from 'react';
import { LandingLayout } from '@components/landing/LandingLayout';

/** Header, footer and back-to-top can be hidden per page ("Sales Page" document → Layout tab). */
export default function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ uid: string }> }) {
  return (
    <LandingLayout kind={{ type: 'sales_page', base: '/sales' }} params={params}>
      {children}
    </LandingLayout>
  );
}
