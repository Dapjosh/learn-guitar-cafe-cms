import './global.scss';
import {
  Raleway,
  Mochiy_Pop_One,
  Nunito,
  Inter,
  Anton,
  Bebas_Neue,
  Fraunces,
  Inter_Tight,
} from 'next/font/google';
import { GoogleAnalytics } from '@next/third-parties/google';
import { createClient, repositoryName } from '@/prismicio';
import { asLink, isFilled } from '@prismicio/client';
import { PrismicPreview } from '@prismicio/next';
import { Metadata, ResolvingMetadata } from 'next';
import { draftMode } from 'next/headers';
import { getSiteIcon, siteIconLinks } from '@/utils/site-icon';
import { CookieConsent } from '@lgc_cms/features';
import ClientProviders from '@components/clientProvider';

const raleway = Raleway({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-raleway',
});

const nunito = Nunito({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-nunito',
});

const mochiyPopOne = Mochiy_Pop_One({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-mochiy-pop-one',
});

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-anton',
});

const bebasNeue = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-bebas-neue',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-fraunces',
});

const interTight = Inter_Tight({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter-tight',
});

function isURL(string: string | null | undefined): boolean {
  if (!string) return false;

  const pattern = new RegExp('^(https?|ftp):\\/\\/[^s/$.?#].[^s]*$', 'i');
  return pattern.test(string);
}

export async function generateMetadata(
  _props: any,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const client = createClient();
  const settings = await client.getSingle('settings');
  const defaultImages = ['/share.png'];

  if (settings?.data.share_image?.url) {
    defaultImages[0] = settings?.data.share_image?.url;
  }

  return {
    metadataBase: new URL(
      (isURL(settings.data?.canonical_url) && settings.data?.canonical_url) ||
        // Only use the env domain when it's actually set (otherwise this became "https://undefined")
        (process.env.NEXT_PUBLIC_DOMAIN ? `https://${process.env.NEXT_PUBLIC_DOMAIN}` : null) ||
        'https://www.learnguitarcafe.com'
    ),
    alternates: {
      canonical: '/',
      types: {
        'application/rss+xml': '/feed.xml',
      },
    },
    title:
      settings?.data.meta_title || (await parent).title || 'Learn Guitar Cafe',
    description: settings?.data.meta_description || (await parent).description,
    keywords: settings?.data.meta_keywords || (await parent).keywords || '',
    openGraph: {
      images: [...defaultImages],
    },
    // Site icon from the Settings document (falls back to the files in /public)
    icons: siteIconLinks(getSiteIcon(settings?.data)),
    appleWebApp: {
      startupImage: [
        {
          url: '/splash/apple-splash-640-1136.jpg',
          media:
            '(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/splash/apple-splash-750-1334.jpg',
          media:
            '(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/splash/apple-splash-828-1792.jpg',
          media:
            '(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/splash/apple-splash-1125-2436.jpg',
          media:
            '(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)',
        },
        {
          url: '/splash/apple-splash-1242-2208.jpg',
          media:
            '(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3)',
        },
        {
          url: '/splash/apple-splash-1242-2688.jpg',
          media:
            '(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3)',
        },
        {
          url: '/splash/apple-splash-1536-2048.jpg',
          media:
            '(min-device-width: 768px) and (max-device-width: 1024px) and (orientation: portrait) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/splash/apple-splash-1668-2224.jpg',
          media:
            '(min-device-width: 834px) and (max-device-width: 1112px) and (orientation: portrait) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/splash/apple-splash-1668-2388.jpg',
          media:
            '(min-device-width: 834px) and (max-device-width: 1194px) and (orientation: portrait) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/splash/apple-splash-2048-2732.jpg',
          media:
            '(min-device-width: 1024px) and (max-device-width: 1366px) and (orientation: portrait) and (-webkit-device-pixel-ratio: 2)',
        },
      ],
    },
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
      },
    },
  };
}

export default async function RootLayout(props: {
  children: React.ReactNode;
  modal?: React.ReactNode;
}) {
  // Cookie banner text and privacy link are editable in Settings → Cookie Banner
  const settingsData = (await createClient()
    .getSingle('settings')
    .then((d) => d.data)
    .catch(() => null)) as any;
  const isPreview = (await draftMode()).isEnabled;
  const privacyLink = settingsData?.privacy_policy_link;
  const privacyHref = isFilled.link(privacyLink) ? (asLink(privacyLink) as string | null) : null;

  return (
    <html
      lang="en"
      className={`${interTight.variable} font-sans ${fraunces.variable} ${bebasNeue.variable} ${raleway.variable} ${mochiyPopOne.variable} ${nunito.variable} ${inter.variable} ${anton.variable}`}
      suppressHydrationWarning={true}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700;800;900&family=Inter+Tight:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={'bg-background min-h-screen font-sans antialiased'}>
        {isPreview && (
          <div className="lgc-preview-bar" role="status">
            <span>Previewing a draft</span>
            <a href="/api/exit-preview?redirect=1">Exit preview</a>
          </div>
        )}
        <ClientProviders>{props.children}</ClientProviders>
        {/* Draft previews: only loaded during a preview, so visitors never download the Prismic toolbar */}
        {isPreview && (
          <PrismicPreview repositoryName={repositoryName} />
        )}
        {/* Cookie consent */}
        <CookieConsent
          message={settingsData?.cookie_message}
          privacyHref={privacyHref}
          privacyLabel={settingsData?.privacy_policy_label}
          acceptLabel={settingsData?.cookie_accept_label}
          declineLabel={settingsData?.cookie_decline_label}
        />
      </body>
      {/* Analytics */}
      <GoogleAnalytics
        gaId={process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID || ''}
      />
    </html>
  );
}
