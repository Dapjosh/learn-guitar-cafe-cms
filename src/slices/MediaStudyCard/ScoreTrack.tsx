'use client';

import React, { useEffect, useRef, useState } from 'react';
import type * as AlphaTab from '@coderline/alphatab';
import {
  PlaybackBar,
  useAudioTransport,
  usePeaks,
  type PlaybackBarProps,
  type Transport,
} from './AudioTrack';
import {
  ALPHATAB_BASE,
  audioMime,
  fetchFirst,
  loadAlphaTab,
} from './alphatab-loader';

export type ScoreOptions = {
  /** 1-based track number in the Guitar Pro file */
  track: number;
  showNotation: boolean;
  barsPerRow: number;
  barsPerRowMobile: number;
  scale: number;
  autoScroll: boolean;
  /** Where Bar 1 starts in the audio (seconds). Only used when the file has no sync markers. */
  audioOffset: number;
  colors: {
    sheetBg: string;
    notes: string;
    lines: string;
    cursor: string;
    bar: string;
    border: string;
  };
};

type Props = {
  /** Guitar Pro file: addresses for the same file, tried in order */
  gpUrls: string[];
  options: ScoreOptions;
  bar: PlaybackBarProps;
  /** Replaces the note when the synth plays instead of an MP3 */
  synthNote?: string | null;
  showWaveform: boolean;
  heading?: React.ReactNode;
  /** Shown between the player and the sheet (e.g. the download button) */
  children?: React.ReactNode;
  /** The sheet can't be shown: the card falls back to its audio file and tab image */
  onFailed: () => void;
};

type Phase = 'idle' | 'loading' | 'audio' | 'synth';
const SMALL_SHEET = 560; // px: below this the phone bars-per-line setting applies

/**
 * Interactive tab: the player controls with the Guitar Pro sheet below.
 *
 * With audio inside the .gp file, our own audio element is in charge and alphaTab follows it through
 * the file's sync markers. (alphaTab's own player starts at the first marker, which would skip a
 * recorded count-in.) Without audio, alphaTab's synth plays the tab.
 */
export const ScoreTrack = ({
  gpUrls,
  options,
  bar,
  synthNote,
  showWaveform,
  heading,
  children,
  onFailed,
}: Props) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<AlphaTab.AlphaTabApi | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [forceSynth, setForceSynth] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Embedded audio this browser can't play: use the synth instead
  const audio = useAudioTransport(blobUrl ? [blobUrl] : [], () =>
    setForceSynth(true)
  );
  const peaks = usePeaks(
    blobUrl || undefined,
    showWaveform && phase === 'audio'
  );

  const [synth, setSynth] = useState({ playing: false, time: 0, duration: 0 });
  const tempo = audio.transport.tempo;
  const live = useRef({ tempo, onFailed, options, sync: () => {} });
  live.current.tempo = tempo;
  live.current.onFailed = onFailed;
  live.current.options = options;

  // Wait until the card is near the screen: the tab engine and file are large
  useEffect(() => {
    const root = rootRef.current;
    if (!root || phase !== 'idle') return;
    const io = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setPhase('loading'),
      { rootMargin: '600px' }
    );
    io.observe(root);
    return () => io.disconnect();
  }, [phase]);

  const started = phase !== 'idle';
  const gpKey = gpUrls.join('|');
  const optionsKey = JSON.stringify(options);

  useEffect(() => {
    const host = sheetRef.current;
    if (!started || !host) return;
    const abort = new AbortController();
    let api: AlphaTab.AlphaTabApi | null = null;
    let objectUrl: string | null = null;
    let resize: ResizeObserver | null = null;
    const o = live.current.options;
    setReady(false);

    (async () => {
      const [at, bytes] = await Promise.all([
        loadAlphaTab(),
        fetchFirst(gpUrls, abort.signal),
      ]);
      if (abort.signal.aborted) return;

      const perRow = () =>
        host.clientWidth < SMALL_SHEET ? o.barsPerRowMobile : o.barsPerRow;
      const settings = new at.Settings();
      settings.core.scriptFile = new URL(
        `${ALPHATAB_BASE}/alphaTab.min.js`,
        window.location.href
      ).href;
      settings.core.fontDirectory = `${ALPHATAB_BASE}/font/`;
      settings.display.barsPerRow = perRow();
      settings.display.scale = o.scale;
      settings.display.padding = [16, 8]; // room for the bar numbers
      // No rhythm stems or beams under the tab: they sat on the low string and hid the fret numbers
      settings.notation.rhythmMode = at.TabRhythmMode.Hidden;
      const color = (value: string) => at.model.Color.fromJson(value);
      const res = settings.display.resources;
      for (const [key, value] of [
        ['mainGlyphColor', o.colors.notes],
        ['scoreInfoColor', o.colors.notes],
        ['staffLineColor', o.colors.lines],
        ['barSeparatorColor', o.colors.lines],
        ['barNumberColor', o.colors.cursor],
      ] as const) {
        const parsed = safely(() => color(value));
        if (parsed) (res as any)[key] = parsed;
      }
      // The card already shows the title
      for (const el of [
        'ScoreTitle',
        'ScoreSubTitle',
        'ScoreArtist',
        'ScoreAlbum',
        'ScoreWords',
        'ScoreMusic',
        'ScoreWordsAndMusic',
      ] as const) {
        settings.notation.elements.set(at.NotationElement[el], false);
      }
      settings.player.enableCursor = true;
      settings.player.enableSeekToClick = false; // handled below, so the audio follows
      settings.player.enablePlaybackRangeSelection = false;
      settings.player.scrollMode = at.ScrollMode.Off; // handled below, below the sticky menu

      const score = at.importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
      const track =
        score.tracks[Math.min(Math.max(1, o.track), score.tracks.length) - 1];
      for (const staff of track.staves) {
        // Drums and other parts without strings can only be shown as notation
        if (!staff.isStringed) continue;
        staff.showTablature = true;
        staff.showStandardNotation = o.showNotation;
      }

      const raw = forceSynth ? undefined : score.backingTrack?.rawAudioFile;
      const useAudio = !!raw && raw.length > 0;
      settings.player.playerMode = useAudio
        ? at.PlayerMode.EnabledExternalMedia
        : at.PlayerMode.EnabledSynthesizer;
      if (!useAudio)
        settings.player.soundFont = `${ALPHATAB_BASE}/soundfont/sonivox.sf3`;

      api = new at.AlphaTabApi(host, settings);
      apiRef.current = api;
      const current = api;
      let rendered = false;
      api.error.on((e) => {
        console.error('[study card] Tab error:', e?.message);
        if (!rendered && !abort.signal.aborted) live.current.onFailed();
      });
      api.postRenderFinished.on(() => {
        rendered = true;
      });

      /** Moves playback to a beat, also moving the audio. */
      let allowSeek = false;
      const tickOf = (beat: AlphaTab.model.Beat) => {
        const cache = current.tickCache;
        if (!cache) return null;
        return (
          cache.getMasterBarStart(beat.voice.bar.masterBar) +
          (cache.getRelativeBeatPlaybackRange(beat)?.startTick ??
            beat.playbackStart)
        );
      };
      api.beatMouseUp.on((beat) => {
        const tick = beat ? tickOf(beat) : null;
        if (tick === null) return;
        allowSeek = true;
        current.tickPosition = tick;
        allowSeek = false;
      });

      if (useAudio) {
        objectUrl = URL.createObjectURL(
          new Blob([raw!.slice()], { type: audioMime(raw!) })
        );
        setBlobUrl(objectUrl);

        const markers = score.masterBars
          .flatMap((b) => b.syncPoints || [])
          .map((p) => p.syncPointValue?.millisecondOffset ?? 0);
        const hasMarkers = markers.length > 0;
        const offset = hasMarkers ? 0 : Math.max(0, o.audioOffset) * 1000;
        const startMs = hasMarkers ? Math.max(0, Math.min(...markers)) : offset;
        const output = () =>
          current.player?.output as
            | AlphaTab.synth.IExternalMediaSynthOutput
            | undefined;

        // Our audio element is the master: alphaTab only moves it when a bar is clicked
        const handler: AlphaTab.synth.IExternalMediaHandler = {
          get backingTrackDuration() {
            const d = audio.audioRef.current?.duration ?? 0;
            return Number.isFinite(d) ? d * 1000 - offset : 0;
          },
          get playbackRate() {
            return live.current.tempo / 100;
          },
          set playbackRate(_) {},
          get masterVolume() {
            return 1;
          },
          set masterVolume(_) {},
          seekTo: (ms: number) => {
            if (!allowSeek || !audio.audioRef.current) return;
            audio.audioRef.current.currentTime = (ms + offset) / 1000;
          },
          play: () => {},
          pause: () => {},
        };

        live.current.sync = () => {
          const el = audio.audioRef.current;
          const out = output();
          if (!el || !out || !current.isReadyForPlayback) return;
          if (out.handler !== handler) out.handler = handler;
          const ms = el.currentTime * 1000;
          // During the count-in the cursor waits at Bar 1
          const moving = !el.paused && !el.ended && ms >= startMs;
          const isPlaying =
            current.playerState === at.synth.PlayerState.Playing;
          if (moving && !isPlaying) current.play();
          if (!moving && isPlaying) current.pause();
          out.updatePosition(Math.max(ms, startMs) - offset);
        };
        setPhase('audio');
      } else {
        live.current.sync = () => {};
        api.playerStateChanged.on((e) =>
          setSynth((s) => ({
            ...s,
            playing: e.state === at.synth.PlayerState.Playing,
          }))
        );
        api.playerPositionChanged.on((e) => {
          const speed = current.playbackSpeed || 1;
          setSynth((s) => ({
            ...s,
            time: (e.currentTime * speed) / 1000,
            duration: (e.endTime * speed) / 1000,
          }));
        });
        setPhase('synth');
      }

      api.playerReady.on(() => {
        if (abort.signal.aborted) return;
        current.playbackSpeed = live.current.tempo / 100;
        live.current.sync();
        setReady(true);
      });

      resize = new ResizeObserver(() => {
        const next = perRow();
        if (settings.display.barsPerRow === next) return;
        settings.display.barsPerRow = next;
        current.updateSettings();
        current.render();
      });
      resize.observe(host);
      api.renderScore(score, [track.index]);
    })().catch((error) => {
      if (abort.signal.aborted) return;
      console.error(
        '[study card] The Guitar Pro file could not be shown:',
        error instanceof Error ? error.message : error
      );
      live.current.onFailed();
    });

    return () => {
      abort.abort();
      resize?.disconnect();
      live.current.sync = () => {};
      apiRef.current = null;
      api?.destroy();
      audio.audioRef.current?.pause();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setBlobUrl(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, gpKey, optionsKey, forceSynth]);

  // Cursor follows the audio: often while playing, and after every jump
  const audioRef = audio.audioRef;
  useEffect(() => {
    const el = audioRef.current;
    if (phase !== 'audio' || !el) return;
    const sync = () => live.current.sync();
    const events = [
      'play',
      'pause',
      'seeked',
      'ended',
      'loadedmetadata',
    ] as const;
    events.forEach((name) => el.addEventListener(name, sync));
    const timer = window.setInterval(() => !el.paused && sync(), 50);
    return () => {
      events.forEach((name) => el.removeEventListener(name, sync));
      window.clearInterval(timer);
    };
  }, [phase, audioRef]);

  // One tempo control for audio, synth and cursor
  useEffect(() => {
    const api = apiRef.current;
    if (!api || !ready) return;
    api.playbackSpeed = tempo / 100;
    live.current.sync();
  }, [tempo, ready]);

  const synthTransport: Transport = {
    ...synth,
    tempo,
    setTempo: audio.transport.setTempo,
    toggle: () => {
      const api = apiRef.current;
      if (!api) return;
      // A bar of clicks first, when starting from the top
      if (!synth.playing) api.countInVolume = api.tickPosition <= 0 ? 1 : 0;
      api.playPause();
    },
    seek: (seconds, play) => {
      const api = apiRef.current;
      if (!api) return;
      api.timePosition = (seconds * 1000) / (api.playbackSpeed || 1);
      if (play && !synth.playing) {
        api.countInVolume = 0;
        api.play();
      }
    },
  };
  const transport = phase === 'synth' ? synthTransport : audio.transport;
  const playing = transport.playing;

  // Keep the bar being played on screen, unless the reader is scrolling
  useEffect(() => {
    const host = sheetRef.current;
    if (!playing || !options.autoScroll || !host) return;
    let pausedUntil = 0;
    const rest = () => {
      pausedUntil = Date.now() + 5000;
    };
    window.addEventListener('wheel', rest, { passive: true });
    window.addEventListener('touchmove', rest, { passive: true });
    const timer = window.setInterval(() => {
      const cursor = host.querySelector('.at-cursor-bar');
      if (!cursor || Date.now() < pausedUntil) return;
      const box = cursor.getBoundingClientRect();
      const menu = 130;
      if (
        box.height === 0 ||
        (box.top >= menu && box.bottom <= window.innerHeight - 24)
      )
        return;
      pausedUntil = Date.now() + 900; // let the smooth scroll finish
      window.scrollBy({ top: box.top - menu - 24, behavior: 'smooth' });
    }, 300);
    return () => {
      window.removeEventListener('wheel', rest);
      window.removeEventListener('touchmove', rest);
      window.clearInterval(timer);
    };
  }, [playing, options.autoScroll]);

  const c = options.colors;
  return (
    <div ref={rootRef}>
      {audio.audio}
      <PlaybackBar
        {...bar}
        note={phase === 'synth' ? synthNote : bar.note}
        transport={transport}
        peaks={phase === 'audio' ? peaks : null}
        disabled={!ready}
      />
      {children}
      {heading}
      <div
        className="lgc-sheet"
        style={
          {
            backgroundColor: c.sheetBg,
            borderColor: c.border,
            '--sheet-cursor': c.cursor,
            '--sheet-bar': c.bar,
            '--sheet-notes': c.notes,
          } as React.CSSProperties
        }
      >
        {!ready && (
          <p className="lgc-sheet__loading" role="status">
            Loading tab…
          </p>
        )}
        <div
          ref={sheetRef}
          className="lgc-sheet__score"
          aria-label="Guitar tab. Click a bar to jump to it."
          role="group"
        />
      </div>
    </div>
  );
};

function safely<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}

export default ScoreTrack;
