import { useCallback, useEffect, useState } from 'react';
import { Download, RotateCcw, AlertCircle, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { NextStepChain } from '../../components/NextStepChain';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  downloadBlob,
  formatBytes,
  loadImageElement,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { useToast } from '../../lib/toast';

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';
type CompressionMode = 'quality' | 'target-kb';

interface LoadedSource {
  file: File;
  url: string;
  width: number;
  height: number;
}

interface CompressedResult {
  blob: Blob;
  url: string;
  size: number;
  format: OutputFormat;
  width: number;
  height: number;
  appliedQuality: number | null;
  targetMet?: boolean;
}

const FORMAT_LABELS: Record<OutputFormat, { label: string; ext: string }> = {
  'image/webp': { label: 'WebP (Smallest size)', ext: 'webp' },
  'image/jpeg': { label: 'JPEG (.jpg)', ext: 'jpg' },
  'image/png': { label: 'PNG (Lossless)', ext: 'png' },
};

const TARGET_KB_PRESETS = [20, 50, 100, 200, 500];

function encodeCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
  outFormat: OutputFormat,
  quality01: number | undefined
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Browser Canvas 2D context is unavailable.'));

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (outFormat === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode compressed image.'))),
      outFormat,
      outFormat === 'image/png' ? undefined : quality01
    );
  });
}

export interface ImageCompressorToolProps {
  initialMode?: CompressionMode;
  initialTargetKb?: number;
  initialFormat?: OutputFormat;
  presetLabel?: string;
}

export function ImageCompressorTool({
  initialMode,
  initialTargetKb,
  initialFormat,
  presetLabel,
}: ImageCompressorToolProps = {}) {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedSource | null>(null);
  const [mode, setMode] = useState<CompressionMode>(initialMode ?? 'quality');
  const [quality, setQuality] = useState<number>(78);
  const [targetKb, setTargetKb] = useState<number>(initialTargetKb ?? 100);
  const [format, setFormat] = useState<OutputFormat>(initialFormat ?? 'image/jpeg');
  const [result, setResult] = useState<CompressedResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
    if (initialTargetKb) setTargetKb(initialTargetKb);
    if (initialFormat) setFormat(initialFormat);
  }, [initialMode, initialTargetKb, initialFormat]);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result?.url]);

  useEffect(() => {
    const handoff = consumeToolHandoff('/image-compressor/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded image from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const compressImage = useCallback(
    async (
      src: LoadedSource,
      activeMode: CompressionMode,
      q: number,
      kbLimit: number,
      outFormat: OutputFormat
    ) => {
      setProcessing(true);
      setError(null);
      try {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to render source image.'));
          img.src = src.url;
        });

        if (activeMode === 'quality') {
          const blob = await encodeCanvas(
            img,
            src.width,
            src.height,
            outFormat,
            outFormat === 'image/png' ? undefined : q / 100
          );
          const url = URL.createObjectURL(blob);
          setResult((prev) => {
            if (prev?.url) URL.revokeObjectURL(prev.url);
            return {
              blob,
              url,
              size: blob.size,
              format: outFormat,
              width: src.width,
              height: src.height,
              appliedQuality: outFormat === 'image/png' ? null : q,
            };
          });
          return;
        }

        // Target Size (KB) mode: use JPEG or WebP so quality search works cleanly
        const targetFormat: OutputFormat = outFormat === 'image/png' ? 'image/jpeg' : outFormat;
        const targetBytes = Math.max(10, Math.min(5000, kbLimit)) * 1024;

        let bestBlob: Blob | null = null;
        let bestWidth = src.width;
        let bestHeight = src.height;
        let bestQuality = 92;
        let targetMet = false;

        // First try native resolution (scale = 1), then step down only if required for large photos
        const scales = [1, 0.85, 0.7, 0.55, 0.42, 0.3, 0.2];

        for (const scale of scales) {
          const w = Math.max(32, Math.round(src.width * scale));
          const h = Math.max(32, Math.round(src.height * scale));

          // Check highest quality first
          const highBlob = await encodeCanvas(img, w, h, targetFormat, 0.94);
          if (highBlob.size <= targetBytes) {
            bestBlob = highBlob;
            bestWidth = w;
            bestHeight = h;
            bestQuality = 94;
            targetMet = true;
            break;
          }

          // Check minimum reasonable quality at this scale
          const lowBlob = await encodeCanvas(img, w, h, targetFormat, 0.14);
          bestBlob = lowBlob;
          bestWidth = w;
          bestHeight = h;
          bestQuality = 14;

          if (lowBlob.size <= targetBytes) {
            // Binary search for highest quality that fits within targetBytes
            let lo = 0.14;
            let hi = 0.94;
            let winner = lowBlob;
            let winnerQ = 14;

            for (let step = 0; step < 7; step++) {
              const mid = (lo + hi) / 2;
              const probe = await encodeCanvas(img, w, h, targetFormat, mid);
              if (probe.size <= targetBytes) {
                winner = probe;
                winnerQ = Math.round(mid * 100);
                lo = mid;
              } else {
                hi = mid;
              }
            }

            bestBlob = winner;
            bestWidth = w;
            bestHeight = h;
            bestQuality = winnerQ;
            targetMet = true;
            break;
          }
        }

        if (!bestBlob) {
          throw new Error('Unable to compress this image to the requested target size.');
        }

        const url = URL.createObjectURL(bestBlob);
        setResult((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return {
            blob: bestBlob,
            url,
            size: bestBlob.size,
            format: targetFormat,
            width: bestWidth,
            height: bestHeight,
            appliedQuality: bestQuality,
            targetMet,
          };
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Compression failed.');
      } finally {
        setProcessing(false);
      }
    },
    []
  );

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      setError('Unsupported format. Please upload a JPG, JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`File is too large (${formatBytes(file.size)}). Maximum supported size is 25 MB.`);
      return;
    }

    try {
      const { img, objectUrl } = await loadImageElement(file);
      const nextSource: LoadedSource = {
        file,
        url: objectUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
      };
      const defaultFormat: OutputFormat =
        initialFormat ??
        (file.type === 'image/jpeg' || file.type === 'image/jpg' ? 'image/jpeg' : 'image/webp');
      setSource(nextSource);
      setFormat(defaultFormat);
      await compressImage(nextSource, mode, quality, targetKb, defaultFormat);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this image.');
    }
  };

  useEffect(() => {
    if (!source) return;
    const timer = window.setTimeout(() => {
      compressImage(source, mode, quality, targetKb, format);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [source, mode, quality, targetKb, format, compressImage]);

  const handleDownload = () => {
    if (!result || !source) return;
    const ext = FORMAT_LABELS[result.format].ext;
    const suffix = mode === 'target-kb' ? `-${targetKb}kb` : '-compressed';
    const filename = `${sanitizeBaseName(source.file.name)}${suffix}.${ext}`;
    downloadBlob(result.blob, filename);
    showToast(`Downloaded ${filename}`);
  };

  const handleReset = () => {
    setSource(null);
    setResult(null);
    setQuality(78);
    setTargetKb(initialTargetKb ?? 100);
    setMode(initialMode ?? 'quality');
    setFormat(initialFormat ?? 'image/jpeg');
    setError(null);
  };

  const savingsPct =
    source && result ? ((source.file.size - result.size) / source.file.size) * 100 : 0;

  const isLargeImage = Boolean(
    source && (source.file.size > 12 * 1024 * 1024 || source.width * source.height > 16_000_000)
  );

  return (
    <div className="space-y-6">
      {presetLabel && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-[#1E3A8A]">
          <span>
            <strong className="font-bold">{presetLabel}</strong> — Target File Size mode is pre-configured to{' '}
            <strong className="font-mono font-bold">{targetKb} KB</strong> (JPG). Just drop your photo below.
          </span>
        </div>
      )}

      {/* Mode switcher available even before upload so 100KB visitors see it immediately */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Compression mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'quality'}
            onClick={() => setMode('quality')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'quality'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'bg-white text-[#475569] border border-slate-200 hover:text-[#0F172A]'
            }`}
          >
            Quality Slider
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'target-kb'}
            onClick={() => {
              setMode('target-kb');
              if (format === 'image/png') setFormat('image/jpeg');
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'target-kb'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'bg-white text-[#475569] border border-slate-200 hover:text-[#0F172A]'
            }`}
          >
            Target File Size (e.g., 100KB)
          </button>
        </div>

        {mode === 'target-kb' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {TARGET_KB_PRESETS.map((kb) => (
              <button
                key={kb}
                type="button"
                onClick={() => setTargetKb(kb)}
                className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  targetKb === kb
                    ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                    : 'bg-white text-[#64748B] border border-slate-200 hover:text-[#0F172A]'
                }`}
              >
                {kb} KB
              </button>
            ))}
          </div>
        )}
      </div>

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
          accept="image/jpeg,image/png,image/webp"
          label={
            mode === 'target-kb'
              ? `Drop a JPG, PNG, or WebP image to compress under ${targetKb} KB`
              : 'Drop a JPG, PNG, or WebP image here to compress'
          }
          hint="Maximum 25 MB · Processed locally in your browser · Zero file uploads"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          {isLargeImage && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                Large image detected ({formatBytes(source.file.size)} · {source.width} × {source.height}px). Compression runs locally in your browser and may take a second longer per adjustment.
              </span>
            </div>
          )}

          {/* Controls bar */}
          <div className="grid gap-5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 md:grid-cols-12 md:items-end">
            <div className="md:col-span-4">
              <label htmlFor="compress-format" className="block text-xs font-semibold text-[#0F172A]">
                Output Format
              </label>
              <select
                id="compress-format"
                value={mode === 'target-kb' && format === 'image/png' ? 'image/jpeg' : format}
                onChange={(e) => setFormat(e.target.value as OutputFormat)}
                className="input-field mt-1.5"
              >
                {Object.entries(FORMAT_LABELS)
                  .filter(([mime]) => !(mode === 'target-kb' && mime === 'image/png'))
                  .map(([mime, info]) => (
                    <option key={mime} value={mime}>
                      {info.label}
                    </option>
                  ))}
              </select>
            </div>

            {mode === 'quality' ? (
              <div className="md:col-span-6">
                <div className="flex items-center justify-between">
                  <label htmlFor="compress-quality" className="text-xs font-semibold text-[#0F172A]">
                    Compression Quality
                  </label>
                  <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                    {format === 'image/png' ? 'Lossless' : `${quality}%`}
                  </span>
                </div>
                <input
                  id="compress-quality"
                  type="range"
                  min={10}
                  max={100}
                  step={1}
                  value={quality}
                  disabled={format === 'image/png'}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="mt-3 w-full accent-[#2563EB] disabled:opacity-40"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[#64748B]">
                  <span>Smaller file</span>
                  <span>Higher detail</span>
                </div>
              </div>
            ) : (
              <div className="md:col-span-6">
                <label htmlFor="compress-target-kb" className="block text-xs font-semibold text-[#0F172A]">
                  Maximum Target File Size (KB)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="compress-target-kb"
                    type="number"
                    min={10}
                    max={5000}
                    step={5}
                    value={targetKb}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) setTargetKb(Math.max(10, Math.min(5000, val)));
                    }}
                    className="input-field font-mono tabular-nums"
                  />
                  <span className="text-xs font-semibold text-[#64748B] shrink-0">KB</span>
                </div>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Automatically finds the highest quality at or under {targetKb} KB.
                </p>
              </div>
            )}

            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary w-full md:w-auto"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {/* Metrics summary strip */}
          <div className="grid grid-cols-2 gap-4 border-y border-slate-200 py-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#64748B]">Original Size</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                {formatBytes(source.file.size)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Compressed Size</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                {processing ? 'Calculating...' : result ? formatBytes(result.size) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Size Reduction</p>
              <p
                className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                  savingsPct > 0 ? 'text-[#16A34A]' : 'text-[#D97706]'
                }`}
              >
                {processing
                  ? '...'
                  : result
                  ? savingsPct >= 0
                    ? `-${savingsPct.toFixed(1)}%`
                    : `+${Math.abs(savingsPct).toFixed(1)}%`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Output Dimensions</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                {result ? `${result.width} × ${result.height}px` : `${source.width} × ${source.height}px`}
              </p>
            </div>
          </div>

          {result && mode === 'target-kb' && !processing && (
            <div
              className={`rounded-lg border px-4 py-3 text-xs ${
                result.targetMet
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {result.targetMet
                ? `Target reached: compressed to ${formatBytes(result.size)} (quality ${result.appliedQuality}%)` +
                  (result.width < source.width
                    ? ` — dimensions were proportionally reduced from ${source.width}×${source.height}px to ${result.width}×${result.height}px to hit ${targetKb} KB cleanly without heavy artifacts.`
                    : ' at original native resolution.')
                : `Closest achievable size is ${formatBytes(result.size)} even after dimension reduction. Try switching Output Format to WebP or raising the KB target slightly.`}
            </div>
          )}

          {result && mode === 'quality' && savingsPct <= 0 && !processing && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              This setting produced a larger file than your already-optimized source image. Try lowering the quality slider or switching Output Format to WebP.
            </div>
          )}

          <p className="text-[11px] text-[#64748B]">
            Processing note: HTML5 Canvas binary-search encoding runs locally in your browser — JPEG/WebP quality is tuned first, and dimensions scale down proportionally only when required to fit your target KB limit.
          </p>

          {/* Before & After Comparison */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">Original</span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {source.file.name} · {formatBytes(source.file.size)}
                </span>
              </div>
              <div className="checkerboard-bg flex h-64 items-center justify-center p-3">
                <img
                  src={source.url}
                  alt="Original uploaded image preview"
                  className="max-h-full max-w-full object-contain rounded"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                  {processing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                  )}
                  Compressed Preview
                </span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {result ? `${FORMAT_LABELS[result.format].ext.toUpperCase()} · ${formatBytes(result.size)}` : '—'}
                </span>
              </div>
              <div className="checkerboard-bg flex h-64 items-center justify-center p-3">
                {result ? (
                  <img
                    src={result.url}
                    alt="Compressed output image preview"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                ) : (
                  <span className="text-xs text-[#64748B]">Processing image...</span>
                )}
              </div>
            </div>
          </div>

          {/* Primary Download Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#64748B]">
              {result && savingsPct > 0
                ? `Saved ${formatBytes(source.file.size - result.size)} (${savingsPct.toFixed(1)}% smaller).`
                : 'Ready to download compressed image.'}
            </p>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!result || processing}
              className="btn-primary px-5 py-2.5"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Compressed Image
            </button>
          </div>

          {result && !processing && (
            <NextStepChain
              fromTool="Image Compressor"
              getFile={() => {
                const ext = FORMAT_LABELS[result.format].ext;
                const suffix = mode === 'target-kb' ? `-${targetKb}kb` : '-compressed';
                return new File(
                  [result.blob],
                  `${sanitizeBaseName(source.file.name)}${suffix}.${ext}`,
                  { type: result.format }
                );
              }}
              targets={[
                { label: 'Convert to PDF', path: '/image-to-pdf/' },
                { label: 'Resize Dimensions', path: '/image-resizer/' },
                { label: 'Add Watermark', path: '/image-watermark-tool/' },
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}
