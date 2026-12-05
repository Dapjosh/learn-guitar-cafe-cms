import type { Metadata, ResolvingMetadata } from 'next';
import { LandingPage, landingMetadata, landingStaticParams, type LandingPageType } from '@components/landing/landing-pages';

/** /sales/<uid>: sales pages, built from "Sales Page" documents in Prismic. */
const kind: LandingPageType = { type: 'sales_page', base: '/sales' };
type Props = { params: Promise<{ uid: string }> };

export function generateMetadata(props: Props, parent: ResolvingMetadata): Promise<Metadata> {
  return landingMetadata(kind, props, parent);
}

export default function Page({ params }: Props) {
  return <LandingPage kind={kind} params={params} />;
}

export function generateStaticParams() {
  return landingStaticParams(kind);
}
