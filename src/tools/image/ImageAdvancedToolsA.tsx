import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  ScanText,
  Trash2,
} from 'lucide-react';
import JSZip from 'jszip';
import { FileDropzone } from '../../components/FileDropzone';
import { copyTextToClipboard, downloadBlob, formatBytes, MAX_IMAGE_BYTES, sanitizeBaseName } from '../../lib/fileUtils';

/* =========================================================================
   13. HEIC TO JPG BATCH CONVERTER
   ========================================================================= */
interface HeicConvertedItem {
  id: string;
  originalName: string;
  originalSize: number;
  outBlob: Blob;
  previewUrl: string;
  outName: string;
}

export function HeicToJpgTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [quality, setQuality] = useState(90);
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [results, setResults] = useState<HeicConvertedItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      results.forEach((r) => URL.revokeObjectURL(r.previewUrl));
    };
  }, [results]);

  const convertAll = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setError('');
    results.forEach((r) => URL.revokeObjectURL(r.previewUrl));
    setResults([]);

    try {
      const mod = await import('heic2any');
      const heic2any = (mod.default ?? mod) as (opts: {
        blob: Blob;
        toType: string;
        quality?: number;
      }) => Promise<Blob | Blob[]>;

      const out: HeicConvertedItem[] = [];
      const ext = format === 'image/png' ? 'png' : 'jpg';

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setStatusMsg(`Converting ${i + 1} of ${files.length}: ${f.name}…`);
        let convertedBlob: Blob;
        if (/\.(heic|heif)$/i.test(f.name) || f.type.includes('heic') || f.type.includes('heif')) {
          const res = await heic2any({
            blob: f,
            toType: format,
            quality: quality / 100,
          });
          convertedBlob = Array.isArray(res) ? res[0] : res;
        } else {
          // Graceful Canvas fallback if user drops a non-HEIC photo
          const imgUrl = URL.createObjectURL(f);
          const img = new Image();
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error(`Unable to decode ${f.name}`));
            img.src = imgUrl;
          });
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(imgUrl);
          convertedBlob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encode failed'))), format, quality / 100)
          );
        }

        out.push({
          id: `${f.name}-${i}`,
          originalName: f.name,
          originalSize: f.size,
          outBlob: convertedBlob,
          previewUrl: URL.createObjectURL(convertedBlob),
          outName: `${sanitizeBaseName(f.name)}.${ext}`,
        });
      }

      setResults(out);
      setStatusMsg(`Converted ${out.length} ${out.length === 1 ? 'image' : 'images'}`);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Could not decode this HEIC file. Ensure it is a valid iPhone/Apple HEIC/HEIF image.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    results.forEach((r) => zip.file(r.outName, r.outBlob));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, 'toolixoo-heic-converted.zip');
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".heic,.heif,image/heic,image/heif,image/*"
        multiple
        maxSizeBytes={MAX_IMAGE_BYTES}
        onFiles={(newFiles) => {
          setError('');
          setFiles((prev) => [...prev, ...newFiles].slice(0, 20));
        }}
        title="Upload HEIC / HEIF photos (batch supported)"
        subtitle="Convert iPhone HEIC photos to JPG or PNG directly in your browser — up to 20 files at once"
      />

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Output Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="image/jpeg">JPG (Smallest size)</option>
                <option value="image/png">PNG (Lossless)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                JPG Quality ({quality}%)
              </label>
              <input
                type="range"
                min={50}
                max={100}
                value={quality}
                disabled={format === 'image/png'}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2 w-full accent-blue-600"
              />
            </div>
            <div className="flex items-end justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setResults([]);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]"
              >
                Clear ({files.length})
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={convertAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                {processing ? 'Converting…' : `Convert ${files.length} File${files.length > 1 ? 's' : ''}`}
              </button>
            </div>
          </div>

          {processing && <p className="text-xs text-[var(--text-muted)]">{statusMsg}</p>}

          {results.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  {results.length} Converted Ready
                </p>
                {results.length > 1 && (
                  <button
                    type="button"
                    onClick={downloadZip}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Download className="h-3.5 w-3.5" /> Download All as ZIP
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((r) => (
                  <div
                    key={r.id}
                    className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]"
                  >
                    <img src={r.previewUrl} alt={r.outName} className="h-36 w-full object-cover" />
                    <div className="flex items-center justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{r.outName}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{formatBytes(r.outBlob.size)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadBlob(r.outBlob, r.outName)}
                        className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white"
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
   14. SVG TO PNG CONVERTER
   ========================================================================= */
const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <rect width="240" height="240" rx="48" fill="#2563EB"/>
  <path d="M68 128l34 34 72-76" fill="none" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export function SvgToPngTool() {
  const [svgCode, setSvgCode] = useState(SAMPLE_SVG);
  const [fileName, setFileName] = useState('vector-icon');
  const [width, setWidth] = useState(1024);
  const [height, setHeight] = useState(1024);
  const [transparent, setTransparent] = useState(true);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [previewUrl, setPreviewUrl] = useState('');
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  const handleUpload = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFileName(sanitizeBaseName(f.name));
    const text = await f.text();
    setSvgCode(text);

    // Detect viewBox aspect ratio
    const vbMatch = text.match(/viewBox=["'][\d.\s-]+["']/i);
    if (vbMatch) {
      const nums = vbMatch[0].match(/[\d.]+/g)?.map(Number);
      if (nums && nums.length === 4 && nums[2] > 0 && nums[3] > 0) {
        const w = 1024;
        const h = Math.max(64, Math.round((nums[3] / nums[2]) * w));
        setWidth(w);
        setHeight(h);
      }
    }
  };

  useEffect(() => {
    let active = true;
    const render = async () => {
      setError('');
      if (!svgCode.trim().includes('<svg')) {
        setError('Please enter valid SVG markup starting with <svg>.');
        return;
      }
      try {
        const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error('Could not render SVG. Ensure xmlns="http://www.w3.org/2000/svg" is present.'));
          img.src = url;
        });

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(16, Math.min(4096, width));
        canvas.height = Math.max(16, Math.min(4096, height));
        const ctx = canvas.getContext('2d')!;
        if (!transparent) {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        const outBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
        if (!active || !outBlob) return;
        setPngBlob(outBlob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(outBlob);
        });
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'SVG rendering failed.');
      }
    };
    const timer = setTimeout(render, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [svgCode, width, height, transparent, bgColor]);

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".svg,image/svg+xml"
        maxSizeBytes={MAX_IMAGE_BYTES}
        onFiles={handleUpload}
        title="Upload an SVG vector file (or edit SVG code below)"
        subtitle="Export crisp transparent or solid-background PNGs at any resolution up to 4096px"
      />

      <div className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Width (px)</label>
          <input
            type="number"
            min={16}
            max={4096}
            value={width}
            onChange={(e) => setWidth(Math.max(16, Math.min(4096, Number(e.target.value) || 512)))}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Height (px)</label>
          <input
            type="number"
            min={16}
            max={4096}
            value={height}
            onChange={(e) => setHeight(Math.max(16, Math.min(4096, Number(e.target.value) || 512)))}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Background</label>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={transparent}
                onChange={(e) => setTransparent(e.target.checked)}
                className="accent-blue-600"
              />
              Transparent
            </label>
            {!transparent && (
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-[var(--border)]"
              />
            )}
          </div>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            disabled={!pngBlob}
            onClick={() => pngBlob && downloadBlob(pngBlob, `${fileName}-${width}x${height}.png`)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Download PNG
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">SVG Markup</label>
          <textarea
            rows={10}
            value={svgCode}
            onChange={(e) => setSvgCode(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">Rendered PNG Preview</span>
            {pngBlob && <span className="text-[var(--text-muted)]">{formatBytes(pngBlob.size)}</span>}
          </div>
          <div
            className="flex h-[228px] items-center justify-center rounded-xl border border-[var(--border)] p-4"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            }}
          >
            {previewUrl && <img src={previewUrl} alt="PNG preview" className="max-h-full max-w-full object-contain" />}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   15. IMAGE TO TEXT OCR
   ========================================================================= */
const IMG_OCR_LANGS = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi (हिन्दी)' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
];

export function ImageToTextOcrTool() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [lang, setLang] = useState('eng');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setText('');
    setConfidence(null);
    setFile(f);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const extractText = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(5);
    setError('');
    try {
      const Tesseract = await import('tesseract.js');
      const res = await Tesseract.recognize(file, lang, {
        logger: (m) => {
          if (typeof m.progress === 'number') {
            setProgress(Math.max(5, Math.round(m.progress * 100)));
          }
        },
      });
      setText((res.data.text || '').trim());
      setConfidence(Math.round(res.data.confidence || 0));
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OCR failed on this image.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      {!file ? (
        <FileDropzone
          accept="image/jpeg,image/png,image/webp,image/bmp"
          maxSizeBytes={MAX_IMAGE_BYTES}
          onFiles={handleFile}
          title="Upload an image (JPG, PNG, WebP) to extract text"
          subtitle="Runs Tesseract OCR locally on screenshots, receipts, notes, and scanned documents"
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
              <img src={previewUrl} alt={file.name} className="mx-auto max-h-72 rounded-xl object-contain" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                disabled={processing}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                {IMG_OCR_LANGS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={processing}
                onClick={extractText}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
                {processing ? `Recognizing (${progress}%)…` : 'Extract Text (OCR)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setText('');
                  setConfidence(null);
                }}
                className="rounded-xl border border-[var(--border)] p-2 text-[var(--text-muted)] hover:text-red-500"
                aria-label="Remove image"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {processing && (
              <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                Extracted Text {confidence !== null ? `(${confidence}% confidence)` : ''}
              </span>
              {text && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await copyTextToClipboard(text);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-semibold"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlob(
                        new Blob([text], { type: 'text/plain;charset=utf-8' }),
                        `${sanitizeBaseName(file.name)}-text.txt`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> .TXT
                  </button>
                </div>
              )}
            </div>
            <textarea
              rows={13}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Click 'Extract Text (OCR)' to read text from the uploaded image…"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-primary)]"
            />
          </div>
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
