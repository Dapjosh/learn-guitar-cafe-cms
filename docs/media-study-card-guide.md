# Media Study Card: interactive tabs and Bunny copies

## For editors

### 1. Prepare the Guitar Pro file
1. In Guitar Pro 7 or 8, add your MP3 as the **audio track**. It must be saved inside the file, not linked from YouTube.
2. Line the audio up with the score using **sync points**. Put one at the start of Bar 1 and more wherever the tempo drifts.
3. If the recording has a 4-click count-in, leave it in the audio before Bar 1. The player plays the clicks while the cursor waits at Bar 1.
4. Save as `.gp`.

No audio in the file? The card plays the tab with a built-in synth, after a one-bar count-in.

### 2. Add it to the post
In the Media Study Card slice:

| Field | What to do |
|---|---|
| Video | Upload a video file, or paste a Bunny, YouTube or Vimeo link. Uploaded videos are copied to Bunny Stream |
| Guitar Pro File | Upload the `.gp`, or paste its Bunny link |
| Track Number | Which track to show (1 is the first) |
| Show | TAB only, or TAB + notation |
| Bars per Line | Separate settings for desktop and phones |
| Scroll Along While Playing | Keeps the current bar on screen |
| Audio Chapters | Times are in the audio, so **include the count-in** |
| Backing Track to Download | Optional guitar-free MP3 |
| PDF to Download | Optional, e.g. the tab as a PDF |
| Downloads Bar Text | Optional text beside the buttons, e.g. "Practise offline" |
| Bar 1 Starts at | Only for files with audio but no sync points |

If Prismic refuses a `.gp` upload, rename the file from `.gp` to `.zip` and upload that. It works the same.

Both downloads appear side by side in a bar at the bottom of the card, below the tab.

When a Guitar Pro file is set, its own audio plays and the **Audio File** and **Practice Tab** fields are kept as a backup. They show only if the Guitar Pro file can't be opened.

### 3. Publish
Files uploaded to Prismic are copied to Bunny when the document is published. Until the copy is ready, the page uses the Prismic file, so nothing breaks.

An uploaded video goes to **Bunny Stream**. Bunny downloads and converts it, which can take a few minutes for a long video. The page plays the Prismic file until Bunny is finished, then switches to Bunny's player within about a minute.

### If something looks wrong

| Problem | Check |
|---|---|
| The plain player and tab image appear instead of the tab | The Guitar Pro file couldn't be opened. Check the file, or the Bunny setting in step 3 below |
| A synth plays instead of the recording | The audio isn't saved inside the `.gp` file |
| The cursor drifts | Add more sync points in Guitar Pro |
| The wrong instrument shows | Change the Track Number |
| The waveform is a plain line | Normal for synth playback |

The small "♪ alphaTab.net" on longer tabs is alphaTab's credit. It must stay visible; hiding it needs the project's permission: https://alphatab.net/docs/attribution

## For developers

### 1. Bunny
1. Create a **Storage Zone**, or use an existing one, connected to the pull zone (`learn-guitar-cafe.b-cdn.net`). The pull zone's origin must be this storage zone.
2. Copy its name and **password** (Storage → FTP & API access). The read-only password won't work.
3. In the pull zone's CORS settings, add `gp, gp3, gp4, gp5, gpx, zip, mp3, pdf` to the allowed extensions.

### 2. Netlify environment variables

| Name | Value |
|---|---|
| `BUNNY_STORAGE_ZONE` | Storage zone name |
| `BUNNY_STORAGE_PASSWORD` | Storage zone password |
| `BUNNY_CDN_URL` | `https://learn-guitar-cafe.b-cdn.net` |
| `BUNNY_STORAGE_HOST` | Only if the main region isn't Frankfurt, e.g. `ny.storage.bunnycdn.com` |
| `BUNNY_SYNC_SECRET` | A long random phrase |
| `BUNNY_STREAM_API_KEY` | Stream → your library → API → API key (for videos) |
| `BUNNY_STREAM_LIBRARY_ID` | Stream → your library → API → Library ID |

Redeploy after adding them.

### 3. Prismic webhook
Add a **second** webhook and leave the existing `/api/revalidate` one as it is:

- **URL:** `https://lgc-cms.netlify.app/api/bunny-sync`
- **Secret:** the same value as `BUNNY_SYNC_SECRET`
- **Trigger:** documents published

The webhook log shows what happened:

| Code | Meaning |
|---|---|
| 200 | Done. The response lists each file as `copied` or `already there` |
| 401 | The secret doesn't match |
| 502 | A copy failed. Publish again to retry |
| 503 | The environment variables aren't set |

To copy files from documents that are already published:

```
curl -X POST https://lgc-cms.netlify.app/api/bunny-sync \
  -H "Content-Type: application/json" \
  -d '{"secret":"YOUR_SECRET","all":true}'
```

### How it behaves
- Only Media Study Card uploads are copied: Guitar Pro, audio, backing track and PDF files go to Bunny Storage, and videos go to Bunny Stream. Web links and other slices are ignored.
- Videos are named `lgc-<code> <file name>` in Bunny Stream so the site can find them. Don't rename them.
- The limit is 100 MB per file.
- Copies are stored in `media-study-cards/` and never deleted, including after a document is unpublished. A replaced file gets a new folder.
- alphaTab's files are in `public/alphatab/<version>/`. After upgrading the package, run `node scripts/copy-alphatab.mjs` and update `ALPHATAB_VERSION` in `src/slices/MediaStudyCard/alphatab-loader.ts`.
- alphaTab is licensed under MPL-2.0. Keep the licence files in `public/alphatab`.
