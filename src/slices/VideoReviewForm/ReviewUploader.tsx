'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LineIcon } from '@components/slice-ui/line-icons';
import { capturePoster, saveReviewHandoff, splitName } from './review-handoff';

export type ReviewTexts = {
  step1Title: string;
  step1Subtitle: string;
  dropTitle: string;
  dropHint: string;
  recordLabel: string;
  uploadLabel: string;
  dropAnywhere: string;
  rerecordLabel: string;
  chooseOtherLabel: string;
  step2Title: string;
  nameLabel: string;
  namePlaceholder: string;
  courseLabel: string;
  coursePlaceholder: string;
  quoteLabel: string;
  quotePlaceholder: string;
  quoteHelp: string;
  consentLabel: string;
  submitLabel: string;
  disabledHint: string;
  readyHint: string;
  successTitle: string;
  successMessage: string;
  /** Private check-in form only */
  emailLabel?: string;
  emailPlaceholder?: string;
  noteLabel?: string;
  notePlaceholder?: string;
};

/** "review": a public video testimonial; "checkin": a private Guitar Vision check-in (name, email, note). */
export type UploaderMode = 'review' | 'checkin';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Clip = { blob: Blob; url: string; name: string; type: string; size: number; recorded: boolean };
type Phase = 'choose' | 'camera' | 'preview';
type Upload = { state: 'idle' | 'starting' | 'uploading' | 'confirming' | 'done' | 'error'; sent: number; total: number; message?: string };

const TYPES: Record<string, string> = { mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp' };
const ACCEPTED = /^video\/(mp4|quicktime|webm|x-m4v|3gpp)$/;

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes > 100 * 1024 * 1024 ? 0 : 1)} MB`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const typeOf = (file: File) => {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const t = (file.type || TYPES[ext] || '').toLowerCase();
  return t === 'video/x-matroska' ? '' : t;
};

/** Phones and tablets get their own camera app (front camera); computers record in the page. */
const prefersNativeCamera = () =>
  typeof window !== 'undefined' &&
  (!navigator.mediaDevices?.getUserMedia ||
    typeof window.MediaRecorder === 'undefined' ||
    (window.matchMedia('(pointer: coarse)').matches && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)));

/**
 * Student video review: record (front camera on phones, webcam in the page on computers) or upload,
 * watch the clip, add details, then upload straight to Bunny Stream with a progress bar.
 */
export const ReviewUploader = ({
  texts: t,
  maxMb,
  maxSeconds,
  thanksUrl,
  mode = 'review',
}: {
  texts: ReviewTexts;
  maxMb: number;
  maxSeconds: number;
  thanksUrl?: string | null;
  mode?: UploaderMode;
}) => {
  const checkin = mode === 'checkin';
  const router = useRouter();
  // Set once the clip is handed to the thank-you page, so its video stays playable there
  const handedOff = useRef(false);
  const poster = useRef<Promise<string | null> | null>(null);
  const [phase, setPhase] = useState<Phase>('choose');
  const [clip, setClip] = useState<Clip | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [problem, setProblem] = useState('');
  const [dragging, setDragging] = useState(false);
  const [details, setDetails] = useState({ name: '', course: '', quote: '', consent: false, email: '', note: '', company_website: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [upload, setUpload] = useState<Upload>({ state: 'idle', sent: 0, total: 0 });

  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const live = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const tusUpload = useRef<{ start: () => void; abort: (b?: boolean) => Promise<void> } | null>(null);
  const permission = useRef<any>(null);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const busy = upload.state === 'starting' || upload.state === 'uploading' || upload.state === 'confirming';

  // --- Choosing a clip ---
  const takeClip = useCallback(
    (blob: Blob, name: string, type: string, recorded: boolean) => {
      if (!ACCEPTED.test(type)) return setProblem('Please choose an MP4 or MOV video.');
      if (blob.size > maxMb * 1024 * 1024) return setProblem(`This video is ${mb(blob.size)}. Please keep it under ${maxMb} MB (a shorter take helps).`);
      if (blob.size === 0) return setProblem('This video is empty. Please try again.');
      setProblem('');
      setDuration(null);
      setClip({ blob, url: URL.createObjectURL(blob), name, type, size: blob.size, recorded });
      poster.current = null;
      setPhase('preview');
      setUpload({ state: 'idle', sent: 0, total: 0 });
      permission.current = null;
    },
    [maxMb]
  );
  const onFile = (file?: File | null, recorded = false) => file && takeClip(file, file.name, typeOf(file), recorded);

  const stopCamera = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  };
  useEffect(() => () => stopCamera(), []);
  // Free the previous clip's memory whenever it's replaced or removed
  useEffect(
    () => () => {
      if (clip && !handedOff.current) URL.revokeObjectURL(clip.url);
    },
    [clip]
  );

  const record = async () => {
    setProblem('');
    if (prefersNativeCamera()) return cameraInput.current?.click();
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
      setPhase('camera');
      setElapsed(0);
    } catch {
      setProblem('We couldn’t open your camera. Allow camera and microphone access in your browser, or upload a video instead.');
    }
  };
  useEffect(() => {
    if (phase === 'camera' && live.current && stream.current) live.current.srcObject = stream.current;
  }, [phase]);

  const startRecording = () => {
    if (!stream.current) return;
    const mime = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream.current, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 2_500_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    rec.onstop = () => {
      const type = (rec.mimeType || mime || 'video/webm').split(';')[0];
      const blob = new Blob(chunks, { type });
      stopCamera();
      setRecording(false);
      takeClip(blob, `my-${checkin ? 'clip' : 'review'}-${new Date().toISOString().slice(0, 10)}.${type.includes('mp4') ? 'mp4' : 'webm'}`, type, true);
    };
    rec.start(1000);
    recorder.current = rec;
    setRecording(true);
  };
  const stopRecording = () => recorder.current?.state === 'recording' && recorder.current.stop();
  const cancelCamera = () => {
    if (recorder.current?.state === 'recording') {
      recorder.current.onstop = null;
      recorder.current.stop();
    }
    stopCamera();
    setRecording(false);
    setPhase(clip ? 'preview' : 'choose');
  };
  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const s = (Date.now() - started) / 1000;
      setElapsed(s);
      if (s >= maxSeconds) stopRecording();
    }, 250);
    return () => window.clearInterval(timer);
  }, [recording, maxSeconds]);

  const discard = () => {
    setClip(null);
    setPhase('choose');
    setUpload({ state: 'idle', sent: 0, total: 0 });
  };

  // --- Sending ---
  const detailsReady = checkin ? !!details.name.trim() && EMAIL.test(details.email.trim()) : !!details.name.trim() && details.consent;
  const canSend = !!clip && detailsReady && !busy && upload.state !== 'done';

  const runUpload = async (p: any) => {
    const { Upload } = await import('tus-js-client');
    setUpload({ state: 'uploading', sent: 0, total: clip!.size });
    await new Promise<void>((resolve, reject) => {
      const u = new Upload(clip!.blob, {
        endpoint: 'https://video.bunnycdn.com/tusupload',
        retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
        chunkSize: 10 * 1024 * 1024,
        storeFingerprintForResuming: false,
        headers: { AuthorizationSignature: p.signature, AuthorizationExpire: String(p.expires), VideoId: p.videoId, LibraryId: String(p.libraryId) },
        metadata: { filetype: clip!.type, title: clip!.name, collection: p.collectionId },
        onProgress: (sent, total) => setUpload((u) => ({ ...u, sent, total })),
        onSuccess: () => resolve(),
        onError: (error) => reject(error),
      });
      tusUpload.current = u;
      u.start();
    });
    setUpload((u) => ({ ...u, state: 'confirming' }));
    const done = await fetch('/api/video-reviews/complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ videoId: p.videoId, token: p.token }) });
    if (!done.ok) throw new Error((await done.json().catch(() => ({})))?.message || 'We couldn’t confirm your video.');
    setUpload((u) => ({ ...u, state: 'done' }));
    if (!thanksUrl) return;
    if (checkin) {
      // Check-ins have no preview page: just open the chosen page
      if (thanksUrl.startsWith('/')) router.push(thanksUrl);
      else window.location.assign(thanksUrl);
      return;
    }
    await openThanks();
  };

  /** Opens the thank-you page with a preview of what was sent (kept in this browser only). */
  const openThanks = async () => {
    const { name, place } = splitName(details.name);
    saveReviewHandoff({
      name,
      place,
      course: details.course.trim(),
      quote: details.quote.trim(),
      duration,
      poster: await (poster.current ?? Promise.resolve(null)),
      videoUrl: clip!.url,
      at: Date.now(),
    });
    handedOff.current = true;
    // Same site: client navigation keeps the video in memory; another site: a normal page load
    if (thanksUrl!.startsWith('/')) router.push(thanksUrl!);
    else window.location.assign(thanksUrl!);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing: Record<string, string> = {};
    if (!clip) missing.video = 'Please record or choose a video.';
    if (checkin) {
      if (!details.name.trim()) missing.name = 'Please add your name.';
      if (!EMAIL.test(details.email.trim())) missing.email = 'Please add your email address, so Paul can send your reply.';
    } else {
      if (!details.name.trim()) missing.name = 'Please add your first name and city.';
      if (!details.consent) missing.consent = 'Please tick the permission box.';
    }
    setErrors(missing);
    if (Object.keys(missing).length || !clip) return;
    // A still frame for the thank-you page's preview, made while the video uploads
    if (thanksUrl && !checkin && !poster.current) poster.current = capturePoster(clip.url);
    try {
      if (!permission.current) {
        setUpload({ state: 'starting', sent: 0, total: clip.size });
        const res = await fetch('/api/video-reviews/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            checkin
              ? { kind: 'checkin', name: details.name, email: details.email.trim(), note: details.note, company_website: details.company_website, size: clip.size, type: clip.type }
              : { name: details.name, course: details.course, quote: details.quote, consent: details.consent, company_website: details.company_website, size: clip.size, type: clip.type },
          ),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrors(body.errors || {});
          throw new Error(body.message || 'Please try again.');
        }
        permission.current = body;
      }
      await runUpload(permission.current);
    } catch (error) {
      setUpload((u) => ({ ...u, state: 'error', message: error instanceof Error ? error.message : 'The upload stopped. Please try again.' }));
    }
  };

  // Warn before leaving mid-upload
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  const percent = upload.total ? Math.min(100, Math.round((upload.sent / upload.total) * 100)) : 0;

  if (upload.state === 'done') {
    return (
      <div className="lgc-rv__card lgc-rv__done" role="status">
        <span className="lgc-rv__done-icon">
          <LineIcon name="check" className="w-7 h-7" />
        </span>
        <h2 className="lgc-rv__h2">{t.successTitle}</h2>
        <p className="lgc-rv__muted">{t.successMessage}</p>
      </div>
    );
  }

  return (
    <form className="lgc-rv__card" onSubmit={submit} noValidate>
      {/* Step 1 */}
      <div className="lgc-rv__step">
        <span className="lgc-rv__num">1</span>
        <div>
          <h2 className="lgc-rv__h2">{t.step1Title}</h2>
          {t.step1Subtitle && <p className="lgc-rv__sub">{t.step1Subtitle}</p>}
        </div>
      </div>

      <input ref={fileInput} type="file" accept="video/mp4,video/quicktime,.mp4,.mov,.m4v" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      <input ref={cameraInput} type="file" accept="video/*" capture="user" hidden onChange={(e) => onFile(e.target.files?.[0], true)} />

      {phase === 'choose' && (
        <div
          className={`lgc-rv__drop${dragging ? ' is-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onFile(e.dataTransfer.files?.[0]);
          }}
        >
          <span className="lgc-rv__drop-icon">
            <LineIcon name="upload" />
          </span>
          <p className="lgc-rv__drop-title">{t.dropTitle}</p>
          <p className="lgc-rv__muted lgc-rv__small">{t.dropHint}</p>
          <div className="lgc-rv__buttons">
            {/* Check-ins: most people film first, then upload, so "Upload a file" leads */}
            {checkin && (
              <button type="button" className="lgc-rv__btn lgc-rv__btn--filled" onClick={() => fileInput.current?.click()}>
                {t.uploadLabel} <LineIcon name="upload" className="w-4 h-4" />
              </button>
            )}
            <button type="button" className={`lgc-rv__btn${checkin ? '' : ' lgc-rv__btn--filled'}`} onClick={record}>
              {t.recordLabel} <LineIcon name="record" className="w-4 h-4" />
            </button>
            {!checkin && (
              <button type="button" className="lgc-rv__btn" onClick={() => fileInput.current?.click()}>
                {t.uploadLabel} <LineIcon name="upload" className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="lgc-rv__faint">{t.dropAnywhere}</p>
        </div>
      )}

      {phase === 'camera' && (
        <div className="lgc-rv__camera">
          <video ref={live} className="lgc-rv__live" autoPlay muted playsInline />
          {recording && (
            <span className="lgc-rv__rec" aria-live="polite">
              ● {clock(elapsed)} / {clock(maxSeconds)}
            </span>
          )}
          <div className="lgc-rv__camera-bar">
            {recording ? (
              <button type="button" className="lgc-rv__btn lgc-rv__btn--filled" onClick={stopRecording}>
                Stop
              </button>
            ) : (
              <button type="button" className="lgc-rv__btn lgc-rv__btn--filled" onClick={startRecording}>
                Start recording
              </button>
            )}
            <button type="button" className="lgc-rv__btn lgc-rv__btn--light" onClick={cancelCamera}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {phase === 'preview' && clip && (
        <div>
          <video
            key={clip.url}
            src={clip.url}
            className="lgc-rv__preview"
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              // Recordings from some browsers report no length until the end is read
              if (Number.isFinite(v.duration)) setDuration(v.duration);
              else {
                v.currentTime = 1e7;
                v.ontimeupdate = () => {
                  v.ontimeupdate = null;
                  setDuration(v.duration);
                  v.currentTime = 0;
                };
              }
            }}
          />
          <div className="lgc-rv__file">
            <LineIcon name="film" className="w-5 h-5 shrink-0" />
            <div className="lgc-rv__file-text">
              <p className="lgc-rv__file-name">{clip.name}</p>
              <p className="lgc-rv__faint">
                {(clip.name.split('.').pop() || '').toUpperCase()}
                {duration ? ` · ${clock(duration)}` : ''} · {mb(clip.size)}
              </p>
            </div>
          </div>
          {!busy && (
            <div className="lgc-rv__buttons lgc-rv__buttons--left">
              <button type="button" className="lgc-rv__btn lgc-rv__btn--small" onClick={() => (discard(), record())}>
                <LineIcon name="undo" className="w-4 h-4" /> {t.rerecordLabel}
              </button>
              <button type="button" className="lgc-rv__btn lgc-rv__btn--small" onClick={() => (discard(), fileInput.current?.click())}>
                <LineIcon name="upload" className="w-4 h-4" /> {t.chooseOtherLabel}
              </button>
              <button type="button" className="lgc-rv__icon-btn" onClick={discard} aria-label="Remove this video">
                <LineIcon name="trash" className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
      {(problem || errors.video) && (
        <p className="lgc-rv__error" role="alert">
          {problem || errors.video}
        </p>
      )}

      <hr className="lgc-rv__rule" />

      {/* Step 2 */}
      <div className="lgc-rv__step">
        <span className="lgc-rv__num">2</span>
        <h2 className="lgc-rv__h2">{t.step2Title}</h2>
      </div>
      <div className="lgc-rv__grid">
        <label className="lgc-rv__field">
          <span className="lgc-rv__label">
            {t.nameLabel} <span className="lgc-rv__req">*</span>
          </span>
          <input className="lgc-rv__input" value={details.name} maxLength={80} placeholder={t.namePlaceholder} autoComplete={checkin ? 'name' : 'given-name'} aria-invalid={!!errors.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
          {errors.name && <span className="lgc-rv__error">{errors.name}</span>}
        </label>
        {checkin ? (
          <label className="lgc-rv__field">
            <span className="lgc-rv__label">
              {t.emailLabel || 'Your email'} <span className="lgc-rv__req">*</span>
            </span>
            <input className="lgc-rv__input" type="email" inputMode="email" value={details.email} maxLength={160} placeholder={t.emailPlaceholder || 'you@example.com'} autoComplete="email" aria-invalid={!!errors.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} />
            {errors.email && <span className="lgc-rv__error">{errors.email}</span>}
          </label>
        ) : (
        <label className="lgc-rv__field">
          <span className="lgc-rv__label">{t.courseLabel}</span>
          <input className="lgc-rv__input" value={details.course} maxLength={120} placeholder={t.coursePlaceholder} onChange={(e) => setDetails({ ...details, course: e.target.value })} />
        </label>
        )}
      </div>
      {checkin ? (
        <label className="lgc-rv__field">
          <span className="lgc-rv__label">{t.noteLabel || 'What are you working on? (optional)'}</span>
          <textarea className="lgc-rv__input lgc-rv__textarea" value={details.note} maxLength={1500} placeholder={t.notePlaceholder} onChange={(e) => setDetails({ ...details, note: e.target.value })} />
        </label>
      ) : (
        <label className="lgc-rv__field">
          <span className="lgc-rv__label">{t.quoteLabel}</span>
          <textarea className="lgc-rv__input lgc-rv__textarea" value={details.quote} maxLength={600} placeholder={t.quotePlaceholder} onChange={(e) => setDetails({ ...details, quote: e.target.value })} />
          {t.quoteHelp && <span className="lgc-rv__help">{t.quoteHelp}</span>}
        </label>
      )}
      {/* Honeypot: hidden from people */}
      <input className="lgc-rv__hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={details.company_website} onChange={(e) => setDetails({ ...details, company_website: e.target.value })} />
      {!checkin && (
        <>
          <label className="lgc-rv__check">
            <input type="checkbox" checked={details.consent} onChange={(e) => setDetails({ ...details, consent: e.target.checked })} />
            <span>{t.consentLabel}</span>
          </label>
          {errors.consent && <p className="lgc-rv__error">{errors.consent}</p>}
        </>
      )}

      {upload.state !== 'idle' && upload.state !== 'error' ? (
        <div className="lgc-rv__progress-wrap">
          <div className="lgc-rv__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Upload progress">
            <span style={{ width: `${upload.state === 'starting' ? 2 : percent}%` }} />
          </div>
          <p className="lgc-rv__muted lgc-rv__small lgc-rv__center" aria-live="polite">
            {upload.state === 'starting'
              ? 'Getting ready…'
              : upload.state === 'confirming'
                ? 'Almost done…'
                : `Uploading ${percent}% · ${mb(upload.sent)} of ${mb(upload.total)}. Keep this page open.`}
          </p>
        </div>
      ) : (
        <>
          <button type="submit" className="lgc-rv__submit" disabled={!canSend}>
            {upload.state === 'error' ? 'Try again' : t.submitLabel}
          </button>
          {upload.state === 'error' ? (
            <p className="lgc-rv__error lgc-rv__center" role="alert">
              {upload.message}
            </p>
          ) : (
            <p className="lgc-rv__faint lgc-rv__center">{canSend ? t.readyHint : t.disabledHint}</p>
          )}
        </>
      )}
    </form>
  );
};

export default ReviewUploader;
