# Connecting MailerLite, Resend and Bunny

Each service works on its own: add its keys to Netlify (Site configuration → Environment variables), then redeploy. All the names are in `.env.example`.

To check what's working, open **`/admin/links?key=<EDITOR_LINKS_KEY>`** → **Integrations**. It tests each service live and never shows the keys.

## MailerLite: sign-up forms
This covers the Lead Form on landing and sales pages, and the footer newsletter.

1. In MailerLite, go to **Integrations → API → Generate new token**. Add it to Netlify as `MAILERLITE_API_KEY`.
2. Redeploy. The Integrations panel then lists your groups with their **group IDs**.
3. Paste a group ID into the **MailerLite Group ID** field of a Lead Form, or of the Footer's newsletter.
4. Optional: set `MAILERLITE_GROUP_ID` to the group used by any form that has no group ID of its own.

If a group ID is wrong, the visitor is still added to your list, just without the group, and Netlify's function log says which ID was refused. For safety, a form only uses a group ID that's on a **published** page (or a draft you're previewing), so visitors can't add themselves to other groups by editing the page. After publishing a new ID, allow about 30 seconds. Without the key, forms say "Sign-up is temporarily unavailable".

To send something to new subscribers, such as a free lesson, create a MailerLite automation triggered by "joins group".

## MailerLite: embedded forms (MailerLite Form slice)
This shows a form you designed in MailerLite (**Forms → Embedded forms**). It needs no API key.

1. In MailerLite, open the form and choose **JavaScript snippet**. In the last part, `<div class="ml-embedded" data-form="aXakWC"></div>`, the form ID is `aXakWC`.
2. Add a **MailerLite Form** slice to the page and paste the form ID, or that whole `<div …>` line, into **MailerLite form ID**.
3. Optional: add a label, title and text beside or above the form.

MailerLite's script loads only on pages with this slice, so there's nothing to add to the site's `<head>`. It also loads any MailerLite pop-ups you've set up, but only on those pages. To use a different form, change the form ID. The form's fields, wording, colours, groups and thank-you message are all edited in MailerLite. The account ID defaults to 380649; change it in the slice, or set `NEXT_PUBLIC_MAILERLITE_ACCOUNT_ID`.

## Custom HTML slice (your own tools and widgets)
Paste HTML, CSS and JavaScript into the slice's code field as **Preformatted** text: a snippet, or a whole page with `<html>`. Scripts from other sites (`<script src="https://…">`) work too.

The code runs in a sealed-off frame (a sandboxed iframe). It can play audio, draw, use buttons and forms, open links and go fullscreen. It can't read the site's cookies or logins, or change the page around it, so a mistake or a bad script stays inside its own box. Because of that, `localStorage` inside the tool only lasts until the page reloads. With **Fit the content** the frame grows and shrinks with the tool; with **Fixed height** the tool scrolls inside its own box.

## Prismic publish webhook (instant updates)
Publishing in Prismic refreshes the site straight away through a webhook to `/api/revalidate`. Without it, pages still update within about 30 seconds.

1. Choose a long random secret (for example, run `openssl rand -hex 32`).
2. Netlify → Environment variables: add it as `PRISMIC_WEBHOOK_SECRET`, then redeploy.
3. Prismic → Settings → Webhooks → your webhook to `https://<your site>/api/revalidate`: paste the same value into **Secret** and save. **Trigger it** should answer "Connected".

Without `PRISMIC_WEBHOOK_SECRET` the webhook is refused, so nobody else can keep emptying the site's cache.

## Site address (sitemap, robots.txt, RSS feed)
`/sitemap.xml`, `/robots.txt` and `/feed.xml` use Prismic **Settings → Canonical Url**, else `NEXT_PUBLIC_SITE_URL`, else `https://www.learnguitarcafe.com`. The sitemap lists every published page automatically, except pages switched to **Hide From Search Engines** and `/share-your-story`.

## Resend: contact form emails
1. Prismic → **Contact** document: fill in **Email Address**, the admin address that receives the messages, and publish. *It's currently empty.*
2. In Resend, add and verify your domain (Domains → Add domain, then the DNS records it lists).
3. Resend → **API Keys** → create a key with sending access. Add it as `RESEND_API_KEY`.
4. Set `CONTACT_FROM_EMAIL` to an address on that domain, e.g. `Learn Guitar Cafe <hello@learnguitarcafe.com>`. Without it, Resend's test sender only delivers to your Resend account's own email.

Each message arrives with the visitor's email as Reply-To, so you can just press Reply.

## Bunny: copies of study card uploads
See `docs/media-study-card-guide.md` for the full steps. In short:

| Variables | What they turn on |
|---|---|
| `BUNNY_STORAGE_ZONE`, `BUNNY_STORAGE_PASSWORD`, `BUNNY_CDN_URL` | Guitar Pro, audio and PDF files are copied to Bunny Storage |
| `BUNNY_STREAM_API_KEY`, `BUNNY_STREAM_LIBRARY_ID` | Uploaded videos are copied to Bunny Stream |
| `BUNNY_SYNC_SECRET` | Required for either, plus a Prismic webhook to `/api/bunny-sync` with the same secret |

## Student video reviews (/share-your-story)
Students record or upload a video. It goes **straight from their browser to Bunny Stream**, into a collection called **Student Reviews**, with a progress bar. Our server never handles the file, so large phone videos can't time it out, and the Bunny API key never reaches the browser. The server creates an empty video and signs an upload permission that's valid for 2 hours.

**Needs:** `BUNNY_STREAM_API_KEY` and `BUNNY_STREAM_LIBRARY_ID`. The collection is created automatically, or you can set `BUNNY_REVIEWS_COLLECTION_ID`.

**In Prismic:**
1. Push the **Review Page** type and the **Review Hero** and **Video Review Form** slices from Slice Machine.
2. Create the Review Page document and add both slices. Every text, colour, limit and sidebar card is editable.
3. On its **Notifications** tab, set who receives the email. If it's empty, the Contact page email is used, then `CONTACT_TO_EMAIL`.

**When a review arrives:** the admin gets an email (needs Resend, see above) with the name, course, quote, permission answer and a link to watch the video. The same details are saved on the video in Bunny, under its "meta tags".

## Private Guitar Vision check-ins (/guitar-vision/upload)
The same uploader in private mode. Students send a 2–3 minute clip with their name, email and an optional note. It goes straight to Bunny Stream, into a separate collection called **Guitar Vision Check-ins**. The page is noindex, kept out of the sitemap and blocked in robots.txt. Check-ins are never shown anywhere on the site.

**Needs:** the same Bunny keys as above. Optional: `BUNNY_CHECKINS_COLLECTION_ID`. Recommended: turn on **Token authentication** in the Stream library and set `BUNNY_STREAM_TOKEN_KEY` to its key. The watch link in the email is then signed and expires after 60 days. Without it, anyone who has the link can watch the video.

**In Prismic:**
1. Push the **Guitar Vision Upload** type and the updated **Review Hero** and **Video Review Form** slices.
2. Create and publish the Guitar Vision Upload document. Until you do, the page uses built-in defaults with the same copy. In the Video Review Form, set **Form purpose** to "Private video check-in" and **Heading font** to "Retro".
3. On its **Notifications** tab, set who receives check-ins. If it's empty, the Contact page email is used, then `CONTACT_TO_EMAIL`.

**When a check-in arrives:** Paul gets an email with the student's name, email, note and the private watch link. Replying to the email goes to the student.

**After checkout:** in ThriveCart, set the Guitar Vision product's success URL to `/guitar-vision/upload` and add that link to the purchase confirmation email. The page itself has no payment check, so anyone with the URL can upload (uploads are rate limited).

**Search engines and AI:** the page sends `noindex` in its meta tag and its `X-Robots-Tag` header, and robots.txt blocks known AI crawlers (GPTBot, ClaudeBot, PerplexityBot, CCBot, Google-Extended and others). Crawlers that ignore robots.txt can't be stopped this way. Keep the page off menus and share its link directly.

**Limits:** MP4, MOV or WebM; the size limit and the longest in-browser recording are set on the slice (default 500 MB and 3 minutes, never over 1 GB). There's a hidden spam trap, and each visitor can start at most 6 uploads an hour. If someone abandons an upload, an empty video can be left in the collection; delete those in Bunny.

## Student stories (Story Wall and Featured Stories)
Each story is a **Story** document in Prismic, published once Paul has approved it. Add a name, place, quote and, for a video story, the Bunny (or YouTube/Vimeo) link. Leave the video empty for a written review. Tag stories (Prismic's document tags, e.g. "Slide guitar") to fill the Story Wall's topic tabs.

For Bunny videos the length is read from Bunny automatically (needs `BUNNY_STREAM_API_KEY`). The cover image is too, if `BUNNY_STREAM_CDN_HOST` is set; otherwise add a Video Cover Image to the story.
