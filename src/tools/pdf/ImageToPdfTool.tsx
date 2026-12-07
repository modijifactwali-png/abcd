import { useEffect, useState } from 'react';
import { PDFDocument, PageSizes } from 'pdf-lib';
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Download,
  FilePlus2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  downloadBlob,
  formatBytes,
  loadImageElement,
} from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type PageSizeOption = 'a4' | 'letter' | 'fit';
type OrientationOption = 'auto' | 'portrait' | 'landscape';
type MarginOption = 0 | 20 | 40;

interface QueuedImage {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
}

let imgSeq = 0;

async function fileToEmbeddableBytes(
  file: File,
  url: string,
  width: number,
  height: number
): Promise<{ kind: 'jpg' | 'png'; bytes: Uint8Array }> {
  if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
    const buf = await file.arrayBuffer();
    return { kind: 'jpg', bytes: new Uint8Array(buf) };
  }
  if (file.type === 'image/png') {
    const buf = await file.arrayBuffer();
    return { kind: 'png', bytes: new Uint8Array(buf) };
  }

  // Convert WebP (or other browser-decoded bitmap) cleanly to JPEG via Canvas
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Could not render "${file.name}" for PDF embedding.`));
    img.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser Canvas 2D context is unavailable.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Failed to convert "${file.name}" for PDF.`))),
      'image/jpeg',
      0.92
    );
  });
  const buf = await blob.arrayBuffer();
  return { kind: 'jpg', bytes: new Uint8Array(buf) };
}

const MAX_IMAGE_TO_PDF_PAGES = 999;

export function ImageToPdfTool() {
  const { showToast } = useToast();
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>('a4');
  const [orientation, setOrientation] = useState<OrientationOption>('auto');
  const [margin, setMargin] = useState<MarginOption>(20);

  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [creating, setCreating] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      images.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  const handleFiles = async (fileList: FileList | File[]) => {
    setError(null);
    setPdfBlob(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    if (images.length + incoming.length > MAX_IMAGE_TO_PDF_PAGES) {
      setError(`You can combine up to ${MAX_IMAGE_TO_PDF_PAGES} pages (images) into a single PDF.`);
      return;
    }

    setLoadingFiles(true);
    const added: QueuedImage[] = [];
    const failures: string[] = [];

    for (const file of incoming) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
        failures.push(`"${file.name}" is not a supported JPG, PNG, or WebP image.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        failures.push(`"${file.name}" exceeds the 25 MB limit.`);
        continue;
      }

      try {
        const { img, objectUrl } = await loadImageElement(file);
        added.push({
          id: `img2pdf-${++imgSeq}`,
          file,
          url: objectUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      } catch {
        failures.push(`"${file.name}" could not be decoded.`);
      }
    }

    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
    }
    if (failures.length > 0) {
      setError(failures.slice(0, 5).join(' ') + (failures.length > 5 ? ` (+${failures.length - 5} more)` : ''));
    }
    setLoadingFiles(false);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= images.length) return;
    setPdfBlob(null);
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const removeItem = (id: string) => {
    setPdfBlob(null);
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleReset = () => {
    images.forEach((item) => URL.revokeObjectURL(item.url));
    setImages([]);
    setPdfBlob(null);
    setProgress(null);
    setError(null);
  };

  const handleCreatePdf = async () => {
    if (images.length === 0) {
      setError('Add at least one image before creating a PDF.');
      return;
    }

    setError(null);
    setCreating(true);
    setProgress({ current: 0, total: images.length });
    try {
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        setProgress({ current: i + 1, total: images.length });

        const embedData = await fileToEmbeddableBytes(
          item.file,
          item.url,
          item.width,
          item.height
        );
        const embedded =
          embedData.kind === 'png'
            ? await pdfDoc.embedPng(embedData.bytes)
            : await pdfDoc.embedJpg(embedData.bytes);

        let pageWidth: number;
        let pageHeight: number;

        if (pageSize === 'fit') {
          const ptW = item.width * 0.75;
          const ptH = item.height * 0.75;
          pageWidth = ptW + margin * 2;
          pageHeight = ptH + margin * 2;
        } else {
          const [baseW, baseH] = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
          const useLandscape =
            orientation === 'landscape' ||
            (orientation === 'auto' && item.width > item.height);
          pageWidth = useLandscape ? baseH : baseW;
          pageHeight = useLandscape ? baseW : baseH;
        }

        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        const availW = Math.max(10, pageWidth - margin * 2);
        const availH = Math.max(10, pageHeight - margin * 2);
        const scale = Math.min(availW / item.width, availH / item.height);
        const drawW = item.width * scale;
        const drawH = item.height * scale;
        const x = (pageWidth - drawW) / 2;
        const y = (pageHeight - drawH) / 2;

        page.drawImage(embedded, {
          x,
          y,
          width: drawW,
          height: drawH,
        });

        // Yield briefly on large multi-page batches so the browser UI stays responsive
        if (i % 15 === 14) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }

      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      setPdfBlob(blob);
      showToast(`Created ${images.length}-page PDF (${formatBytes(blob.size)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate PDF.');
    } finally {
      setCreating(false);
      setProgress(null);
    }
  };

  const handleDownload = () => {
    if (!pdfBlob) return;
    downloadBlob(pdfBlob, 'toolixoo-images.pdf');
    showToast('Downloaded toolixoo-images.pdf');
  };

  const totalInputBytes = images.reduce((acc, item) => acc + item.file.size, 0);
  const isLargeBatch = images.length > 60 || totalInputBytes > 120 * 1024 * 1024;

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

      <FileDropzone
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={loadingFiles || creating}
        label={
          images.length === 0
            ? 'Drop one or more JPG, PNG, or WebP images here'
            : 'Add more images to your PDF'
        }
        hint={`Up to ${MAX_IMAGE_TO_PDF_PAGES} pages (max 25 MB per image) · Reorder pages · Processed locally`}
        onFiles={handleFiles}
      />

      {loadingFiles && (
        <div className="flex items-center gap-2 text-sm text-[#475569]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
          <span>Loading images...</span>
        </div>
      )}

      {images.length > 0 && (
        <div className="space-y-5">
          {isLargeBatch && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              Large batch detected ({images.length} pages · {formatBytes(totalInputBytes)}). PDF generation runs locally in your browser memory and may take several seconds—keep this tab open until complete.
            </div>
          )}

          {/* Layout Settings */}
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-3">
            <div>
              <label htmlFor="img2pdf-size" className="block text-xs font-semibold text-[#0F172A]">
                Page Size
              </label>
              <select
                id="img2pdf-size"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.target.value as PageSizeOption);
                  setPdfBlob(null);
                }}
                className="input-field mt-1.5 text-sm"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="fit">Fit Page to Each Image</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="img2pdf-orient"
                className="block text-xs font-semibold text-[#0F172A]"
              >
                Orientation
              </label>
              <select
                id="img2pdf-orient"
                value={orientation}
                disabled={pageSize === 'fit'}
                onChange={(e) => {
                  setOrientation(e.target.value as OrientationOption);
                  setPdfBlob(null);
                }}
                className="input-field mt-1.5 text-sm disabled:opacity-50"
              >
                <option value="auto">Auto (Match Image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <div>
              <label htmlFor="img2pdf-margin" className="block text-xs font-semibold text-[#0F172A]">
                Page Margin
              </label>
              <select
                id="img2pdf-margin"
                value={margin}
                onChange={(e) => {
                  setMargin(Number(e.target.value) as MarginOption);
                  setPdfBlob(null);
                }}
                className="input-field mt-1.5 text-sm"
              >
                <option value={0}>No Margin (Full Bleed)</option>
                <option value={20}>Small Margin</option>
                <option value={40}>Standard Margin</option>
              </select>
            </div>
          </div>

          {/* Image queue */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span className="tabular-nums">
                <strong className="text-[#0F172A]">{images.length}</strong> / {MAX_IMAGE_TO_PDF_PAGES}{' '}
                {images.length === 1 ? 'page' : 'pages'} queued · {formatBytes(totalInputBytes)} total
              </span>
              <button type="button" onClick={handleReset} className="btn-secondary py-1.5 px-3 text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear All
              </button>
            </div>

            <ul className="max-h-[420px] overflow-y-auto divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {images.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-7 min-w-7 px-1.5 shrink-0 items-center justify-center rounded-md bg-blue-50 font-mono text-xs font-bold text-[#2563EB] tabular-nums">
                      {idx + 1}
                    </span>
                    <img
                      src={item.url}
                      alt={item.file.name}
                      loading="lazy"
                      className="h-12 w-12 shrink-0 rounded border border-slate-200 object-cover bg-slate-50"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {item.file.name}
                      </p>
                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                        {item.width} × {item.height}px · {formatBytes(item.file.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${item.file.name} up`}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === images.length - 1}
                      aria-label={`Move ${item.file.name} down`}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#64748B] tabular-nums">
              {progress
                ? `Embedding page ${progress.current} of ${progress.total}...`
                : 'Each image is scaled proportionally onto its own page using pdf-lib.'}
            </p>
            <button
              type="button"
              onClick={handleCreatePdf}
              disabled={creating}
              className="btn-primary px-5 py-2.5"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              )}
              {creating && progress
                ? `Creating PDF (${progress.current}/${progress.total})...`
                : `Convert ${images.length} ${images.length === 1 ? 'Image' : 'Images'} to PDF`}
            </button>
          </div>
        </div>
      )}

      {pdfBlob && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-[#0F172A]">PDF Ready to Download</p>
            <p className="mt-0.5 text-xs text-[#475569] tabular-nums">
              toolixoo-images.pdf · {images.length} {images.length === 1 ? 'page' : 'pages'} ·{' '}
              {formatBytes(pdfBlob.size)}
            </p>
          </div>
          <button type="button" onClick={handleDownload} className="btn-primary">
            <Download className="h-4 w-4" aria-hidden="true" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}
