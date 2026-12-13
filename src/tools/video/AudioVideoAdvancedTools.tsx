import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Download,
  Film,
  Loader2,
  Music,
  Play,
  Scissors,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import JSZip from 'jszip';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import {
  AUDIO_EXPORT_FORMATS,
  exportAudioMultiFormat,
  formatVideoTimePrecise,
  inspectVideoFile,
  MAX_VIDEO_FILE_BYTES,
  type AudioOutputFormat,
  type LoadedVideoMeta,
} from '../../lib/videoUtils';

export { VideoTrimmerTool } from './VideoTimelineTrimmer';

/* =========================================================================
   20. AUDIO CONVERTER (Batch MP3, WAV, OGG, M4A/AAC, FLAC, WebM)
   ========================================================================= */
interface ConvertedAudioItem {
  name: string;
  size: number;
  blob: Blob;
  url: string;
}

export function AudioConverterTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [targetFormat, setTargetFormat] = useState<AudioOutputFormat>('mp3');
  const [bitrate, setBitrate] = useState(192);
  const [mono, setMono] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [outputs, setOutputs] = useState<ConvertedAudioItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => outputs.forEach((o) => URL.revokeObjectURL(o.url));
  }, [outputs]);

  const convertAll = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setError('');
    outputs.forEach((o) => URL.revokeObjectURL(o.url));
    setOutputs([]);

    const ctx = new AudioContext();
    const converted: ConvertedAudioItem[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setStatusMsg(`Decoding ${i + 1}/${files.length}: ${f.name}…`);
        const arr = await f.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arr.slice(0));
        const res = await exportAudioMultiFormat({
          audioBuffer,
          format: targetFormat,
          startSec: 0,
          endSec: audioBuffer.duration,
          mono,
          bitrateKbps: bitrate,
          onStatus: (m) => setStatusMsg(`${i + 1}/${files.length}: ${m}`),
        });
        converted.push({
          name: `${sanitizeBaseName(f.name)}.${res.ext}`,
          size: res.blob.size,
          blob: res.blob,
          url: URL.createObjectURL(res.blob),
        });
      }
      setOutputs(converted);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to decode or convert one of the audio files.');
    } finally {
      await ctx.close().catch(() => {});
      setProcessing(false);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    outputs.forEach((o) => zip.file(o.name, o.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `toolixoo-audio-${targetFormat}.zip`);
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.webm"
        multiple
        maxSizeBytes={MAX_VIDEO_FILE_BYTES}
        onFiles={(fs) => setFiles((prev) => [...prev, ...fs].slice(0, 15))}
        title="Upload audio files to convert (batch supported)"
        subtitle="Convert MP3, WAV, AAC/M4A, OGG, FLAC, and WebM locally with bitrate control"
      />

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Output Format</label>
              <select
                value={targetFormat}
                onChange={(e) => setTargetFormat(e.target.value as AudioOutputFormat)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold"
              >
                {AUDIO_EXPORT_FORMATS.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>
                    {fmt.label} (.{fmt.ext})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Bitrate</label>
              <select
                value={bitrate}
                onChange={(e) => setBitrate(Number(e.target.value))}
                disabled={targetFormat === 'wav' || targetFormat === 'flac' || targetFormat === 'aiff'}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
              >
                <option value={128}>128 kbps (Compact)</option>
                <option value={192}>192 kbps (Standard)</option>
                <option value={256}>256 kbps (High)</option>
                <option value={320}>320 kbps (Studio)</option>
              </select>
            </div>
            <div className="flex items-center">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={mono}
                  onChange={(e) => setMono(e.target.checked)}
                  className="accent-blue-600"
                />
                Downmix to Mono
              </label>
            </div>
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setOutputs([]);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={convertAll}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Music className="h-3.5 w-3.5" />}
                Convert ({files.length})
              </button>
            </div>
          </div>

          {processing && <p className="text-xs text-[var(--text-muted)]">{statusMsg}</p>}

          {outputs.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {outputs.length} audio file{outputs.length > 1 ? 's' : ''} converted
                </p>
                {outputs.length > 1 && (
                  <button
                    type="button"
                    onClick={downloadZip}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Download All (ZIP)
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {outputs.map((o, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{o.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{formatBytes(o.size)}</p>
                    </div>
                    <audio controls src={o.url} className="h-8 max-w-xs" />
                    <button
                      type="button"
                      onClick={() => downloadBlob(o.blob, o.name)}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   21. AUDIO TRIMMER WITH LIVE WAVEFORM
   ========================================================================= */
export function AudioTrimmerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [format, setFormat] = useState<AudioOutputFormat>('mp3');
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const playSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopPreview = () => {
    try {
      playSourceRef.current?.stop();
    } catch {
      // already stopped
    }
    playSourceRef.current = null;
    playCtxRef.current?.close().catch(() => {});
    playCtxRef.current = null;
    setPlaying(false);
  };

  useEffect(() => () => stopPreview(), []);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    stopPreview();
    setError('');
    setFile(f);
    const ctx = new AudioContext();
    try {
      const decoded = await ctx.decodeAudioData((await f.arrayBuffer()).slice(0));
      setAudioBuffer(decoded);
      setStartSec(0);
      setEndSec(Number(decoded.duration.toFixed(2)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to decode audio file.');
    } finally {
      await ctx.close().catch(() => {});
    }
  };

  // Draw waveform + selection highlight
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || !audioBuffer) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const dur = audioBuffer.duration || 1;
    const xStart = (startSec / dur) * w;
    const xEnd = (endSec / dur) * w;

    // Selected region background
    ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
    ctx.fillRect(xStart, 0, Math.max(2, xEnd - xStart), h);

    const data = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const mid = h / 2;

    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const offset = x * step;
      for (let j = 0; j < step && offset + j < data.length; j++) {
        const v = data[offset + j];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const inSelection = x >= xStart && x <= xEnd;
      ctx.fillStyle = inSelection ? '#60a5fa' : '#475569';
      const y1 = mid + min * (h * 0.44);
      const y2 = mid + max * (h * 0.44);
      ctx.fillRect(x, y1, 1, Math.max(1, y2 - y1));
    }

    // Start & end handles
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(xStart, 0, 2, h);
    ctx.fillRect(Math.max(0, xEnd - 2), 0, 2, h);
  }, [audioBuffer, startSec, endSec]);

  const togglePlay = () => {
    if (playing) {
      stopPreview();
      return;
    }
    if (!audioBuffer) return;
    const ctx = new AudioContext();
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(ctx.destination);
    const dur = Math.max(0.1, endSec - startSec);
    src.onended = () => setPlaying(false);
    src.start(0, startSec, dur);
    playCtxRef.current = ctx;
    playSourceRef.current = src;
    setPlaying(true);
  };

  const exportTrimmed = async () => {
    if (!audioBuffer || !file) return;
    setExporting(true);
    setError('');
    try {
      const res = await exportAudioMultiFormat({
        audioBuffer,
        format,
        startSec,
        endSec,
        mono: false,
        bitrateKbps: 192,
      });
      downloadBlob(res.blob, `${sanitizeBaseName(file.name)}-trimmed.${res.ext}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const total = audioBuffer?.duration || 1;

  return (
    <div className="space-y-5">
      {!file ? (
        <FileDropzone
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
          maxSizeBytes={MAX_VIDEO_FILE_BYTES}
          onFiles={handleFile}
          title="Upload an audio track to cut & trim"
          subtitle="Visual waveform editor with instant playback preview and MP3/WAV export"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">{file.name}</span>
            <button
              type="button"
              onClick={() => {
                stopPreview();
                setFile(null);
                setAudioBuffer(null);
              }}
              className="text-blue-600 hover:underline"
            >
              Change Audio
            </button>
          </div>

          <canvas ref={waveCanvasRef} width={900} height={150} className="w-full rounded-2xl border border-[var(--border)]" />

          {audioBuffer && (
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Start Point</span>
                    <span>{formatVideoTimePrecise(startSec)}</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, total - 0.1)}
                    step={0.05}
                    value={startSec}
                    onChange={(e) => setStartSec(Math.min(Number(e.target.value), endSec - 0.1))}
                    className="w-full accent-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
                    <span>End Point</span>
                    <span>{formatVideoTimePrecise(endSec)}</span>
                  </label>
                  <input
                    type="range"
                    min={0.1}
                    max={total}
                    step={0.05}
                    value={endSec}
                    onChange={(e) => setEndSec(Math.max(Number(e.target.value), startSec + 0.1))}
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {playing ? <Square className="h-3.5 w-3.5 text-red-500" /> : <Play className="h-3.5 w-3.5 text-blue-600" />}
                    {playing ? 'Stop Preview' : `Preview (${formatVideoTimePrecise(endSec - startSec)})`}
                  </button>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as AudioOutputFormat)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="mp3">Export MP3</option>
                    <option value="wav">Export WAV</option>
                    <option value="ogg">Export OGG</option>
                    <option value="m4a">Export M4A</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={exportTrimmed}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  {exporting ? 'Exporting…' : 'Download Trimmed Audio'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   22. VIDEO FRAME EXTRACTOR
   ========================================================================= */
interface CapturedFrame {
  id: string;
  timeSec: number;
  blob: Blob;
  url: string;
  name: string;
}

export function VideoFrameExtractorTool() {
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/jpeg');
  const [intervalSec, setIntervalSec] = useState(2);
  const [maxFrames, setMaxFrames] = useState(12);
  const [extracting, setExtracting] = useState(false);
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => frames.forEach((f) => URL.revokeObjectURL(f.url));
  }, [frames]);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setFrames([]);
    try {
      const meta = await inspectVideoFile(f);
      setSource(meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to read video.');
    }
  };

  const captureCurrentFrame = async () => {
    const video = videoRef.current;
    if (!video || !source) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || source.width;
    canvas.height = video.videoHeight || source.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, format, 0.94));
    if (!blob) return;
    const ext = format === 'image/png' ? 'png' : 'jpg';
    const t = video.currentTime;
    setFrames((prev) => [
      ...prev,
      {
        id: `fr-${Date.now()}-${Math.random()}`,
        timeSec: t,
        blob,
        url: URL.createObjectURL(blob),
        name: `${sanitizeBaseName(source.file.name)}-frame-${t.toFixed(1)}s.${ext}`,
      },
    ]);
  };

  const extractAtIntervals = async () => {
    if (!source) return;
    setExtracting(true);
    setError('');
    const video = document.createElement('video');
    video.src = source.url;
    video.muted = true;
    video.playsInline = true;

    try {
      await new Promise<void>((res, rej) => {
        video.onloadedmetadata = () => res();
        video.onerror = () => rej(new Error('Failed to load video for extraction.'));
      });

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d')!;
      const ext = format === 'image/png' ? 'png' : 'jpg';

      const captured: CapturedFrame[] = [];
      const dur = Math.max(0.1, video.duration);
      const step = Math.max(0.5, intervalSec);
      for (let t = 0; t <= dur && captured.length < maxFrames; t += step) {
        await new Promise<void>((res) => {
          video.onseeked = () => res();
          video.currentTime = Math.min(t, Math.max(0, dur - 0.05));
        });
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, format, 0.92));
        if (blob) {
          captured.push({
            id: `batch-${captured.length}-${Date.now()}`,
            timeSec: t,
            blob,
            url: URL.createObjectURL(blob),
            name: `${sanitizeBaseName(source.file.name)}-frame-${String(captured.length + 1).padStart(2, '0')}-${t.toFixed(1)}s.${ext}`,
          });
        }
      }
      setFrames((prev) => [...prev, ...captured]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Frame extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    frames.forEach((f) => zip.file(f.name, f.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `${sanitizeBaseName(source?.file.name || 'video')}-frames.zip`);
  };

  return (
    <div className="space-y-5">
      {!source ? (
        <FileDropzone
          accept="video/*"
          maxSizeBytes={MAX_VIDEO_FILE_BYTES}
          onFiles={handleFile}
          title="Upload a video to extract high-res image frames"
          subtitle="Capture exact timestamps or batch-extract frames every N seconds into PNG/JPG + ZIP"
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-black">
            <video ref={videoRef} src={source.url} controls className="mx-auto max-h-80 w-full" />
          </div>

          <div className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Image Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
              >
                <option value="image/jpeg">JPG (Fast & compact)</option>
                <option value="image/png">PNG (Lossless)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Interval (seconds)</label>
              <input
                type="number"
                min={0.5}
                max={60}
                step={0.5}
                value={intervalSec}
                onChange={(e) => setIntervalSec(Math.max(0.5, Number(e.target.value) || 2))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Max Batch Frames</label>
              <input
                type="number"
                min={1}
                max={40}
                value={maxFrames}
                onChange={(e) => setMaxFrames(Math.max(1, Math.min(40, Number(e.target.value) || 12)))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={captureCurrentFrame}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400"
              >
                <Camera className="h-3.5 w-3.5" /> Snap Frame
              </button>
              <button
                type="button"
                disabled={extracting}
                onClick={extractAtIntervals}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {extracting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Film className="h-3.5 w-3.5" />}
                Batch
              </button>
            </div>
          </div>

          {frames.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--text-primary)]">{frames.length} frames captured</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFrames([])}
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                  >
                    Clear Frames
                  </button>
                  <button
                    type="button"
                    onClick={downloadZip}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Download ZIP ({frames.length})
                  </button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {frames.map((fr) => (
                  <div
                    key={fr.id}
                    className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]"
                  >
                    <img src={fr.url} alt={fr.name} className="h-28 w-full object-cover" />
                    <div className="flex items-center justify-between p-2 text-[11px]">
                      <span className="font-mono text-[var(--text-muted)]">{formatVideoTimePrecise(fr.timeSec)}</span>
                      <button
                        type="button"
                        onClick={() => downloadBlob(fr.blob, fr.name)}
                        className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   23. AUDIO MERGER (Combine & Reorder Tracks with Per-Track Volume)
   ========================================================================= */
interface AudioTrackItem {
  id: string;
  file: File;
  buffer: AudioBuffer;
  volume: number; // 0.1..1.5
}

export function AudioMergerTool() {
  const [tracks, setTracks] = useState<AudioTrackItem[]>([]);
  const [gapSec, setGapSec] = useState(0);
  const [format, setFormat] = useState<AudioOutputFormat>('mp3');
  const [merging, setMerging] = useState(false);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const [mergedUrl, setMergedUrl] = useState('');
  const [mergedExt, setMergedExt] = useState<AudioOutputFormat>('mp3');
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (mergedUrl) URL.revokeObjectURL(mergedUrl);
    };
  }, [mergedUrl]);

  const handleAddFiles = async (files: File[]) => {
    setError('');
    const ctx = new AudioContext();
    try {
      const added: AudioTrackItem[] = [];
      for (const f of files) {
        const buf = await ctx.decodeAudioData((await f.arrayBuffer()).slice(0));
        added.push({
          id: `tr-${Date.now()}-${Math.random()}`,
          file: f,
          buffer: buf,
          volume: 1,
        });
      }
      setTracks((prev) => [...prev, ...added].slice(0, 15));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to decode one of the uploaded audio tracks.');
    } finally {
      await ctx.close().catch(() => {});
    }
  };

  const moveTrack = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= tracks.length) return;
    setTracks((prev) => {
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const mergeTracks = async () => {
    if (tracks.length < 2) {
      setError('Add at least 2 audio tracks to merge.');
      return;
    }
    setMerging(true);
    setError('');
    try {
      const sampleRate = 44100;
      const gapSamples = Math.round(gapSec * sampleRate);
      const totalDuration =
        tracks.reduce((sum, t) => sum + t.buffer.duration, 0) + gapSec * Math.max(0, tracks.length - 1);
      const totalLength = Math.max(1, Math.ceil(totalDuration * sampleRate));

      const offline = new OfflineAudioContext(2, totalLength, sampleRate);
      let cursor = 0;
      for (const track of tracks) {
        const src = offline.createBufferSource();
        src.buffer = track.buffer;
        const gain = offline.createGain();
        gain.gain.value = track.volume;
        src.connect(gain);
        gain.connect(offline.destination);
        src.start(cursor);
        cursor += track.buffer.duration + gapSamples / sampleRate;
      }

      const rendered = await offline.startRendering();
      const res = await exportAudioMultiFormat({
        audioBuffer: rendered,
        format,
        startSec: 0,
        endSec: rendered.duration,
        mono: false,
        bitrateKbps: 192,
      });

      if (mergedUrl) URL.revokeObjectURL(mergedUrl);
      setMergedBlob(res.blob);
      setMergedExt(res.ext);
      setMergedUrl(URL.createObjectURL(res.blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Audio merge failed.');
    } finally {
      setMerging(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
        multiple
        maxSizeBytes={MAX_VIDEO_FILE_BYTES}
        onFiles={handleAddFiles}
        title="Upload 2 or more audio tracks to join together"
        subtitle="Reorder clips, adjust per-track volume, preview merged audio, and export MP3 or WAV"
      />

      {tracks.length > 0 && (
        <div className="space-y-4">
          <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]">
            {tracks.map((tr, idx) => (
              <div key={tr.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[var(--text-primary)]">
                    {idx + 1}. {tr.file.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {formatVideoTimePrecise(tr.buffer.duration)} • {formatBytes(tr.file.size)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Volume2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <input
                    type="range"
                    min={0.1}
                    max={1.5}
                    step={0.05}
                    value={tr.volume}
                    onChange={(e) =>
                      setTracks((prev) =>
                        prev.map((x) => (x.id === tr.id ? { ...x, volume: Number(e.target.value) } : x))
                      )
                    }
                    className="w-24 accent-blue-600"
                  />
                  <span className="w-10 text-right font-mono text-[11px]">{Math.round(tr.volume * 100)}%</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTrack(idx, -1)}
                    className="rounded-lg border border-[var(--border)] p-1.5 disabled:opacity-30"
                    aria-label="Move track up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === tracks.length - 1}
                    onClick={() => moveTrack(idx, 1)}
                    className="rounded-lg border border-[var(--border)] p-1.5 disabled:opacity-30"
                    aria-label="Move track down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTracks((prev) => prev.filter((x) => x.id !== tr.id))}
                    className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--text-muted)] hover:text-red-500"
                    aria-label="Remove track"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Silence gap (sec):</span>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.5}
                  value={gapSec}
                  onChange={(e) => setGapSec(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                  className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1"
                />
              </div>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as AudioOutputFormat)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="mp3">Export MP3</option>
                <option value="wav">Export WAV</option>
                <option value="ogg">Export OGG</option>
              </select>
            </div>
            <button
              type="button"
              disabled={merging || tracks.length < 2}
              onClick={mergeTracks}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {merging ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Music className="h-3.5 w-3.5" />}
              {merging ? 'Merging Tracks…' : `Merge ${tracks.length} Tracks`}
            </button>
          </div>

          {mergedBlob && mergedUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <audio controls src={mergedUrl} className="h-9 flex-1" />
              <button
                type="button"
                onClick={() => downloadBlob(mergedBlob, `toolixoo-merged-audio.${mergedExt}`)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Download Merged .{mergedExt.toUpperCase()}
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}
