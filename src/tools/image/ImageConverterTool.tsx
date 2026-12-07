import { useEffect, useState } from 'react';
import { Download, RefreshCw, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  downloadBlob,
  formatBytes,
  loadImageElement,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type TargetMime = 'image/jpeg' | 'image/png' | 'image/webp';

interface SourceInfo {
  file: File;
  url: string;
  width: number;
  height: number;
}

interface ConvertedInfo {
  blob: Blob;
  url: string;
  mime: TargetMime;
}

const TARGET_FORMATS: Array<{ mime: TargetMime; label: string; ext: string; note: string }> = [
  { mime: 'image/jpeg', label: 'JPG / JPEG', ext: 'jpg', note: 'Universal photo format (fills transparency)' },
  { mime: 'image/png', label: 'PNG', ext: 'png', note: 'Lossless with full alpha transparency' },
  { mime: 'image/webp', label: 'WebP', ext: 'webp', note: 'Modern lightweight web format with transparency' },
];

export function ImageConverterTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<SourceInfo | null>(null);
  const [targetMime, setTargetMime] = useState<TargetMime>('image/jpeg');
  const [matteColor, setMatteColor] = useState<string>('#FFFFFF');
  const [quality, setQuality] = useState<number>(90);
  const [converted, setConverted] = useState<ConvertedInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (converted?.url) URL.revokeObjectURL(converted.url);
    };
  }, [converted?.url]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setConverted(null);

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      setError('Unsupported file type. Upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`File exceeds 25 MB maximum (${formatBytes(file.size)}).`);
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
      // Default to a different format from the uploaded file
      if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        setTargetMime('image/webp');
      } else {
        setTargetMime('image/jpeg');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode image.');
    }
  };

  const handleConvert = async () => {
    if (!source) return;
    setProcessing(true);
    setError(null);

    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to render source image.'));
        img.src = source.url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');

      // Fill background matte when exporting to JPEG (no alpha channel support)
      if (targetMime === 'image/jpeg') {
        ctx.fillStyle = matteColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Image conversion failed in this browser.'))),
          targetMime,
          targetMime === 'image/png' ? undefined : quality / 100
        );
      });

      const url = URL.createObjectURL(blob);
      setConverted((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { blob, url, mime: targetMime };
      });
      const label = TARGET_FORMATS.find((f) => f.mime === targetMime)?.label ?? targetMime;
      showToast(`Converted to ${label}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!converted || !source) return;
    const ext = TARGET_FORMATS.find((f) => f.mime === converted.mime)?.ext ?? 'img';
    const filename = `${sanitizeBaseName(source.file.name)}.${ext}`;
    downloadBlob(converted.blob, filename);
    showToast(`Downloaded ${filename}`);
  };

  const handleReset = () => {
    setSource(null);
    setConverted(null);
    setError(null);
    setMatteColor('#FFFFFF');
    setQuality(90);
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
          accept="image/jpeg,image/png,image/webp"
          label="Drop a JPG, PNG, or WebP image to convert"
          hint="Maximum 25 MB · Clean transparency matte fill for JPG conversions"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span>
                Source: <strong className="text-[#0F172A]">{source.file.name}</strong> ({source.file.type.replace('image/', '').toUpperCase()} · {formatBytes(source.file.size)})
              </span>
              <button type="button" onClick={handleReset} className="btn-secondary py-1.5 px-3 text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#0F172A]">Convert To</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {TARGET_FORMATS.map((fmt) => {
                  const active = targetMime === fmt.mime;
                  return (
                    <button
                      key={fmt.mime}
                      type="button"
                      onClick={() => {
                        setTargetMime(fmt.mime);
                        setConverted(null);
                      }}
                      className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#2563EB] bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className={`text-sm font-bold ${active ? 'text-[#2563EB]' : 'text-[#0F172A]'}`}>
                        {fmt.label}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">{fmt.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {targetMime === 'image/jpeg' && (
                <div>
                  <label htmlFor="matte-color" className="block text-xs font-semibold text-[#0F172A]">
                    Background Fill for Transparent Pixels
                  </label>
                  <div className="mt-1.5 flex items-center gap-3">
                    <input
                      id="matte-color"
                      type="color"
                      value={matteColor}
                      onChange={(e) => setMatteColor(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded border border-slate-300 bg-white p-1"
                    />
                    <span className="font-mono text-xs text-[#475569]">{matteColor.toUpperCase()}</span>
                  </div>
                </div>
              )}

              {targetMime !== 'image/png' && (
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="convert-quality" className="text-xs font-semibold text-[#0F172A]">
                      Export Quality
                    </label>
                    <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                      {quality}%
                    </span>
                  </div>
                  <input
                    id="convert-quality"
                    type="range"
                    min={40}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="mt-3 w-full accent-[#2563EB]"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleConvert}
                disabled={processing}
                className="btn-primary px-5 py-2.5"
              >
                <RefreshCw className={`h-4 w-4 ${processing ? 'animate-spin' : ''}`} aria-hidden="true" />
                {processing ? 'Converting...' : 'Convert Image'}
              </button>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">Original Image</span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {source.width} × {source.height}px · {formatBytes(source.file.size)}
                </span>
              </div>
              <div className="checkerboard-bg flex h-60 items-center justify-center p-3">
                <img
                  src={source.url}
                  alt="Source image preview"
                  className="max-h-full max-w-full object-contain rounded"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                  {converted && <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />}
                  Converted Result
                </span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {converted ? `${converted.mime.replace('image/', '').toUpperCase()} · ${formatBytes(converted.blob.size)}` : 'Waiting'}
                </span>
              </div>
              <div className="checkerboard-bg flex h-60 items-center justify-center p-3">
                {converted ? (
                  <img
                    src={converted.url}
                    alt="Converted image preview"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                ) : (
                  <p className="text-xs text-[#64748B]">Click Convert Image to preview the converted file.</p>
                )}
              </div>
            </div>
          </div>

          {converted && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <p className="text-xs font-medium text-[#16A34A]">
                Conversion complete ({formatBytes(converted.blob.size)})
              </p>
              <button type="button" onClick={handleDownload} className="btn-primary px-5 py-2.5">
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Converted Image
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
