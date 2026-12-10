import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Gauge,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Square,
  Stamp,
  VolumeX,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import {
  STANDARD_VIDEO_EXPORT_FORMATS,
  exportVideoMultiFormat,
  formatVideoTime,
  formatVideoTimePrecise,
  inspectVideoFile,
  type LoadedVideoMeta,
  type VideoContainerFormat,
  type VideoProcessOutput,
} from '../../lib/videoUtils';

// ============================================================================
// 4. MUTE VIDEO TOOL (MP4, WebM, MOV, MKV, AVI, FLV)
// ============================================================================
export function MuteVideoTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [outputFormat, setOutputFormat] = useState<VideoContainerFormat>('mp4');
  const [resolution, setResolution] = useState<'original' | '1080' | '720'>('original');
  const [bitrateKbps, setBitrateKbps] = useState<number>(3000);
  const [processing, setProcessing] = useState<boolean>(false);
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
      setError(err instanceof Error ? err.message : 'Unable to load video.');
    }
  };

  const handleMute = async () => {
    if (!source) return;
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setProcessing(true);
    setProgress(0);
    setStatusText(`Removing audio and encoding .${outputFormat.toUpperCase()}...`);
    try {
      const out = await exportVideoMultiFormat({
        source,
        outputFormat,
        maxHeight: resolution === 'original' ? 'original' : Number(resolution),
        bitrateKbps,
        fps: 30,
        includeAudio: false,
        onProgress: setProgress,
        onStatus: setStatusText,
        onRegisterCancel: (fn) => {
          cancelRef.current = fn;
        },
      });
      if (out) {
        setResult(out);
        showToast(`Muted video ready (.${out.ext.toUpperCase()})`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mute video.');
    } finally {
      cancelRef.current = null;
      setProcessing(false);
      setStatusText('');
    }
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
          accept="video/*,.mp4,.webm,.mov,.avi,.mkv,.flv,.m4v"
          label="Drop a video here to completely remove its audio track"
          hint="Maximum 150 MB · Permanently strips sound & exports to MP4, WebM, MOV, MKV, AVI, or FLV · Zero uploads"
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
              disabled={processing}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          <div className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
            <div>
              <label htmlFor="mv-fmt" className="block text-xs font-semibold text-[#0F172A]">
                Output Format
              </label>
              <select
                id="mv-fmt"
                value={outputFormat}
                disabled={processing}
                onChange={(e) => setOutputFormat(e.target.value as VideoContainerFormat)}
                className="input-field mt-1.5 text-sm font-medium"
              >
                {STANDARD_VIDEO_EXPORT_FORMATS.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>
                    {fmt.shortLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mv-res" className="block text-xs font-semibold text-[#0F172A]">
                Output Resolution
              </label>
              <select
                id="mv-res"
                value={resolution}
                disabled={processing}
                onChange={(e) => setResolution(e.target.value as 'original' | '1080' | '720')}
                className="input-field mt-1.5 text-sm"
              >
                <option value="original">
                  Keep Original{source.height > 0 ? ` (${source.height}p)` : ''}
                </option>
                <option value="1080">1080p Full HD</option>
                <option value="720">720p HD</option>
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="mv-bit" className="text-xs font-semibold text-[#0F172A]">
                  Video Quality Bitrate
                </label>
                <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                  {(bitrateKbps / 1000).toFixed(1)} Mbps
                </span>
              </div>
              <input
                id="mv-bit"
                type="range"
                min={1000}
                max={6000}
                step={250}
                value={bitrateKbps}
                disabled={processing}
                onChange={(e) => setBitrateKbps(Number(e.target.value))}
                className="mt-3 w-full accent-[#2563EB]"
              />
            </div>
          </div>

          {processing ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 space-y-3">
              <div className="flex items-center justify-between text-sm font-semibold text-[#0F172A]">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                  {statusText || 'Removing audio track...'}
                </span>
                <span className="font-mono text-[#2563EB] tabular-nums">{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current?.();
                    setProcessing(false);
                    setProgress(0);
                    setStatusText('');
                    showToast('Cancelled', 'info');
                  }}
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
                Exports a silent video-only .{outputFormat.toUpperCase()} stream with zero audio tracks.
              </p>
              <button type="button" onClick={handleMute} className="btn-primary px-5 py-2.5">
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                Remove Audio &amp; Export .{outputFormat.toUpperCase()}
              </button>
            </div>
          )}

          {result && (
            <div className="space-y-4 border-t border-slate-200 pt-5">
              <div className="grid gap-5 md:grid-cols-2">
                {source.browserPlayable && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                      <span className="font-semibold text-[#0F172A]">Original Video</span>
                      <span className="font-mono text-[#64748B] tabular-nums">
                        {formatBytes(source.file.size)}
                      </span>
                    </div>
                    <div className="bg-slate-950 p-2">
                      <video
                        src={source.url}
                        controls
                        className="mx-auto max-h-60 w-full rounded object-contain"
                      />
                    </div>
                  </div>
                )}
                <div
                  className={`overflow-hidden rounded-xl border border-slate-200 bg-white ${
                    source.browserPlayable ? '' : 'md:col-span-2'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                      Muted Video (.{result.ext.toUpperCase()} — Audio Stripped)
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
                        className="mx-auto max-h-60 w-full rounded object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 bg-[#F8FAFC] px-5 py-8 text-center">
                      <CheckCircle2 className="h-7 w-7 text-[#16A34A]" aria-hidden="true" />
                      <p className="text-sm font-semibold text-[#0F172A]">
                        Silent .{result.ext.toUpperCase()} ready ({formatBytes(result.size)})
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Download to play in VLC, QuickTime, or your video editor.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const name = `${sanitizeBaseName(source.file.name)}-muted.${result.ext}`;
                    downloadBlob(result.blob, name);
                    showToast(`Downloaded ${name}`);
                  }}
                  className="btn-primary px-5 py-2.5"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Muted Video (.{result.ext.toUpperCase()})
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
// 5. VIDEO WATERMARK TOOL (TEXT OR LOGO + 9-POSITION / TILED + LIVE PREVIEW)
// ============================================================================
type WatermarkPos =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'tiled';

export function VideoWatermarkTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [mode, setMode] = useState<'text' | 'logo'>('text');
  const [wmText, setWmText] = useState<string>('© Toolixoo');
  const [fontSizePct, setFontSizePct] = useState<number>(4.5);
  const [textColor, setTextColor] = useState<string>('#FFFFFF');
  const [withPillBg, setWithPillBg] = useState<boolean>(true);
  const [opacity, setOpacity] = useState<number>(75);
  const [position, setPosition] = useState<WatermarkPos>('bottom-right');
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [logoName, setLogoName] = useState<string>('');
  const [logoScalePct, setLogoScalePct] = useState<number>(18);
  const [outputFormat, setOutputFormat] = useState<VideoContainerFormat>('mp4');
  const [keepAudio, setKeepAudio] = useState<boolean>(true);

  const [processing, setProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [result, setResult] = useState<VideoProcessOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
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

  const drawWatermark = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.save();
    ctx.globalAlpha = opacity / 100;
    const pad = Math.round(Math.min(width, height) * 0.04);

    if (mode === 'text' && wmText.trim()) {
      const px = Math.max(14, Math.round((height * fontSizePct) / 100));
      ctx.font = `700 ${px}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textBaseline = 'middle';

      if (position === 'tiled') {
        ctx.textAlign = 'center';
        ctx.fillStyle = textColor;
        const stepX = Math.max(px * 8, width / 3);
        const stepY = Math.max(px * 4.5, height / 3);
        for (let y = -height * 0.2; y < height * 1.2; y += stepY) {
          for (let x = -width * 0.2; x < width * 1.2; x += stepX) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-0.42);
            ctx.fillText(wmText, 0, 0);
            ctx.restore();
          }
        }
      } else {
        const metrics = ctx.measureText(wmText);
        const boxW = metrics.width + px * 0.9;
        const boxH = px * 1.55;
        let cx = width - pad - boxW / 2;
        let cy = height - pad - boxH / 2;
        if (position === 'top-left') {
          cx = pad + boxW / 2;
          cy = pad + boxH / 2;
        } else if (position === 'top-center') {
          cx = width / 2;
          cy = pad + boxH / 2;
        } else if (position === 'top-right') {
          cx = width - pad - boxW / 2;
          cy = pad + boxH / 2;
        } else if (position === 'center') {
          cx = width / 2;
          cy = height / 2;
        } else if (position === 'bottom-left') {
          cx = pad + boxW / 2;
          cy = height - pad - boxH / 2;
        } else if (position === 'bottom-center') {
          cx = width / 2;
          cy = height - pad - boxH / 2;
        }

        if (withPillBg) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
          const r = Math.min(12, boxH / 3);
          const x0 = cx - boxW / 2;
          const y0 = cy - boxH / 2;
          ctx.beginPath();
          ctx.roundRect(x0, y0, boxW, boxH, r);
          ctx.fill();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = textColor;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 4;
        ctx.fillText(wmText, cx, cy);
      }
    } else if (mode === 'logo' && logoImg) {
      const targetW = Math.max(24, Math.round((width * logoScalePct) / 100));
      const targetH = Math.max(16, Math.round((logoImg.height / logoImg.width) * targetW));
      if (position === 'tiled') {
        const stepX = targetW * 2.2;
        const stepY = targetH * 2.4;
        for (let y = pad; y < height; y += stepY) {
          for (let x = pad; x < width; x += stepX) {
            ctx.drawImage(logoImg, x, y, targetW, targetH);
          }
        }
      } else {
        let x = width - pad - targetW;
        let y = height - pad - targetH;
        if (position === 'top-left') {
          x = pad;
          y = pad;
        } else if (position === 'top-center') {
          x = (width - targetW) / 2;
          y = pad;
        } else if (position === 'top-right') {
          x = width - pad - targetW;
          y = pad;
        } else if (position === 'center') {
          x = (width - targetW) / 2;
          y = (height - targetH) / 2;
        } else if (position === 'bottom-left') {
          x = pad;
          y = height - pad - targetH;
        } else if (position === 'bottom-center') {
          x = (width - targetW) / 2;
          y = height - pad - targetH;
        }
        ctx.drawImage(logoImg, x, y, targetW, targetH);
      }
    }
    ctx.restore();
  };

  // Render live watermark preview frame whenever settings change
  useEffect(() => {
    if (!source || !previewCanvasRef.current) return;
    let active = true;
    const v = document.createElement('video');
    v.src = source.url;
    v.muted = true;
    v.playsInline = true;
    v.crossOrigin = 'anonymous';
    v.onloadeddata = () => {
      if (!active) return;
      v.currentTime = Math.min(0.5, source.duration * 0.15);
    };
    v.onseeked = () => {
      if (!active || !previewCanvasRef.current) return;
      const canvas = previewCanvasRef.current;
      const maxW = 640;
      const scale = Math.min(1, maxW / source.width);
      canvas.width = Math.round(source.width * scale);
      canvas.height = Math.round(source.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      drawWatermark(ctx, canvas.width, canvas.height);
    };
    v.load();
    return () => {
      active = false;
      v.removeAttribute('src');
      v.load();
    };
  }, [source, mode, wmText, fontSizePct, textColor, withPillBg, opacity, position, logoImg, logoScalePct]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    try {
      const meta = await inspectVideoFile(file);
      setSource((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return meta;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load video.');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setLogoImg(img);
      setLogoName(file.name);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Could not load logo image. Use PNG, WebP, or JPG.');
    };
    img.src = url;
  };

  const handleApply = async () => {
    if (!source) return;
    if (mode === 'text' && !wmText.trim()) {
      setError('Please enter watermark text before rendering.');
      return;
    }
    if (mode === 'logo' && !logoImg) {
      setError('Please upload a PNG or JPG logo image first.');
      return;
    }
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setProcessing(true);
    setProgress(0);
    setStatusText(`Rendering watermarked .${outputFormat.toUpperCase()}...`);
    try {
      const out = await exportVideoMultiFormat({
        source,
        outputFormat,
        maxHeight: 'original',
        bitrateKbps: 3200,
        fps: 30,
        includeAudio: keepAudio,
        drawOverlay: (ctx, w, h) => drawWatermark(ctx, w, h),
        onProgress: setProgress,
        onStatus: setStatusText,
        onRegisterCancel: (fn) => {
          cancelRef.current = fn;
        },
      });
      if (out) {
        setResult(out);
        showToast(`Watermarked .${out.ext.toUpperCase()} ready (${formatBytes(out.size)})`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply video watermark.');
    } finally {
      cancelRef.current = null;
      setProcessing(false);
      setStatusText('');
    }
  };

  const handleReset = () => {
    cancelRef.current?.();
    if (source?.url) URL.revokeObjectURL(source.url);
    if (result?.url) URL.revokeObjectURL(result.url);
    setSource(null);
    setResult(null);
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
          label="Drop a video here to add a custom text or logo watermark"
          hint="Maximum 150 MB · Live frame preview · Supports corner, center, or tiled protection"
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
                {formatVideoTime(source.duration)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={processing}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Live Watermark Frame Preview */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">Live Watermark Placement Preview</span>
                <span className="text-[#64748B]">Updates instantly</span>
              </div>
              <div className="flex items-center justify-center bg-slate-950 p-3 min-h-[240px]">
                <canvas
                  ref={previewCanvasRef}
                  className="max-h-72 max-w-full rounded object-contain"
                />
              </div>
            </div>

            {/* Watermark Settings */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setMode('text')}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'text' ? 'bg-white text-[#2563EB] shadow-sm' : 'text-[#475569]'
                  }`}
                >
                  Text Watermark
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setMode('logo')}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'logo' ? 'bg-white text-[#2563EB] shadow-sm' : 'text-[#475569]'
                  }`}
                >
                  Logo Image
                </button>
              </div>

              {mode === 'text' ? (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="vw-text" className="block text-xs font-semibold text-[#0F172A]">
                      Watermark Text
                    </label>
                    <input
                      id="vw-text"
                      type="text"
                      value={wmText}
                      disabled={processing}
                      onChange={(e) => setWmText(e.target.value)}
                      placeholder="© Your Brand"
                      className="input-field mt-1 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="vw-size" className="block text-xs font-semibold text-[#0F172A]">
                        Size ({fontSizePct.toFixed(1)}%)
                      </label>
                      <input
                        id="vw-size"
                        type="range"
                        min={2}
                        max={10}
                        step={0.5}
                        value={fontSizePct}
                        disabled={processing}
                        onChange={(e) => setFontSizePct(Number(e.target.value))}
                        className="mt-2 w-full accent-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="vw-color" className="block text-xs font-semibold text-[#0F172A]">
                        Text Color
                      </label>
                      <input
                        id="vw-color"
                        type="color"
                        value={textColor}
                        disabled={processing}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="mt-1 h-9 w-full cursor-pointer rounded border border-slate-200 bg-white p-1"
                      />
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withPillBg}
                      disabled={processing}
                      onChange={(e) => setWithPillBg(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#2563EB]"
                    />
                    <span>Add subtle dark backdrop behind text</span>
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#2563EB] hover:border-[#2563EB]">
                    <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    <span>{logoName ? `Logo: ${logoName}` : 'Upload PNG / JPG Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      onChange={handleLogoUpload}
                      disabled={processing}
                      className="hidden"
                    />
                  </label>
                  <div>
                    <label htmlFor="vw-lscale" className="block text-xs font-semibold text-[#0F172A]">
                      Logo Width ({logoScalePct}% of video)
                    </label>
                    <input
                      id="vw-lscale"
                      type="range"
                      min={8}
                      max={40}
                      step={1}
                      value={logoScalePct}
                      disabled={processing}
                      onChange={(e) => setLogoScalePct(Number(e.target.value))}
                      className="mt-2 w-full accent-[#2563EB]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vw-pos" className="block text-xs font-semibold text-[#0F172A]">
                    Position
                  </label>
                  <select
                    id="vw-pos"
                    value={position}
                    disabled={processing}
                    onChange={(e) => setPosition(e.target.value as WatermarkPos)}
                    className="input-field mt-1 text-xs"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="bottom-center">Bottom Center</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="top-center">Top Center</option>
                    <option value="center">Center</option>
                    <option value="tiled">Diagonal Tiled</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="vw-op" className="block text-xs font-semibold text-[#0F172A]">
                    Opacity ({opacity}%)
                  </label>
                  <input
                    id="vw-op"
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={opacity}
                    disabled={processing}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="mt-3 w-full accent-[#2563EB]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="vw-fmt" className="block text-xs font-semibold text-[#0F172A]">
                  Export Format
                </label>
                <select
                  id="vw-fmt"
                  value={outputFormat}
                  disabled={processing}
                  onChange={(e) => setOutputFormat(e.target.value as VideoContainerFormat)}
                  className="input-field mt-1 text-xs font-medium"
                >
                  {STANDARD_VIDEO_EXPORT_FORMATS.map((fmt) => (
                    <option key={fmt.id} value={fmt.id}>
                      {fmt.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepAudio}
                  disabled={processing}
                  onChange={(e) => setKeepAudio(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                <span>Keep original audio track</span>
              </label>

              {!processing ? (
                <button
                  type="button"
                  onClick={handleApply}
                  className="btn-primary w-full py-2.5"
                >
                  <Stamp className="h-4 w-4" aria-hidden="true" />
                  Apply Watermark (.{outputFormat.toUpperCase()})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current?.();
                    setProcessing(false);
                    setProgress(0);
                    setStatusText('');
                    showToast('Cancelled', 'info');
                  }}
                  className="btn-secondary w-full py-2 text-xs"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel ({progress}%)
                </button>
              )}
            </div>
          </div>

          {processing && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                  {statusText || 'Burning watermark into video frames...'}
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

          {result && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                  Watermarked Video Ready (.{result.ext.toUpperCase()})
                </span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {formatBytes(result.size)}
                </span>
              </div>
              {result.browserPlayable ? (
                <div className="rounded-lg bg-slate-950 p-2">
                  <video
                    src={result.url}
                    controls
                    className="mx-auto max-h-72 w-full rounded object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-[#F8FAFC] px-5 py-8 text-center">
                  <CheckCircle2 className="h-7 w-7 text-[#16A34A]" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#0F172A]">
                    Watermarked .{result.ext.toUpperCase()} ready ({formatBytes(result.size)})
                  </p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const name = `${sanitizeBaseName(source.file.name)}-watermarked.${result.ext}`;
                    downloadBlob(result.blob, name);
                    showToast(`Downloaded ${name}`);
                  }}
                  className="btn-primary px-5 py-2.5"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Watermarked Video (.{result.ext.toUpperCase()})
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
// 6. CHANGE VIDEO SPEED TOOL (0.25x SLOW-MO TO 4.0x TIME-LAPSE)
// ============================================================================
const SPEED_PRESETS = [0.25, 0.5, 0.75, 1.25, 1.5, 2, 3, 4];

export function ChangeVideoSpeedTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [speed, setSpeed] = useState<number>(1.5);
  const [outputFormat, setOutputFormat] = useState<VideoContainerFormat>('mp4');
  const [keepAudio, setKeepAudio] = useState<boolean>(true);
  const [processing, setProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [result, setResult] = useState<VideoProcessOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (previewVideoRef.current) {
      previewVideoRef.current.playbackRate = speed;
    }
  }, [speed, source]);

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
      setError(err instanceof Error ? err.message : 'Unable to load video.');
    }
  };

  const handleExportSpeed = async () => {
    if (!source) return;
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setProcessing(true);
    setProgress(0);
    setStatusText(`Exporting ${speed}x video as .${outputFormat.toUpperCase()}...`);

    try {
      const out = await exportVideoMultiFormat({
        source,
        outputFormat,
        maxHeight: 'original',
        bitrateKbps: 3000,
        fps: 30,
        includeAudio: keepAudio && speed >= 0.5 && speed <= 4,
        playbackRate: speed,
        onProgress: setProgress,
        onStatus: setStatusText,
        onRegisterCancel: (fn) => {
          cancelRef.current = fn;
        },
      });
      if (out) {
        setResult(out);
        showToast(`Exported ${speed}x .${out.ext.toUpperCase()} (${formatBytes(out.size)})`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export video at new speed.');
    } finally {
      cancelRef.current = null;
      setProcessing(false);
      setStatusText('');
    }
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

  const newDuration = source ? source.duration / speed : 0;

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
          accept="video/*,.mp4,.webm,.mov,.avi,.mkv,.flv,.m4v"
          label="Drop a video here to speed up or create slow-motion"
          hint="Maximum 150 MB · Adjust 0.25x to 4x speed & export to MP4, WebM, MOV, MKV, AVI, or FLV"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#0F172A]">{source.file.name}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                Original: {formatVideoTimePrecise(source.duration)}
              </span>
              <span className="text-slate-300" aria-hidden="true">→</span>
              <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                New ({speed}x): {formatVideoTimePrecise(newDuration)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={processing}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">
                  Live Preview at {speed}x Speed
                </span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {formatVideoTimePrecise(newDuration)}
                </span>
              </div>
              <div className="bg-slate-950 p-2">
                <video
                  ref={previewVideoRef}
                  src={source.url}
                  controls
                  onLoadedMetadata={(e) => {
                    e.currentTarget.playbackRate = speed;
                  }}
                  className="mx-auto max-h-64 w-full rounded object-contain"
                />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="vs-slider" className="text-xs font-semibold text-[#0F172A]">
                    Playback Speed
                  </label>
                  <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums">
                    {speed}x
                  </span>
                </div>
                <input
                  id="vs-slider"
                  type="range"
                  min={0.25}
                  max={4}
                  step={0.05}
                  value={speed}
                  disabled={processing}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="mt-2.5 w-full accent-[#2563EB]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[#64748B]">
                  <span>0.25x Slow-Mo</span>
                  <span>1x</span>
                  <span>4x Fast</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SPEED_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={processing}
                    onClick={() => setSpeed(preset)}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                      speed === preset
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                        : 'border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-slate-300'
                    }`}
                  >
                    {preset}x
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="vs-fmt" className="block text-xs font-semibold text-[#0F172A]">
                  Export Format
                </label>
                <select
                  id="vs-fmt"
                  value={outputFormat}
                  disabled={processing}
                  onChange={(e) => setOutputFormat(e.target.value as VideoContainerFormat)}
                  className="input-field mt-1 text-sm font-medium"
                >
                  {STANDARD_VIDEO_EXPORT_FORMATS.map((fmt) => (
                    <option key={fmt.id} value={fmt.id}>
                      {fmt.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepAudio}
                  disabled={processing || speed < 0.5}
                  onChange={(e) => setKeepAudio(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                <span>
                  {speed < 0.5
                    ? 'Audio muted below 0.5x for smooth slow-motion'
                    : 'Keep pitch-adjusted audio track'}
                </span>
              </label>

              {!processing ? (
                <button
                  type="button"
                  onClick={handleExportSpeed}
                  className="btn-primary w-full py-2.5"
                >
                  <Gauge className="h-4 w-4" aria-hidden="true" />
                  Export {speed}x Video (.{outputFormat.toUpperCase()})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current?.();
                    setProcessing(false);
                    setProgress(0);
                    setStatusText('');
                    showToast('Cancelled', 'info');
                  }}
                  className="btn-secondary w-full py-2 text-xs"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel ({progress}%)
                </button>
              )}
            </div>
          </div>

          {processing && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                  {statusText || `Rendering ${speed}x video locally...`}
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

          {result && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                  Exported {speed}x Video Ready (.{result.ext.toUpperCase()})
                </span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {formatBytes(result.size)}
                </span>
              </div>
              {result.browserPlayable ? (
                <div className="rounded-lg bg-slate-950 p-2">
                  <video
                    src={result.url}
                    controls
                    className="mx-auto max-h-72 w-full rounded object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-[#F8FAFC] px-5 py-8 text-center">
                  <CheckCircle2 className="h-7 w-7 text-[#16A34A]" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {speed}x .{result.ext.toUpperCase()} ready ({formatBytes(result.size)})
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Download to play in VLC, QuickTime, or your video editor.
                  </p>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const tag = String(speed).replace('.', '_') + 'x';
                    const name = `${sanitizeBaseName(source.file.name)}-${tag}.${result.ext}`;
                    downloadBlob(result.blob, name);
                    showToast(`Downloaded ${name}`);
                  }}
                  className="btn-primary px-5 py-2.5"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download {speed}x Video (.{result.ext.toUpperCase()})
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
