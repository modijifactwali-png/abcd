import { useEffect, useState } from 'react';
import { Download, Lock, Unlock, RotateCcw, AlertCircle, AlertTriangle, Scaling } from 'lucide-react';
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

interface SourceImage {
  file: File;
  url: string;
  width: number;
  height: number;
}

interface ResizedOutput {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  mime: string;
}

const PRESETS = [
  { label: 'HD 1280×720', width: 1280, height: 720 },
  { label: 'Full HD 1920×1080', width: 1920, height: 1080 },
  { label: 'Square 1080×1080', width: 1080, height: 1080 },
  { label: 'OG Card 1200×630', width: 1200, height: 630 },
  { label: 'Avatar 512×512', width: 512, height: 512 },
];

export function ImageResizerTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<SourceImage | null>(null);
  const [width, setWidth] = useState<string>('');
  const [height, setHeight] = useState<string>('');
  const [lockRatio, setLockRatio] = useState(true);
  const [outputMime, setOutputMime] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [resized, setResized] = useState<ResizedOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (resized?.url) URL.revokeObjectURL(resized.url);
    };
  }, [resized?.url]);

  useEffect(() => {
    const handoff = consumeToolHandoff('/image-resizer/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded image from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResized(null);

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      setError('Unsupported file type. Please choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`File exceeds 25 MB limit (${formatBytes(file.size)}).`);
      return;
    }

    try {
      const { img, objectUrl } = await loadImageElement(file);
      setSource({
        file,
        url: objectUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
      setWidth(String(img.naturalWidth));
      setHeight(String(img.naturalHeight));
      if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        setOutputMime('image/jpeg');
      } else if (file.type === 'image/webp') {
        setOutputMime('image/webp');
      } else {
        setOutputMime('image/png');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode image.');
    }
  };

  const handleWidthChange = (val: string) => {
    setWidth(val);
    if (!source || !lockRatio) return;
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) {
      const nextHeight = Math.max(1, Math.round((num / source.width) * source.height));
      setHeight(String(nextHeight));
    }
  };

  const handleHeightChange = (val: string) => {
    setHeight(val);
    if (!source || !lockRatio) return;
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) {
      const nextWidth = Math.max(1, Math.round((num / source.height) * source.width));
      setWidth(String(nextWidth));
    }
  };

  const applyPreset = (w: number, h: number) => {
    setLockRatio(false);
    setWidth(String(w));
    setHeight(String(h));
  };

  const handleResize = async () => {
    if (!source) return;
    setError(null);

    const targetW = Math.round(Number(width));
    const targetH = Math.round(Number(height));

    if (!Number.isFinite(targetW) || !Number.isFinite(targetH) || targetW < 1 || targetH < 1) {
      setError('Width and height must be positive whole numbers.');
      return;
    }
    if (targetW > 8000 || targetH > 8000) {
      setError('Maximum allowed dimension is 8,000 pixels per side.');
      return;
    }

    setProcessing(true);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load source image for resizing.'));
        img.src = source.url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (outputMime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to export resized image.'))),
          outputMime,
          outputMime === 'image/png' ? undefined : 0.92
        );
      });

      const url = URL.createObjectURL(blob);
      setResized((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { blob, url, width: targetW, height: targetH, mime: outputMime };
      });
      showToast(`Image resized to ${targetW} × ${targetH}px`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resizing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resized || !source) return;
    const ext = resized.mime === 'image/jpeg' ? 'jpg' : resized.mime === 'image/webp' ? 'webp' : 'png';
    const filename = `${sanitizeBaseName(source.file.name)}-${resized.width}x${resized.height}.${ext}`;
    downloadBlob(resized.blob, filename);
    showToast(`Downloaded ${filename}`);
  };

  const handleReset = () => {
    setSource(null);
    setResized(null);
    setWidth('');
    setHeight('');
    setLockRatio(true);
    setError(null);
  };

  const isUpscaling =
    source &&
    (Number(width) > source.width || Number(height) > source.height);

  const isLargeCanvas = Boolean(
    source && (source.file.size > 12 * 1024 * 1024 || Number(width) > 4000 || Number(height) > 4000)
  );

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
          accept="image/jpeg,image/png,image/webp"
          label="Drop a JPG, PNG, or WebP image to resize"
          hint="Maximum 25 MB · Exact pixel dimensions or quick presets"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span>
                Original: <strong className="font-mono text-[#0F172A] tabular-nums">{source.width} × {source.height}px</strong> · {formatBytes(source.file.size)}
              </span>
              <button type="button" onClick={handleReset} className="btn-secondary py-1.5 px-3 text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-3">
                <label htmlFor="resize-width" className="block text-xs font-semibold text-[#0F172A]">
                  Width (px)
                </label>
                <input
                  id="resize-width"
                  type="number"
                  min={1}
                  max={8000}
                  value={width}
                  onChange={(e) => handleWidthChange(e.target.value)}
                  className="input-field mt-1.5 font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="resize-height" className="block text-xs font-semibold text-[#0F172A]">
                  Height (px)
                </label>
                <input
                  id="resize-height"
                  type="number"
                  min={1}
                  max={8000}
                  value={height}
                  onChange={(e) => handleHeightChange(e.target.value)}
                  className="input-field mt-1.5 font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="resize-format" className="block text-xs font-semibold text-[#0F172A]">
                  Output Format
                </label>
                <select
                  id="resize-format"
                  value={outputMime}
                  onChange={(e) =>
                    setOutputMime(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')
                  }
                  className="input-field mt-1.5"
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={() => setLockRatio((prev) => !prev)}
                  aria-pressed={lockRatio}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    lockRatio
                      ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                      : 'border-slate-200 bg-white text-[#475569] hover:bg-slate-50'
                  }`}
                >
                  {lockRatio ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {lockRatio ? 'Ratio Locked' : 'Ratio Unlocked'}
                </button>
              </div>
            </div>

            {/* Quick presets */}
            <div>
              <p className="text-xs font-semibold text-[#475569]">Preset Dimensions</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset.width, preset.height)}
                    className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setLockRatio(true);
                    setWidth(String(Math.max(1, Math.round(source.width * 0.5))));
                    setHeight(String(Math.max(1, Math.round(source.height * 0.5))));
                  }}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
                >
                  50% Scale
                </button>
              </div>
            </div>

            {isUpscaling && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
                Notice: Your target dimensions exceed the original resolution ({source.width} × {source.height}px), which may soften image sharpness.
              </p>
            )}

            {isLargeCanvas && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>
                  High-resolution export detected ({width || source.width} × {height || source.height}px). Local Canvas rendering may use extra browser memory.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[#64748B]">
                High-smoothing HTML5 Canvas interpolation with locked proportions and zero watermarks.
              </p>
              <button
                type="button"
                onClick={handleResize}
                disabled={processing}
                className="btn-primary px-5 py-2.5"
              >
                <Scaling className="h-4 w-4" aria-hidden="true" />
                {processing ? 'Resizing...' : 'Resize Image'}
              </button>
            </div>
          </div>

          {/* Preview Area */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">Original Preview</span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {source.width} × {source.height}px
                </span>
              </div>
              <div className="checkerboard-bg flex h-64 items-center justify-center p-3">
                <img
                  src={source.url}
                  alt="Original image"
                  className="max-h-full max-w-full object-contain rounded"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">Resized Output</span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {resized
                    ? `${resized.width} × ${resized.height}px · ${formatBytes(resized.blob.size)}`
                    : 'Click Resize Image'}
                </span>
              </div>
              <div className="checkerboard-bg flex h-64 items-center justify-center p-3">
                {resized ? (
                  <img
                    src={resized.url}
                    alt="Resized image output"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                ) : (
                  <p className="text-xs text-[#64748B]">
                    Adjust dimensions and click Resize Image to generate preview.
                  </p>
                )}
              </div>
            </div>
          </div>

          {resized && (
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#16A34A] font-medium">
                  Ready: {resized.width} × {resized.height}px ({formatBytes(resized.blob.size)})
                </p>
                <button type="button" onClick={handleDownload} className="btn-primary px-5 py-2.5">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Resized Image
                </button>
              </div>
              <NextStepChain
                fromTool="Image Resizer"
                getFile={() => {
                  const ext =
                    resized.mime === 'image/jpeg'
                      ? 'jpg'
                      : resized.mime === 'image/webp'
                      ? 'webp'
                      : 'png';
                  return new File(
                    [resized.blob],
                    `${sanitizeBaseName(source.file.name)}-${resized.width}x${resized.height}.${ext}`,
                    { type: resized.mime }
                  );
                }}
                targets={[
                  { label: 'Compress to Target KB', path: '/image-compressor/' },
                  { label: 'Convert to PDF', path: '/image-to-pdf/' },
                  { label: 'Add Watermark', path: '/image-watermark-tool/' },
                ]}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
