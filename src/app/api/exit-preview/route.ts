import { NextRequest } from 'next/server';
import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { cookie } from '@prismicio/client';
import { exitPreview } from '@prismicio/next';

/** Ends a preview. The Prismic toolbar expects JSON; the "Exit preview" link (?redirect=1) returns to the site. */
export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.has('redirect')) {
    (await draftMode()).disable();
    (await cookies()).delete(cookie.preview);
    redirect('/');
  }
  return exitPreview();
}
