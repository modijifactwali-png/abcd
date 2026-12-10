import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Music,
  RefreshCw,
  RotateCcw,
  Square,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import {
  ALL_VIDEO_FORMATS,
  AUDIO_EXPORT_FORMATS,
  computeEvenDimensions,
  encodeFramesToGifBlob,
  exportAudioMultiFormat,
  exportVideoMultiFormat,
  formatVideoTime,
  formatVideoTimePrecise,
  inspectVideoFile,
  type AudioOutputFormat,
  type LoadedVideoMeta,
  type VideoContainerFormat,
  type VideoProcessOutput,
} from '../../lib/videoUtils';

// ============================================================================
// 1. VIDEO CONVERTER TOOL (MP4, WebM, MOV, AVI, MKV, FLV, WMV)
// ============================================================================
export function VideoConverterTool() {
  const { showToast } = useToast();

  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [targetFormat, setTargetFormat] = useState<VideoContainerFormat>('mp4');
  const [resolution, setResolution] = useState<'original' | '1080' | '720' | '480'>('original');
  const [qualityPreset, setQualityPreset] = useState<'high' | 'balanced' | 'compact'>('high');
  const [fps, setFps] = useState<number>(30);
  const [keepAudio, setKeepAudio] = useState<boolean>(true);
  const [converting, setConverting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [result, setResult] = useState<VideoProcessOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result?.url]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    try {
      const meta = await inspectVideoFile(file, { allowNonNative: true });
      setSource((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return meta;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect video file.');
    }
  };

  const handleConvert = async () => {
    if (!source) return;
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setConverting(true);
    setProgress(0);
    setStatusText(`Preparing ${targetFormat.toUpperCase()} export...`);

    const bitrateMap = { high: 4000, balanced: 2200, compact: 1100 };

    try {
      const out = await exportVideoMultiFormat({
        source,
        outputFormat: targetFormat,
        maxHeight: resolution === 'original' ? 'original' : Number(resolution),
        bitrateKbps: bitrateMap[qualityPreset],
        fps,
        includeAudio: keepAudio,
        onProgress: setProgress,
        onStatus: setStatusText,
        onRegisterCancel: (fn) => {
          cancelRef.current = fn;
        },
      });
      if (out) {
        setResult(out);
        showToast(`Converted to .${out.ext.toUpperCase()} (${formatBytes(out.size)})`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video conversion failed.');
    } finally {
      cancelRef.current = null;
      setConverting(false);
      setStatusText('');
    }
  };

  const handleCancel = () => {
    cancelRef.current?.();
    setConverting(false);
    setProgress(0);
    setStatusText('');
    showToast('Conversion cancelled', 'info');
  };

  const handleReset = () => {
    cancelRef.current?.();
    if (source?.url) URL.revokeObjectURL(source.url);
    if (result?.url) URL.revokeObjectURL(result.url);
    setSource(null);
    setResult(null);
    setProgress(0);
    setStatusText('');
    setError(null);
  };

  const targetDims =
    source && source.width > 0 && source.height > 0
      ? computeEvenDimensions(
          source.width,
          source.height,
          resolution === 'original' ? 'original' : Number(resolution)
        )
      : null;

  const selectedFmtMeta = ALL_VIDEO_FORMATS.find((f) => f.id === targetFormat)!;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!source ? (
        <FileDropzone
          accept="video/*,.mp4,.webm,.mov,.avi,.mkv,.flv,.wmv,.m4v,.ogg"
          label="Drop an MP4, WebM, MOV, AVI, MKV, FLV, or WMV video here to convert"
          hint="Maximum 150 MB · Export to MP4, WebM, MOV, AVI, MKV, FLV, or WMV · 100% browser-local"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#0F172A]">{source.file.name}</span>
              {source.width > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono text-[#475569] tabular-nums">
                    {source.width} × {source.height}px
                  </span>
                </>
              )}
              {source.duration > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono text-[#475569] tabular-nums">
                    {formatVideoTime(source.duration)}
                  </span>
                </>
              )}
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                {formatBytes(source.file.size)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={converting}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          <div className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="vc-format" className="block text-xs font-semibold text-[#0F172A]">
                Output Format
              </label>
              <select
                id="vc-format"
                value={targetFormat}
                disabled={converting}
                onChange={(e) => setTargetFormat(e.target.value as VideoContainerFormat)}
                className="input-field mt-1.5 text-sm font-medium"
              >
                {ALL_VIDEO_FORMATS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[#64748B]">{selectedFmtMeta.description}</p>
            </div>

            <div>
              <label htmlFor="vc-res" className="block text-xs font-semibold text-[#0F172A]">
                Resolution
              </label>
              <select
                id="vc-res"
                value={resolution}
                disabled={converting}
                onChange={(e) =>
                  setResolution(e.target.value as 'original' | '1080' | '720' | '480')
                }
                className="input-field mt-1.5 text-sm"
              >
                <option value="original">
                  Keep Original{source.height > 0 ? ` (${source.height}p)` : ''}
                </option>
                <option value="1080">1080p Full HD</option>
                <option value="720">720p HD</option>
                <option value="480">480p SD</option>
              </select>
              {targetDims && (
                <p className="mt-1 font-mono text-[11px] text-[#64748B] tabular-nums">
                  Output: {targetDims.width} × {targetDims.height}px
                </p>
              )}
            </div>

            <div>
              <label htmlFor="vc-quality" className="block text-xs font-semibold text-[#0F172A]">
                Encoding Quality &amp; FPS
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <select
                  id="vc-quality"
                  value={qualityPreset}
                  disabled={converting}
                  onChange={(e) =>
                    setQualityPreset(e.target.value as 'high' | 'balanced' | 'compact')
                  }
                  className="input-field text-xs"
                >
                  <option value="high">High (4 Mbps)</option>
                  <option value="balanced">Balanced</option>
                  <option value="compact">Compact</option>
                </select>
                <select
                  aria-label="Frame Rate"
                  value={fps}
                  disabled={converting}
                  onChange={(e) => setFps(Number(e.target.value))}
                  className="input-field text-xs"
                >
                  <option value={30}>30 FPS</option>
                  <option value={24}>24 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <span className="text-xs font-semibold text-[#0F172A]">Audio Track</span>
              <label className="mt-2 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepAudio}
                  disabled={converting}
                  onChange={(e) => setKeepAudio(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                <span>Include original audio</span>
              </label>
            </div>
          </div>

          {converting ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                  {statusText || `Converting to ${targetFormat.toUpperCase()}...`}
                </span>
                <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums">
                  {progress}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>Processing 100% locally in your browser — keep this tab open.</span>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Square className="h-3 w-3" aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#64748B]">
                Target: <strong className="text-[#0F172A]">{selectedFmtMeta.shortLabel}</strong> · Runs locally with zero uploads.
              </p>
              <button
                type="button"
                onClick={handleConvert}
                className="btn-primary px-5 py-2.5"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Convert to {targetFormat.toUpperCase()}
              </button>
            </div>
          )}

          {result && (
            <div className="space-y-5 border-t border-slate-200 pt-5">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[#64748B]">Original Size</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                    {formatBytes(source.file.size)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Converted Size</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                    {formatBytes(result.size)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Output Container</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#16A34A] uppercase">
                    .{result.ext}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Dimensions</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                    {result.width > 0 ? `${result.width} × ${result.height}px` : 'Preserved'}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                    Converted Video Ready (.{result.ext.toUpperCase()})
                  </span>
                  <span className="font-mono text-[#64748B] tabular-nums">
                    {formatBytes(result.size)}
                  </span>
                </div>
                {result.browserPlayable ? (
                  <div className="bg-slate-950 p-2">
                    <video
                      src={result.url}
                      controls
                      className="mx-auto max-h-72 w-full rounded object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 bg-[#F8FAFC] px-6 py-8 text-center">
                    <CheckCircle2 className="h-8 w-8 text-[#16A34A]" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#0F172A]">
                      .{result.ext.toUpperCase()} file encoded successfully ({formatBytes(result.size)})
                    </p>
                    <p className="max-w-md text-xs text-[#64748B]">
                      Web browsers do not natively preview .{result.ext.toUpperCase()} containers inline—click download below to play it in VLC, QuickTime, Windows Media Player, or your video editor.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const name = `${sanitizeBaseName(source.file.name)}-converted.${result.ext}`;
                    downloadBlob(result.blob, name);
                    showToast(`Downloaded ${name}`);
                  }}
                  className="btn-primary px-5 py-2.5"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Converted Video (.{result.ext.toUpperCase()})
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. VIDEO TO GIF TOOL (PURE-TS ANIMATED GIF89a ENCODER)
// ============================================================================
export function VideoToGifTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(5);
  const [gifWidth, setGifWidth] = useState<number>(480);
  const [fps, setFps] = useState<number>(10);
  const [loopForever, setLoopForever] = useState<boolean>(true);
  const [dither, setDither] = useState<boolean>(true);
  const [rendering, setRendering] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [gifResult, setGifResult] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    frameCount: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancelledRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (gifResult?.url) URL.revokeObjectURL(gifResult.url);
    };
  }, [gifResult?.url]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setGifResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    try {
      const meta = await inspectVideoFile(file);
      setSource((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return meta;
      });
      setStartSec(0);
      setEndSec(Number(Math.min(meta.duration || 5, 6).toFixed(1)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load video.');
    }
  };

  const clipDuration = Math.max(0.2, endSec - startSec);
  const estimatedFrames = Math.min(180, Math.max(2, Math.round(clipDuration * fps)));

  const handleCreateGif = async () => {
    if (!source) return;
    setError(null);
    if (endSec <= startSec) {
      setError('End time must be greater than start time.');
      return;
    }
    if (endSec - startSec > 15) {
      setError('Please select a clip of 15 seconds or less to keep GIF file size and browser encoding fast.');
      return;
    }

    setGifResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });

    cancelledRef.current = false;
    setRendering(true);
    setProgress(0);
    setStatusText('Sampling video frames...');

    const video = document.createElement('video');
    video.src = source.url;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadeddata = () => resolve();
        video.onerror = () => reject(new Error('Could not decode frames from this video.'));
        video.load();
      });

      const outW = Math.min(gifWidth, source.width);
      const outH = Math.max(2, Math.round((source.height / source.width) * outW));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D context is unavailable.');

      const frameCount = Math.min(180, Math.max(2, Math.round((endSec - startSec) * fps)));
      const stepSec = (endSec - startSec) / frameCount;
      const frames: Uint8ClampedArray[] = [];

      for (let i = 0; i < frameCount; i++) {
        if (cancelledRef.current) return;
        const targetTime = Math.min(
          Math.max(0, source.duration - 0.02),
          startSec + i * stepSec
        );
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
          video.currentTime = targetTime;
        });
        ctx.drawImage(video, 0, 0, outW, outH);
        const imgData = ctx.getImageData(0, 0, outW, outH);
        frames.push(new Uint8ClampedArray(imgData.data));
        setProgress(Math.round(((i + 1) / frameCount) * 75));
      }

      if (cancelledRef.current) return;
      setStatusText('Encoding animated GIF89a...');
      await new Promise((r) => setTimeout(r, 30));

      const delayCs = Math.max(2, Math.round(100 / fps));
      const blob = encodeFramesToGifBlob(frames, outW, outH, delayCs, loopForever, dither);
      if (cancelledRef.current) return;

      const url = URL.createObjectURL(blob);
      setProgress(100);
      setGifResult({ blob, url, width: outW, height: outH, frameCount });
      showToast(`Animated GIF ready (${formatBytes(blob.size)})`);
    } catch (err) {
      if (!cancelledRef.current) {
        setError(err instanceof Error ? err.message : 'GIF generation failed.');
      }
    } finally {
      video.removeAttribute('src');
      video.load();
      setRendering(false);
      setStatusText('');
    }
  };

  const handleReset = () => {
    cancelledRef.current = true;
    if (source?.url) URL.revokeObjectURL(source.url);
    if (gifResult?.url) URL.revokeObjectURL(gifResult.url);
    setSource(null);
    setGifResult(null);
    setProgress(0);
    setError(null);
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!source ? (
        <FileDropzone
          accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.m4v"
          label="Drop a video clip here to convert into an animated GIF"
          hint="Maximum 150 MB · Select exact start/end range (up to 15s), width, and FPS · 100% browser-local"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#0F172A]">{source.file.name}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {source.width} × {source.height}px
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                Duration: {formatVideoTimePrecise(source.duration)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={rendering}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-2 lg:col-span-6">
              <video
                src={source.url}
                controls
                className="mx-auto max-h-64 w-full rounded object-contain"
              />
            </div>

            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="gif-start" className="block text-xs font-semibold text-[#0F172A]">
                    Start Time (sec)
                  </label>
                  <input
                    id="gif-start"
                    type="number"
                    min={0}
                    max={Math.max(0, Number((source.duration - 0.2).toFixed(1)))}
                    step={0.1}
                    disabled={rendering}
                    value={startSec}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setStartSec(val);
                      if (endSec <= val) {
                        setEndSec(Number(Math.min(source.duration, val + 3).toFixed(1)));
                      }
                    }}
                    className="input-field mt-1 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="gif-end" className="block text-xs font-semibold text-[#0F172A]">
                    End Time (sec, max 15s clip)
                  </label>
                  <input
                    id="gif-end"
                    type="number"
                    min={Number((startSec + 0.2).toFixed(1))}
                    max={Number(source.duration.toFixed(1))}
                    step={0.1}
                    disabled={rendering}
                    value={endSec}
                    onChange={(e) =>
                      setEndSec(Math.min(source.duration, Math.max(0.2, Number(e.target.value) || 0.2)))
                    }
                    className="input-field mt-1 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="gif-width" className="block text-xs font-semibold text-[#0F172A]">
                    GIF Width
                  </label>
                  <select
                    id="gif-width"
                    value={gifWidth}
                    disabled={rendering}
                    onChange={(e) => setGifWidth(Number(e.target.value))}
                    className="input-field mt-1 text-sm"
                  >
                    <option value={320}>320px (Compact)</option>
                    <option value={480}>480px (Standard)</option>
                    <option value={640}>640px (Sharp HD)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="gif-fps" className="block text-xs font-semibold text-[#0F172A]">
                    Frame Rate
                  </label>
                  <select
                    id="gif-fps"
                    value={fps}
                    disabled={rendering}
                    onChange={(e) => setFps(Number(e.target.value))}
                    className="input-field mt-1 text-sm"
                  >
                    <option value={8}>8 FPS (Lightweight)</option>
                    <option value={10}>10 FPS (Balanced)</option>
                    <option value={12}>12 FPS (Smooth)</option>
                    <option value={15}>15 FPS (Extra Smooth)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={loopForever}
                    disabled={rendering}
                    onChange={(e) => setLoopForever(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#2563EB]"
                  />
                  <span>Loop infinitely</span>
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dither}
                    disabled={rendering}
                    onChange={(e) => setDither(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#2563EB]"
                  />
                  <span>Smooth color dithering</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {clipDuration.toFixed(1)}s clip · ~{estimatedFrames} frames
                </span>
                {!rendering ? (
                  <button
                    type="button"
                    onClick={handleCreateGif}
                    className="btn-primary px-5 py-2.5"
                  >
                    <Film className="h-4 w-4" aria-hidden="true" />
                    Convert to GIF
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      cancelledRef.current = true;
                      setRendering(false);
                      showToast('GIF creation cancelled', 'info');
                    }}
                    className="btn-secondary py-2 px-3.5 text-xs"
                  >
                    <Square className="h-3 w-3" aria-hidden="true" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>

          {rendering && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                  {statusText || 'Encoding GIF...'}
                </span>
                <span className="font-mono text-[#2563EB] tabular-nums">{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {gifResult && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                  <span>Animated GIF Ready</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[#64748B] tabular-nums">
                  <span>
                    {gifResult.width} × {gifResult.height}px
                  </span>
                  <span>·</span>
                  <span>{gifResult.frameCount} frames</span>
                  <span>·</span>
                  <span className="font-semibold text-[#0F172A]">
                    {formatBytes(gifResult.blob.size)}
                  </span>
                </div>
              </div>

              <div className="flex justify-center rounded-lg bg-slate-950 p-3">
                <img
                  src={gifResult.url}
                  alt="Generated animated GIF preview"
                  className="max-h-72 rounded object-contain"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const name = `${sanitizeBaseName(source.file.name)}.gif`;
                    downloadBlob(gifResult.blob, name);
                    showToast(`Downloaded ${name}`);
                  }}
                  className="btn-primary px-5 py-2.5"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Animated GIF
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. EXTRACT AUDIO FROM VIDEO TOOL (MP3, WAV, M4A, OGG, FLAC, AIFF, WEBM)
// ============================================================================
export function ExtractAudioTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [outputFormat, setOutputFormat] = useState<AudioOutputFormat>('mp3');
  const [bitrateKbps, setBitrateKbps] = useState<number>(192);
  const [mono, setMono] = useState<boolean>(false);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [extracting, setExtracting] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>('');
  const [audioResult, setAudioResult] = useState<{
    blob: Blob;
    url: string;
    duration: number;
    sampleRate: number;
    channels: number;
    ext: AudioOutputFormat;
    peaks: number[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (audioResult?.url) URL.revokeObjectURL(audioResult.url);
    };
  }, [audioResult?.url]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setAudioResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    try {
      const meta = await inspectVideoFile(file);
      setSource((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return meta;
      });
      setTrimStart(0);
      setTrimEnd(Number(meta.duration.toFixed(1)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect video file.');
    }
  };

  const handleExtract = async () => {
    if (!source) return;
    setError(null);
    if (trimEnd <= trimStart) {
      setError('End time must be greater than start time.');
      return;
    }

    setAudioResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setExtracting(true);
    setStatusText('Decoding audio track from video...');

    let audioCtx: AudioContext | null = null;
    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioContextCtor();
      const arrayBuf = await source.file.arrayBuffer();
      const decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));

      const start = Math.max(0, Math.min(trimStart, decoded.duration));
      const end = Math.max(start + 0.1, Math.min(trimEnd, decoded.duration));

      // Compute 64 visual waveform bars for clean preview
      const chanData = decoded.getChannelData(0);
      const sIdx = Math.floor(start * decoded.sampleRate);
      const eIdx = Math.min(chanData.length, Math.ceil(end * decoded.sampleRate));
      const bars = 64;
      const step = Math.max(1, Math.floor((eIdx - sIdx) / bars));
      const peaks: number[] = [];
      for (let i = 0; i < bars; i++) {
        let maxAmp = 0;
        const base = sIdx + i * step;
        for (let j = 0; j < step && base + j < eIdx; j += Math.max(1, Math.floor(step / 64))) {
          const v = Math.abs(chanData[base + j] ?? 0);
          if (v > maxAmp) maxAmp = v;
        }
        peaks.push(Math.max(0.08, Math.min(1, maxAmp)));
      }

      const exported = await exportAudioMultiFormat({
        audioBuffer: decoded,
        format: outputFormat,
        startSec: start,
        endSec: end,
        mono,
        bitrateKbps,
        onStatus: setStatusText,
      });

      const url = URL.createObjectURL(exported.blob);
      setAudioResult({
        blob: exported.blob,
        url,
        duration: end - start,
        sampleRate: decoded.sampleRate,
        channels: mono ? 1 : Math.min(2, decoded.numberOfChannels),
        ext: exported.ext,
        peaks,
      });
      showToast(`Extracted .${exported.ext.toUpperCase()} audio (${formatBytes(exported.blob.size)})`);
    } catch (err) {
      setError(
        err instanceof Error && err.message.includes('encoder')
          ? err.message
          : 'Could not decode an audio track from this video container. The video may be silent or use an unsupported audio codec.'
      );
    } finally {
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => undefined);
      }
      setExtracting(false);
      setStatusText('');
    }
  };

  const handleReset = () => {
    if (source?.url) URL.revokeObjectURL(source.url);
    if (audioResult?.url) URL.revokeObjectURL(audioResult.url);
    setSource(null);
    setAudioResult(null);
    setStatusText('');
    setError(null);
  };

  const selectedAudioMeta = AUDIO_EXPORT_FORMATS.find((f) => f.id === outputFormat)!;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!source ? (
        <FileDropzone
          accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.m4v,.mkv"
          label="Drop a video file here to extract its audio track"
          hint="Maximum 150 MB · Export to MP3, WAV, M4A (AAC), OGG, FLAC, AIFF, or WebM · 100% browser-local"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#0F172A]">{source.file.name}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {formatVideoTime(source.duration)}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                {formatBytes(source.file.size)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={extracting}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          <div className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="ea-fmt" className="block text-xs font-semibold text-[#0F172A]">
                Output Audio Format
              </label>
              <select
                id="ea-fmt"
                value={outputFormat}
                disabled={extracting}
                onChange={(e) => setOutputFormat(e.target.value as AudioOutputFormat)}
                className="input-field mt-1.5 text-sm font-medium"
              >
                {AUDIO_EXPORT_FORMATS.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>
                    {fmt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[#64748B]">{selectedAudioMeta.description}</p>
            </div>

            <div>
              <label htmlFor="ea-bitrate" className="block text-xs font-semibold text-[#0F172A]">
                Audio Quality
              </label>
              <select
                id="ea-bitrate"
                value={bitrateKbps}
                disabled={extracting || !selectedAudioMeta.supportsBitrate}
                onChange={(e) => setBitrateKbps(Number(e.target.value))}
                className="input-field mt-1.5 text-sm"
              >
                <option value={128}>128 kbps (Standard)</option>
                <option value={192}>192 kbps (High Quality)</option>
                <option value={256}>256 kbps (Very High)</option>
                <option value={320}>320 kbps (Studio Max)</option>
              </select>
              {!selectedAudioMeta.supportsBitrate && (
                <p className="mt-1 text-[11px] text-[#64748B]">Lossless uncompressed / bit-perfect</p>
              )}
            </div>

            <div className="flex flex-col justify-between">
              <span className="text-xs font-semibold text-[#0F172A]">Channel Mode</span>
              <label className="mt-2 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={mono}
                  disabled={extracting}
                  onChange={(e) => setMono(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                <span>Downmix to Mono</span>
              </label>
            </div>

            <div>
              <label htmlFor="ea-start" className="block text-xs font-semibold text-[#0F172A]">
                Trim Start (sec)
              </label>
              <input
                id="ea-start"
                type="number"
                min={0}
                max={Math.max(0, Number((source.duration - 0.1).toFixed(1)))}
                step={0.1}
                disabled={extracting}
                value={trimStart}
                onChange={(e) => setTrimStart(Math.max(0, Number(e.target.value) || 0))}
                className="input-field mt-1.5 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="ea-end" className="block text-xs font-semibold text-[#0F172A]">
                Trim End (sec)
              </label>
              <input
                id="ea-end"
                type="number"
                min={0.1}
                max={Number(source.duration.toFixed(1))}
                step={0.1}
                disabled={extracting}
                value={trimEnd}
                onChange={(e) =>
                  setTrimEnd(Math.min(source.duration, Math.max(0.1, Number(e.target.value) || 0.1)))
                }
                className="input-field mt-1.5 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#64748B]">
              {extracting
                ? statusText || 'Encoding audio locally...'
                : 'Decodes directly in browser memory — fast extraction with zero file uploads.'}
            </p>
            <button
              type="button"
              onClick={handleExtract}
              disabled={extracting}
              className="btn-primary px-5 py-2.5"
            >
              {extracting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Extracting .{outputFormat.toUpperCase()}...
                </>
              ) : (
                <>
                  <Music className="h-4 w-4" aria-hidden="true" />
                  Extract Audio (.{outputFormat.toUpperCase()})
                </>
              )}
            </button>
          </div>

          {audioResult && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                  Audio Track Extracted (.{audioResult.ext.toUpperCase()})
                </span>
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[#64748B] tabular-nums">
                  <span>{formatVideoTimePrecise(audioResult.duration)}</span>
                  <span>·</span>
                  <span>{(audioResult.sampleRate / 1000).toFixed(1)} kHz</span>
                  <span>·</span>
                  <span>{audioResult.channels === 1 ? 'Mono' : 'Stereo'}</span>
                  <span>·</span>
                  <span className="font-semibold text-[#0F172A]">
                    {formatBytes(audioResult.blob.size)}
                  </span>
                </div>
              </div>

              {/* Clean Waveform Preview */}
              <div
                className="flex h-16 items-end gap-1 rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2"
                aria-hidden="true"
              >
                {audioResult.peaks.map((amp, idx) => (
                  <span
                    key={idx}
                    className="flex-1 rounded-full bg-[#2563EB]/80"
                    style={{ height: `${Math.round(amp * 100)}%` }}
                  />
                ))}
              </div>

              {audioResult.ext !== 'aiff' && (
                <audio src={audioResult.url} controls className="w-full" />
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const name = `${sanitizeBaseName(source.file.name)}-audio.${audioResult.ext}`;
                    downloadBlob(audioResult.blob, name);
                    showToast(`Downloaded ${name}`);
                  }}
                  className="btn-primary px-5 py-2.5"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Extracted Audio (.{audioResult.ext.toUpperCase()})
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
