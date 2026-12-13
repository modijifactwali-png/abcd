import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Scissors,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import {
  exportVideoMultiFormat,
  formatVideoTimePrecise,
  inspectVideoFile,
  MAX_VIDEO_FILE_BYTES,
  type LoadedVideoMeta,
  type VideoContainerFormat,
  type VideoProcessOutput,
} from '../../lib/videoUtils';

const FILMSTRIP_FRAMES = 14;
const WAVEFORM_BARS = 110;
const MIN_CLIP_SEC = 0.2;

type DragMode = 'start' | 'end' | 'move' | 'playhead' | null;

function parseTimecodeInput(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function formatRulerTick(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  if (sec < 60 && sec % 1 !== 0) {
    return `${m}:${s.toFixed(1).padStart(4, '0')}`;
  }
  return `${m}:${String(Math.floor(s)).padStart(2, '0')}`;
}

export function VideoTrimmerTool() {
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopSelection, setLoopSelection] = useState(true);
  const [muted, setMuted] = useState(false);

  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [waveform, setWaveform] = useState<number[]>([]);

  const [startDraft, setStartDraft] = useState('0:00.0');
  const [endDraft, setEndDraft] = useState('0:10.0');
  const [dragMode, setDragMode] = useState<DragMode>(null);

  const [format, setFormat] = useState<VideoContainerFormat>('mp4');
  const [includeAudio, setIncludeAudio] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [output, setOutput] = useState<VideoProcessOutput | null>(null);
  const [error, setError] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const dragOriginRef = useRef<{
    clientX: number;
    initStart: number;
    initEnd: number;
  }>({ clientX: 0, initStart: 0, initEnd: 0 });

  const totalDur = Math.max(0.5, source?.duration || 10);
  const clipDuration = Math.max(0, endSec - startSec);

  // Sync draft timecode text boxes whenever startSec/endSec update
  useEffect(() => {
    setStartDraft(formatVideoTimePrecise(startSec));
  }, [startSec]);

  useEffect(() => {
    setEndDraft(formatVideoTimePrecise(endSec));
  }, [endSec]);

  // Cleanup object URLs on unmount or source change
  useEffect(() => {
    return () => {
      cancelRef.current?.();
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (output?.url) URL.revokeObjectURL(output.url);
    };
  }, [output?.url]);

  // Smooth 60fps playhead loop & boundary handling while playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const v = videoRef.current;
      if (v) {
        const t = v.currentTime;
        if (t >= endSec - 0.03) {
          if (loopSelection) {
            v.currentTime = startSec;
            setCurrentTime(startSec);
          } else {
            v.pause();
            v.currentTime = endSec;
            setCurrentTime(endSec);
            setIsPlaying(false);
            return;
          }
        } else {
          setCurrentTime(t);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, startSec, endSec, loopSelection]);

  // Generate filmstrip thumbnails + optional audio waveform locally when a video loads
  useEffect(() => {
    if (!source || !source.browserPlayable || !source.duration) {
      setThumbnails([]);
      setWaveform([]);
      return;
    }

    let cancelled = false;
    setLoadingThumbs(true);
    setThumbnails([]);
    setWaveform([]);

    // 1. Extract evenly-spaced filmstrip frames using an offscreen video element
    const extractFrames = async () => {
      const vid = document.createElement('video');
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'auto';
      vid.src = source.url;

      const waitEvent = (ev: string) =>
        new Promise<void>((resolve, reject) => {
          const onOk = () => {
            cleanup();
            resolve();
          };
          const onErr = () => {
            cleanup();
            reject(new Error('Frame decode failed'));
          };
          const cleanup = () => {
            vid.removeEventListener(ev, onOk);
            vid.removeEventListener('error', onErr);
          };
          vid.addEventListener(ev, onOk, { once: true });
          vid.addEventListener('error', onErr, { once: true });
        });

      try {
        await waitEvent('loadeddata');
        if (cancelled) return;

        const aspect = vid.videoWidth && vid.videoHeight ? vid.videoWidth / vid.videoHeight : 16 / 9;
        const thumbH = 88;
        const thumbW = Math.max(64, Math.min(180, Math.round(thumbH * aspect)));
        const canvas = document.createElement('canvas');
        canvas.width = thumbW;
        canvas.height = thumbH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const frames: string[] = [];
        const dur = Math.max(0.2, source.duration);

        for (let i = 0; i < FILMSTRIP_FRAMES; i++) {
          if (cancelled) return;
          const targetT = Math.min(dur - 0.05, Math.max(0, ((i + 0.5) / FILMSTRIP_FRAMES) * dur));
          vid.currentTime = targetT;
          await waitEvent('seeked');
          if (cancelled) return;
          ctx.drawImage(vid, 0, 0, thumbW, thumbH);
          frames.push(canvas.toDataURL('image/jpeg', 0.62));
          if (i === 0 || i % 3 === 2 || i === FILMSTRIP_FRAMES - 1) {
            setThumbnails([...frames]);
          }
        }
      } catch {
        // Non-native or restricted codec — filmstrip degrades cleanly to ruler track
      } finally {
        vid.src = '';
        if (!cancelled) setLoadingThumbs(false);
      }
    };

    // 2. Decode audio peaks for the timeline audio strip (capped at 60MB for responsiveness)
    const extractAudioWaveform = async () => {
      if (source.file.size > 60 * 1024 * 1024) return;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      let ctx: AudioContext | null = null;
      try {
        const buf = await source.file.arrayBuffer();
        if (cancelled) return;
        ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(buf.slice(0));
        if (cancelled) return;
        const channel = decoded.getChannelData(0);
        const blockSize = Math.max(1, Math.floor(channel.length / WAVEFORM_BARS));
        const peaks: number[] = [];
        let maxPeak = 0.001;
        for (let i = 0; i < WAVEFORM_BARS; i++) {
          const offset = i * blockSize;
          let sumSq = 0;
          const step = Math.max(1, Math.floor(blockSize / 64));
          let count = 0;
          for (let j = 0; j < blockSize && offset + j < channel.length; j += step) {
            const sample = channel[offset + j];
            sumSq += sample * sample;
            count++;
          }
          const rms = Math.sqrt(sumSq / Math.max(1, count));
          peaks.push(rms);
          if (rms > maxPeak) maxPeak = rms;
        }
        if (!cancelled) {
          setWaveform(peaks.map((p) => Math.max(0.08, Math.min(1, p / maxPeak))));
        }
      } catch {
        // Video has no audio track or unsupported codec — hide waveform gracefully
      } finally {
        ctx?.close().catch(() => {});
      }
    };

    extractFrames();
    extractAudioWaveform();

    return () => {
      cancelled = true;
    };
  }, [source]);

  const seekTo = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(totalDur, Number(sec.toFixed(2))));
      setCurrentTime(clamped);
      if (videoRef.current) {
        videoRef.current.currentTime = clamped;
      }
    },
    [totalDur]
  );

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if (v.currentTime < startSec || v.currentTime >= endSec - 0.05) {
        v.currentTime = startSec;
        setCurrentTime(startSec);
      }
      v.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }, [startSec, endSec]);

  const setInAtPlayhead = useCallback(() => {
    const next = Math.max(0, Math.min(currentTime, endSec - MIN_CLIP_SEC));
    setStartSec(Number(next.toFixed(2)));
  }, [currentTime, endSec]);

  const setOutAtPlayhead = useCallback(() => {
    const next = Math.min(totalDur, Math.max(currentTime, startSec + MIN_CLIP_SEC));
    setEndSec(Number(next.toFixed(2)));
  }, [currentTime, startSec, totalDur]);

  const stepPlayhead = useCallback(
    (delta: number) => {
      seekTo(currentTime + delta);
    },
    [currentTime, seekTo]
  );

  // Studio keyboard shortcuts when a video is loaded (ignored while typing in inputs)
  useEffect(() => {
    if (!source) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setInAtPlayhead();
      } else if (e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setOutAtPlayhead();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPlayhead(e.shiftKey ? -1 : -0.1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepPlayhead(e.shiftKey ? 1 : 0.1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [source, togglePlay, setInAtPlayhead, setOutAtPlayhead, stepPlayhead]);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setOutput(null);
    setIsPlaying(false);
    try {
      const meta = await inspectVideoFile(f, { allowNonNative: true });
      const dur = Math.max(0.5, Number((meta.duration || 10).toFixed(2)));
      setSource(meta);
      setStartSec(0);
      setEndSec(dur);
      setCurrentTime(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to read video file.');
    }
  };

  const clientXToTime = useCallback(
    (clientX: number): number => {
      const el = trackRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      return Number((ratio * totalDur).toFixed(2));
    },
    [totalDur]
  );

  const startDrag = (mode: Exclude<DragMode, null>, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragMode(mode);
    dragOriginRef.current = {
      clientX: e.clientX,
      initStart: startSec,
      initEnd: endSec,
    };

    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }

    if (mode === 'playhead') {
      seekTo(clientXToTime(e.clientX));
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragMode) return;
    const el = trackRef.current;
    if (!el) return;

    if (dragMode === 'playhead') {
      seekTo(clientXToTime(e.clientX));
      return;
    }

    if (dragMode === 'start') {
      const t = clientXToTime(e.clientX);
      const next = Math.max(0, Math.min(t, endSec - MIN_CLIP_SEC));
      setStartSec(next);
      seekTo(next);
      return;
    }

    if (dragMode === 'end') {
      const t = clientXToTime(e.clientX);
      const next = Math.min(totalDur, Math.max(t, startSec + MIN_CLIP_SEC));
      setEndSec(next);
      seekTo(next);
      return;
    }

    if (dragMode === 'move') {
      const rect = el.getBoundingClientRect();
      const deltaPx = e.clientX - dragOriginRef.current.clientX;
      const deltaSec = (deltaPx / Math.max(1, rect.width)) * totalDur;
      const span = dragOriginRef.current.initEnd - dragOriginRef.current.initStart;
      let nextStart = dragOriginRef.current.initStart + deltaSec;
      if (nextStart < 0) nextStart = 0;
      if (nextStart + span > totalDur) nextStart = totalDur - span;
      const roundedStart = Number(nextStart.toFixed(2));
      const roundedEnd = Number((roundedStart + span).toFixed(2));
      setStartSec(roundedStart);
      setEndSec(roundedEnd);
      seekTo(roundedStart);
    }
  };

  const handlePointerUp = () => {
    if (dragMode) setDragMode(null);
  };

  const commitStartDraft = () => {
    const parsed = parseTimecodeInput(startDraft);
    if (parsed === null) {
      setStartDraft(formatVideoTimePrecise(startSec));
      return;
    }
    const next = Math.max(0, Math.min(parsed, endSec - MIN_CLIP_SEC));
    setStartSec(Number(next.toFixed(2)));
    seekTo(next);
  };

  const commitEndDraft = () => {
    const parsed = parseTimecodeInput(endDraft);
    if (parsed === null) {
      setEndDraft(formatVideoTimePrecise(endSec));
      return;
    }
    const next = Math.min(totalDur, Math.max(parsed, startSec + MIN_CLIP_SEC));
    setEndSec(Number(next.toFixed(2)));
    seekTo(next);
  };

  const trimVideo = async () => {
    if (!source) return;
    const dur = Math.max(MIN_CLIP_SEC, endSec - startSec);
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    setProcessing(true);
    setProgress(0);
    setError('');
    setOutput(null);

    try {
      const res = await exportVideoMultiFormat({
        source,
        outputFormat: format,
        includeAudio,
        startTimeSec: startSec,
        maxDurationSec: dur,
        onProgress: setProgress,
        onStatus: setStatusMsg,
        onRegisterCancel: (fn) => {
          cancelRef.current = fn;
        },
      });
      if (res) setOutput(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Video trimming failed.');
    } finally {
      setProcessing(false);
    }
  };

  // Compute timecode ruler ticks cleanly (6-8 labeled major marks)
  const rulerTicks = useMemo(() => {
    const majorCount = totalDur <= 5 ? 5 : totalDur <= 20 ? 6 : 8;
    const ticks: { pct: number; label: string; major: boolean }[] = [];
    const totalSubdivisions = majorCount * 4;
    for (let i = 0; i <= totalSubdivisions; i++) {
      const pct = (i / totalSubdivisions) * 100;
      const isMajor = i % 4 === 0;
      const sec = (i / totalSubdivisions) * totalDur;
      ticks.push({
        pct,
        label: isMajor ? formatRulerTick(sec) : '',
        major: isMajor,
      });
    }
    return ticks;
  }, [totalDur]);

  const startPct = Math.max(0, Math.min(100, (startSec / totalDur) * 100));
  const endPct = Math.max(startPct, Math.min(100, (endSec / totalDur) * 100));
  const playheadPct = Math.max(0, Math.min(100, (currentTime / totalDur) * 100));

  return (
    <div className="space-y-5">
      {!source ? (
        <FileDropzone
          accept="video/*"
          maxSizeBytes={MAX_VIDEO_FILE_BYTES}
          onFiles={handleFile}
          title="Upload a video clip to trim or cut"
          subtitle="MP4, WebM, MOV, MKV — visual filmstrip timeline with frame-accurate trimming locally in your browser"
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]">
          {/* 1. Studio Header Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5 text-xs">
              <span className="truncate font-semibold text-[var(--text-primary)]">{source.file.name}</span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
              <span className="shrink-0 font-mono tabular-nums text-[var(--text-muted)]">
                {source.width > 0 ? `${source.width}×${source.height}` : 'Video'}
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
              <span className="shrink-0 font-mono tabular-nums text-[var(--text-muted)]">
                {formatBytes(source.file.size)}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-[var(--text-muted)]">
                Selected:{' '}
                <strong className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  {formatVideoTimePrecise(clipDuration)}
                </strong>{' '}
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  / {formatVideoTimePrecise(totalDur)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  cancelRef.current?.();
                  setSource(null);
                  setOutput(null);
                  setIsPlaying(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Change Video
              </button>
            </div>
          </div>

          {/* 2. Cinema Preview Monitor */}
          <div className="relative bg-slate-950">
            <video
              ref={videoRef}
              src={source.url}
              muted={muted}
              playsInline
              onClick={togglePlay}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onTimeUpdate={(e) => {
                if (!isPlaying) setCurrentTime(e.currentTarget.currentTime);
              }}
              className="mx-auto max-h-[360px] w-full cursor-pointer object-contain"
            />
            {/* Minimal subtle playhead timecode overlay in bottom-left of monitor */}
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-black/70 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white backdrop-blur-xs">
              {formatVideoTimePrecise(currentTime)}{' '}
              <span className="text-slate-400">/ {formatVideoTimePrecise(totalDur)}</span>
            </div>
          </div>

          {/* 3. Studio Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5">
            {/* Left: Playback controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => seekTo(startSec)}
                title="Jump to In point"
                aria-label="Jump to In point"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => stepPlayhead(-0.1)}
                title="Step back 0.1s (Left Arrow)"
                aria-label="Step back 0.1 seconds"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                0.1s
              </button>
              <button
                type="button"
                onClick={togglePlay}
                title="Play / Pause clip (Space)"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pause' : 'Play Clip'}
              </button>
              <button
                type="button"
                onClick={() => stepPlayhead(0.1)}
                title="Step forward 0.1s (Right Arrow)"
                aria-label="Step forward 0.1 seconds"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                0.1s
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => seekTo(endSec)}
                title="Jump to Out point"
                aria-label="Jump to Out point"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            {/* Right: Quick Mark In/Out + Loop + Mute */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={setInAtPlayhead}
                title="Set Start at current playhead (Shortcut: I)"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-blue-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Set In
                <kbd className="ml-0.5 font-mono text-[10px] text-[var(--text-muted)]">I</kbd>
              </button>
              <button
                type="button"
                onClick={setOutAtPlayhead}
                title="Set End at current playhead (Shortcut: O)"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-blue-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Set Out
                <kbd className="ml-0.5 font-mono text-[10px] text-[var(--text-muted)]">O</kbd>
              </button>
              <button
                type="button"
                onClick={() => setLoopSelection((v) => !v)}
                aria-pressed={loopSelection}
                title="Loop playback inside selected clip"
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  loopSelection
                    ? 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                Loop
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-pressed={muted}
                title={muted ? 'Unmute preview' : 'Mute preview'}
                aria-label={muted ? 'Unmute preview' : 'Mute preview'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4 text-red-500" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 4. Interactive Filmstrip + Waveform Timeline */}
          <div className="select-none px-4 py-5 sm:px-5">
            {/* Timecode Ruler (click/drag anywhere on ruler to scrub playhead) */}
            <div
              onPointerDown={(e) => startDrag('playhead', e)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative mb-1.5 h-6 w-full cursor-ew-resize touch-none"
              aria-label="Timeline timecode ruler"
            >
              {rulerTicks.map((tick, idx) => (
                <div
                  key={idx}
                  className="pointer-events-none absolute bottom-0 flex flex-col items-center"
                  style={{
                    left: `${tick.pct}%`,
                    transform:
                      idx === 0
                        ? 'translateX(0)'
                        : idx === rulerTicks.length - 1
                          ? 'translateX(-100%)'
                          : 'translateX(-50%)',
                  }}
                >
                  {tick.major && (
                    <span className="mb-0.5 font-mono text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
                      {tick.label}
                    </span>
                  )}
                  <span
                    className={`w-px ${
                      tick.major ? 'h-2.5 bg-slate-400 dark:bg-slate-500' : 'h-1.5 bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                </div>
              ))}
            </div>

            {/* Filmstrip + Trim Handles Container */}
            <div
              ref={trackRef}
              onPointerDown={(e) => startDrag('playhead', e)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative cursor-pointer touch-none"
            >
              {/* Video Filmstrip Track */}
              <div className="relative h-16 sm:h-20 w-full overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-900">
                {thumbnails.length > 0 ? (
                  <div className="flex h-full w-full">
                    {thumbnails.map((src, i) => (
                      <div key={i} className="h-full flex-1 overflow-hidden border-r border-black/25 last:border-r-0">
                        <img
                          src={src}
                          alt={`Frame ${i + 1}`}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center gap-2 bg-slate-900 text-xs text-slate-400">
                    {loadingThumbs ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                        <span>Building timeline filmstrip…</span>
                      </>
                    ) : (
                      <span>Timeline track ready — drag blue handles to trim</span>
                    )}
                  </div>
                )}

                {/* Dimmed Excluded Left Region */}
                {startPct > 0 && (
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 bg-slate-950/70"
                    style={{ width: `${startPct}%` }}
                  />
                )}

                {/* Dimmed Excluded Right Region */}
                {endPct < 100 && (
                  <div
                    className="pointer-events-none absolute inset-y-0 right-0 bg-slate-950/70"
                    style={{ width: `${100 - endPct}%` }}
                  />
                )}

                {/* Active Selection Window (Drag center/top bar to slide entire window) */}
                <div
                  style={{
                    left: `${startPct}%`,
                    width: `${Math.max(1, endPct - startPct)}%`,
                  }}
                  className="absolute inset-y-0 border-y-[3px] border-blue-500"
                >
                  {/* Top draggable window handle strip */}
                  <div
                    onPointerDown={(e) => startDrag('move', e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    title="Drag to shift the trimmed window while keeping clip length"
                    className="absolute inset-x-3 top-0 h-4 cursor-grab active:cursor-grabbing"
                  />

                  {/* Left In-Point Trim Handle */}
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Trim start time"
                    aria-valuemin={0}
                    aria-valuemax={Number((endSec - MIN_CLIP_SEC).toFixed(2))}
                    aria-valuenow={startSec}
                    onPointerDown={(e) => startDrag('start', e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        const next = Math.max(0, Number((startSec - 0.1).toFixed(2)));
                        setStartSec(next);
                        seekTo(next);
                      } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        const next = Math.min(endSec - MIN_CLIP_SEC, Number((startSec + 0.1).toFixed(2)));
                        setStartSec(next);
                        seekTo(next);
                      }
                    }}
                    className="group absolute -left-2.5 inset-y-[-3px] z-20 flex w-5 cursor-ew-resize items-center justify-center rounded-l-md bg-blue-600 shadow-sm hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span className="h-6 w-1 rounded-full bg-white/90" />
                    {dragMode === 'start' && (
                      <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white shadow-md whitespace-nowrap">
                        {formatVideoTimePrecise(startSec)}
                      </span>
                    )}
                  </div>

                  {/* Right Out-Point Trim Handle */}
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Trim end time"
                    aria-valuemin={Number((startSec + MIN_CLIP_SEC).toFixed(2))}
                    aria-valuemax={totalDur}
                    aria-valuenow={endSec}
                    onPointerDown={(e) => startDrag('end', e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        const next = Math.max(startSec + MIN_CLIP_SEC, Number((endSec - 0.1).toFixed(2)));
                        setEndSec(next);
                        seekTo(next);
                      } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        const next = Math.min(totalDur, Number((endSec + 0.1).toFixed(2)));
                        setEndSec(next);
                        seekTo(next);
                      }
                    }}
                    className="group absolute -right-2.5 inset-y-[-3px] z-20 flex w-5 cursor-ew-resize items-center justify-center rounded-r-md bg-blue-600 shadow-sm hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span className="h-6 w-1 rounded-full bg-white/90" />
                    {dragMode === 'end' && (
                      <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white shadow-md whitespace-nowrap">
                        {formatVideoTimePrecise(endSec)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Synchronized Audio Waveform Track (shown when audio track exists) */}
              {waveform.length > 0 && (
                <div
                  className={`mt-1.5 flex h-9 w-full items-center gap-[1px] overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-1 transition-opacity ${
                    includeAudio ? 'opacity-100' : 'opacity-35'
                  }`}
                  aria-label="Audio waveform strip"
                >
                  {waveform.map((amp, i) => {
                    const barPct = ((i + 0.5) / waveform.length) * 100;
                    const inSelection = barPct >= startPct && barPct <= endPct;
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-colors ${
                          inSelection ? 'bg-blue-500/85 dark:bg-blue-400/85' : 'bg-slate-400/40 dark:bg-slate-600/50'
                        }`}
                        style={{ height: `${Math.round(amp * 82)}%` }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Live Vertical Playhead Needle */}
              <div
                onPointerDown={(e) => startDrag('playhead', e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ left: `${playheadPct}%` }}
                className="absolute -top-2 bottom-0 z-30 w-4 -translate-x-1/2 cursor-ew-resize"
                title={`Playhead: ${formatVideoTimePrecise(currentTime)}`}
              >
                <div className="mx-auto h-3 w-3 rounded-b-sm rounded-t-xs bg-red-500 shadow-sm" />
                <div className="mx-auto h-[calc(100%-0.75rem)] w-0.5 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.55)]" />
              </div>
            </div>

            {/* Precision Timecode Inputs Row */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {/* Start Timecode Control */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">Start</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(0, Number((startSec - 0.1).toFixed(2)));
                      setStartSec(next);
                      seekTo(next);
                    }}
                    aria-label="Decrease start time by 0.1s"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    value={startDraft}
                    onChange={(e) => setStartDraft(e.target.value)}
                    onBlur={commitStartDraft}
                    onKeyDown={(e) => e.key === 'Enter' && commitStartDraft()}
                    aria-label="Start timecode"
                    className="w-20 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1 text-center font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)] focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.min(endSec - MIN_CLIP_SEC, Number((startSec + 0.1).toFixed(2)));
                      setStartSec(next);
                      seekTo(next);
                    }}
                    aria-label="Increase start time by 0.1s"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* End Timecode Control */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">End</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(startSec + MIN_CLIP_SEC, Number((endSec - 0.1).toFixed(2)));
                      setEndSec(next);
                      seekTo(next);
                    }}
                    aria-label="Decrease end time by 0.1s"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    value={endDraft}
                    onChange={(e) => setEndDraft(e.target.value)}
                    onBlur={commitEndDraft}
                    onKeyDown={(e) => e.key === 'Enter' && commitEndDraft()}
                    aria-label="End timecode"
                    className="w-20 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1 text-center font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)] focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.min(totalDur, Number((endSec + 0.1).toFixed(2)));
                      setEndSec(next);
                      seekTo(next);
                    }}
                    aria-label="Increase end time by 0.1s"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Clip Summary & Reset */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                <div>
                  <p className="text-[11px] text-[var(--text-muted)]">Clip Duration</p>
                  <p className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                    {formatVideoTimePrecise(clipDuration)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStartSec(0);
                    setEndSec(totalDur);
                    seekTo(0);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* 5. Export Action Bar */}
          <div className="border-t border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="trim-export-format" className="text-xs font-medium text-[var(--text-secondary)]">
                    Format
                  </label>
                  <select
                    id="trim-export-format"
                    value={format}
                    onChange={(e) => setFormat(e.target.value as VideoContainerFormat)}
                    className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <option value="mp4">MP4 (H.264)</option>
                    <option value="webm">WebM (VP9)</option>
                    <option value="mov">MOV (QuickTime)</option>
                  </select>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={includeAudio}
                    onChange={(e) => setIncludeAudio(e.target.checked)}
                    className="h-4 w-4 rounded accent-blue-600"
                  />
                  Keep audio track
                </label>

                <span className="hidden xl:inline text-[11px] text-[var(--text-muted)]">
                  Space: Play · I / O: Set In &amp; Out · ← / →: Step 0.1s
                </span>
              </div>

              <div className="flex items-center gap-2">
                {processing && (
                  <button
                    type="button"
                    onClick={() => cancelRef.current?.()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-red-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  disabled={processing}
                  onClick={trimVideo}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scissors className="h-4 w-4" />}
                  {processing ? `Exporting (${progress}%)…` : 'Trim & Export Video'}
                </button>
              </div>
            </div>

            {processing && (
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-xs text-[var(--text-muted)]">
                  <span>{statusMsg || 'Encoding trimmed clip locally…'}</span>
                  <span className="font-mono tabular-nums">{progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                  <div className="h-full bg-blue-600 transition-all duration-150" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Trimmed Output Preview & Download */}
      {output && source && (
        <div className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-emerald-500/5">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <div>
              <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Trimmed clip ready to download</p>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                {output.ext.toUpperCase()} · {formatBytes(output.blob.size)} · {formatVideoTimePrecise(clipDuration)}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadBlob(output.blob, `${sanitizeBaseName(source.file.name)}-trimmed.${output.ext}`)
              }
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download Trimmed Video
            </button>
          </div>
          {output.browserPlayable !== false && (
            <div className="border-t border-emerald-500/20 bg-black p-2">
              <video src={output.url} controls className="mx-auto max-h-64 w-full object-contain" />
            </div>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}
