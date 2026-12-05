import React, { Suspense } from 'react';
import { BackToTop, MainNavbar } from '@lgc_cms/layout';
import logo from '@assets/lgc.png';
import { createClient } from '@/prismicio';
import { Footer } from '@lgc_cms/layout/server';
import { SliceZone } from '@prismicio/react';
import { components } from '@/slices';

/** Site menu header (from the Navigation document). */
export async function SiteHeader() {
  const navigation = await createClient().getSingle('navigation').catch(() => null);
  return <MainNavbar navigation={navigation?.data} logo={logo} />;
}

/** Site footer (Footer slice in the `footer` document, or the legacy footer) and the back-to-top button. */
export async function SiteFooter({ showFooter = true, showBackToTop = true }: { showFooter?: boolean; showBackToTop?: boolean }) {
  if (!showFooter && !showBackToTop) return null;
  const client = createClient();
  const [navigation, settings, footer] = await Promise.all([
    client.getSingle('navigation').catch(() => null),
    client.getSingle('settings').catch(() => null),
    client.getSingle('footer' as any).catch(() => null),
  ]);
  const footerSlices = (footer?.data as any)?.slices ?? [];
  // Scroll-to-top colours are set on the Footer slice (falls back to brand colours)
  const footerPrimary = footerSlices.find((s: any) => s.slice_type === 'footer')?.primary ?? {};

  return (
    <Suspense>
      {showFooter &&
        (footerSlices.length > 0 ? (
          <SliceZone slices={footerSlices} components={components} />
        ) : (
          // Legacy footer until a `footer` document is published in Prismic
          <Footer
            navigation={navigation?.data || { links: [] }}
            logo={logo}
            secondaryNavigation={settings?.data?.secondary_navigation}
            social={settings?.data?.social_media}
            copyright={settings?.data?.copyright_line}
          />
        ))}
      {showBackToTop && (
        <BackToTop
          bgColor={footerPrimary.back_to_top_bg_color}
          iconColor={footerPrimary.back_to_top_icon_color}
          hoverBgColor={footerPrimary.back_to_top_hover_bg_color}
          hoverIconColor={footerPrimary.back_to_top_hover_icon_color}
        />
      )}
    </Suspense>
  );
}
