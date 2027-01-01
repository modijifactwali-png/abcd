import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, PageSizes } from 'pdf-lib';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ArrowDownAZ,
  ArrowUpDown,
  Trash2,
  Download,
  FilePlus2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  LayoutGrid,
  List,
  GripVertical,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { NextStepChain } from '../../components/NextStepChain';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  downloadBlob,
  formatBytes,
  loadImageElement,
} from '../../lib/fileUtils';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';

type PageSizeOption = 'a4' | 'letter' | 'fit';
type OrientationOption = 'auto' | 'portrait' | 'landscape';
type MarginOption = 0 | 20 | 40;
type ViewMode = 'grid' | 'list';

interface QueuedImage {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
  formatLabel: string;
}

let imgSeq = 0;

function detectFormatLabel(file: File): string {
  if (file.type === 'image/png') return 'PNG';
  if (file.type === 'image/webp') return 'WebP';
  return 'JPG';
}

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

const PAGE_SIZE_OPTIONS: Array<{ value: PageSizeOption; label: string; detail: string }> = [
  { value: 'a4', label: 'A4', detail: '210 × 297 mm' },
  { value: 'letter', label: 'US Letter', detail: '8.5 × 11 in' },
  { value: 'fit', label: 'Auto Fit', detail: 'Match image' },
];

const ORIENTATION_OPTIONS: Array<{ value: OrientationOption; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
];

const MARGIN_OPTIONS: Array<{ value: MarginOption; label: string }> = [
  { value: 0, label: 'None' },
  { value: 20, label: 'Small' },
  { value: 40, label: 'Standard' },
];

export function ImageToPdfTool() {
  const { showToast } = useToast();
  const [images, setImages] = useState<QueuedImage[]>([]);
  const imagesRef = useRef<QueuedImage[]>([]);
  imagesRef.current = images;

  const [pageSize, setPageSize] = useState<PageSizeOption>('a4');
  const [orientation, setOrientation] = useState<OrientationOption>('auto');
  const [margin, setMargin] = useState<MarginOption>(20);
  const [outputName, setOutputName] = useState('toolixoo-images');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [generatedPageCount, setGeneratedPageCount] = useState<number>(0);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [creating, setCreating] = useState(false);
  const convertBusyRef = useRef(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Clean up all Object URLs reliably on unmount
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  // Auto-load image handed off from Image Compressor / Resizer
  useEffect(() => {
    const handoff = consumeToolHandoff('/image-to-pdf/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded image from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const invalidatePdf = () => {
    setPdfBlob(null);
    setGeneratedPageCount(0);
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    setError(null);
    invalidatePdf();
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
          formatLabel: detectFormatLabel(file),
        });
      } catch {
        failures.push(`"${file.name}" could not be decoded.`);
      }
    }

    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
    }
    if (failures.length > 0) {
      setError(
        failures.slice(0, 5).join(' ') +
          (failures.length > 5 ? ` (+${failures.length - 5} more)` : '')
      );
    }
    setLoadingFiles(false);
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= images.length || fromIndex === toIndex) return;
    invalidatePdf();
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const sortAlphabetically = () => {
    if (images.length < 2) return;
    invalidatePdf();
    setImages((prev) =>
      [...prev].sort((a, b) =>
        a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' })
      )
    );
    showToast('Sorted images A–Z by filename');
  };

  const reverseOrder = () => {
    if (images.length < 2) return;
    invalidatePdf();
    setImages((prev) => [...prev].reverse());
    showToast('Reversed page order');
  };

  const removeItem = (id: string) => {
    invalidatePdf();
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleReset = () => {
    images.forEach((item) => URL.revokeObjectURL(item.url));
    setImages([]);
    invalidatePdf();
    setProgress(null);
    setError(null);
  };

  const handleCardDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleCardDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleCardDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== targetIndex) {
      moveItem(dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleCardDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleCreatePdf = async () => {
    if (convertBusyRef.current || creating) return;
    if (images.length === 0) {
      setError('Add at least one image before creating a PDF.');
      return;
    }

    convertBusyRef.current = true;
    triggerPdfConvertRedirect('image-to-pdf', (msg) => showToast(msg, 'info'));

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
      setGeneratedPageCount(images.length);
      showToast(`Created ${images.length}-page PDF (${formatBytes(blob.size)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate PDF.');
    } finally {
      convertBusyRef.current = false;
      setCreating(false);
      setProgress(null);
    }
  };

  const sanitizedFileName = (() => {
    const trimmed = outputName.trim().replace(/[\\/:*?"<>|]/g, '') || 'toolixoo-images';
    return trimmed.toLowerCase().endsWith('.pdf') ? trimmed : `${trimmed}.pdf`;
  })();

  const handleDownload = () => {
    if (!pdfBlob) return;
    downloadBlob(pdfBlob, sanitizedFileName);
    showToast(`Downloaded ${sanitizedFileName}`);
  };

  const totalInputBytes = images.reduce((acc, item) => acc + item.file.size, 0);
  const isLargeBatch = images.length > 60 || totalInputBytes > 120 * 1024 * 1024;
  const progressPct =
    progress && progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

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

      {/* Upload Dropzone — full-size when empty, sleek compact bar when images are queued */}
      <FileDropzone
        accept="image/jpeg,image/png,image/webp"
        multiple
        compact={images.length > 0}
        disabled={loadingFiles || creating}
        label={
          images.length === 0
            ? 'Drop JPG, PNG, or WebP images here to build your PDF'
            : 'Add more images to this PDF'
        }
        hint={`Combine up to ${MAX_IMAGE_TO_PDF_PAGES} images (max 25 MB each) · Drag cards to reorder · 100% browser-local`}
        onFiles={handleFiles}
      />

      {loadingFiles && (
        <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm text-[#475569]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
          <span>Reading image dimensions and generating previews...</span>
        </div>
      )}

      {images.length > 0 && (
        <div className="space-y-6">
          {isLargeBatch && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
              Large batch detected ({images.length} pages · {formatBytes(totalInputBytes)}). PDF assembly runs locally in browser memory and may take several seconds—keep this tab open until complete.
            </div>
          )}

          {/* Queue toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
            <div className="text-xs sm:text-sm text-[#475569] tabular-nums">
              <strong className="font-bold text-[#0F172A]">{images.length}</strong> /{' '}
              {MAX_IMAGE_TO_PDF_PAGES} {images.length === 1 ? 'page' : 'pages'} queued
              <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
              <span>{formatBytes(totalInputBytes)} total</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={sortAlphabetically}
                    disabled={creating}
                    className="btn-secondary min-h-[34px] py-1.5 px-2.5 text-xs"
                    title="Sort pages alphabetically by filename"
                  >
                    <ArrowDownAZ className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    Sort A–Z
                  </button>
                  <button
                    type="button"
                    onClick={reverseOrder}
                    disabled={creating}
                    className="btn-secondary min-h-[34px] py-1.5 px-2.5 text-xs"
                    title="Reverse current page order"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    Reverse
                  </button>
                </>
              )}

              {/* Grid / List segmented switch */}
              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5"
                role="group"
                aria-label="Queue view mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-pressed={viewMode === 'grid'}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white text-[#0F172A] shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-pressed={viewMode === 'list'}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-white text-[#0F172A] shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">List</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleReset}
                disabled={creating}
                className="btn-secondary min-h-[34px] py-1.5 px-2.5 text-xs text-[#64748B] hover:text-[#DC2626] hover:border-red-200 hover:bg-red-50/40"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {/* Thumbnail Grid or Compact List */}
          {viewMode === 'grid' ? (
            <ul
              aria-label="Queued images for PDF"
              className="grid max-h-[520px] grid-cols-2 gap-3.5 overflow-y-auto p-0.5 sm:grid-cols-3 lg:grid-cols-4"
            >
              {images.map((item, idx) => {
                const isDragged = dragIndex === idx;
                const isDropTarget = dragOverIndex === idx;
                return (
                  <li
                    key={item.id}
                    draggable={!creating}
                    onDragStart={() => handleCardDragStart(idx)}
                    onDragOver={(e) => handleCardDragOver(e, idx)}
                    onDrop={(e) => handleCardDrop(e, idx)}
                    onDragEnd={handleCardDragEnd}
                    className={`group flex flex-col overflow-hidden rounded-xl border bg-white transition-all ${
                      isDropTarget
                        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
                        : 'border-slate-200 hover:border-slate-300'
                    } ${isDragged ? 'opacity-50' : ''}`}
                  >
                    {/* Preview canvas frame */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <img
                        src={item.url}
                        alt={`Page ${idx + 1}: ${item.file.name}`}
                        loading="lazy"
                        className="h-full w-full object-contain p-1.5"
                      />
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums backdrop-blur-xs">
                        <GripVertical className="h-3 w-3 opacity-70" aria-hidden="true" />
                        P{idx + 1}
                      </span>
                      <span className="absolute right-2 top-2 rounded-md bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#334155] border border-slate-200/80">
                        {item.formatLabel}
                      </span>
                    </div>

                    {/* Metadata + reorder/remove controls */}
                    <div className="flex flex-1 flex-col justify-between p-2.5">
                      <div className="min-w-0">
                        <p
                          className="truncate text-xs font-semibold text-[#0F172A]"
                          title={item.file.name}
                        >
                          {item.file.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#64748B] tabular-nums">
                          {item.width}×{item.height} · {formatBytes(item.file.size)}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-100 pt-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveItem(idx, idx - 1)}
                            disabled={idx === 0 || creating}
                            aria-label={`Move ${item.file.name} earlier`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(idx, idx + 1)}
                            disabled={idx === images.length - 1 || creating}
                            aria-label={`Move ${item.file.name} later`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          >
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={creating}
                          aria-label={`Remove ${item.file.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-35 cursor-pointer transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul
              aria-label="Queued images for PDF"
              className="max-h-[440px] divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 bg-white"
            >
              {images.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-7 min-w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 px-1.5 font-mono text-xs font-bold text-[#2563EB] tabular-nums">
                      {idx + 1}
                    </span>
                    <img
                      src={item.url}
                      alt={item.file.name}
                      loading="lazy"
                      className="h-12 w-12 shrink-0 rounded-md border border-slate-200 bg-slate-50 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {item.file.name}
                      </p>
                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                        {item.formatLabel} · {item.width} × {item.height}px ·{' '}
                        {formatBytes(item.file.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, idx - 1)}
                      disabled={idx === 0 || creating}
                      aria-label={`Move ${item.file.name} up`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, idx + 1)}
                      disabled={idx === images.length - 1 || creating}
                      aria-label={`Move ${item.file.name} down`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={creating}
                      aria-label={`Remove ${item.file.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Document Page Settings */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 space-y-5">
            <div className="grid gap-5 lg:grid-cols-3">
              {/* Page Size */}
              <div>
                <p className="text-xs font-semibold text-[#0F172A]">Page Size</p>
                <div
                  className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-white p-1"
                  role="group"
                  aria-label="Page size"
                >
                  {PAGE_SIZE_OPTIONS.map((opt) => {
                    const active = pageSize === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={creating}
                        aria-pressed={active}
                        onClick={() => {
                          setPageSize(opt.value);
                          invalidatePdf();
                        }}
                        className={`rounded-md px-2 py-2 text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2563EB] text-white shadow-2xs'
                            : 'text-[#334155] hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-xs font-semibold leading-tight">
                          {opt.label}
                        </span>
                        <span
                          className={`mt-0.5 block text-[10px] leading-tight ${
                            active ? 'text-blue-100' : 'text-[#64748B]'
                          }`}
                        >
                          {opt.detail}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Orientation */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F172A]">Orientation</p>
                  {pageSize === 'fit' && (
                    <span className="text-[11px] text-[#64748B]">Matched to image</span>
                  )}
                </div>
                <div
                  className={`mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-white p-1 ${
                    pageSize === 'fit' ? 'opacity-50' : ''
                  }`}
                  role="group"
                  aria-label="Page orientation"
                >
                  {ORIENTATION_OPTIONS.map((opt) => {
                    const active = orientation === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={pageSize === 'fit' || creating}
                        aria-pressed={active}
                        onClick={() => {
                          setOrientation(opt.value);
                          invalidatePdf();
                        }}
                        className={`rounded-md px-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          active
                            ? 'bg-[#2563EB] text-white shadow-2xs'
                            : 'text-[#334155] hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Page Margin */}
              <div>
                <p className="text-xs font-semibold text-[#0F172A]">Page Margin</p>
                <div
                  className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-white p-1"
                  role="group"
                  aria-label="Page margin"
                >
                  {MARGIN_OPTIONS.map((opt) => {
                    const active = margin === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={creating}
                        aria-pressed={active}
                        onClick={() => {
                          setMargin(opt.value);
                          invalidatePdf();
                        }}
                        className={`rounded-md px-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2563EB] text-white shadow-2xs'
                            : 'text-[#334155] hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Output filename + Primary convert CTA */}
            <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full sm:max-w-xs">
                <label
                  htmlFor="img2pdf-filename"
                  className="block text-xs font-semibold text-[#0F172A]"
                >
                  Output PDF Filename
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-slate-200 bg-white focus-within:border-[#2563EB] focus-within:ring-3 focus-within:ring-[#2563EB]/12">
                  <input
                    id="img2pdf-filename"
                    type="text"
                    value={outputName}
                    disabled={creating}
                    onChange={(e) => setOutputName(e.target.value)}
                    placeholder="toolixoo-images"
                    className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-[#0F172A] focus:outline-none"
                  />
                  <span className="pr-3 font-mono text-xs text-[#64748B] select-none">.pdf</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreatePdf}
                disabled={creating || loadingFiles}
                className="btn-primary w-full px-6 py-2.5 sm:w-auto"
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

            {/* Real progress indicator while embedding pages */}
            {creating && progress && (
              <div className="space-y-1.5" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-xs text-[#475569] tabular-nums">
                  <span>
                    Embedding page {progress.current} of {progress.total}...
                  </span>
                  <span className="font-mono font-semibold text-[#2563EB]">{progressPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-[width] duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ready to Download Banner */}
      {pdfBlob && (
        <div className="space-y-3">
          <div
            role="status"
            className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-[#0F172A]">PDF Ready to Download</p>
                <p className="mt-0.5 text-xs text-[#475569] tabular-nums">
                  {sanitizedFileName} · {generatedPageCount}{' '}
                  {generatedPageCount === 1 ? 'page' : 'pages'} · {formatBytes(pdfBlob.size)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={handleDownload} className="btn-primary px-5">
                <Download className="h-4 w-4" aria-hidden="true" />
                Download PDF
              </button>
              <button type="button" onClick={handleReset} className="btn-secondary">
                Start New Batch
              </button>
            </div>
          </div>

          <NextStepChain
            fromTool="Image to PDF"
            getFile={() => new File([pdfBlob], sanitizedFileName, { type: 'application/pdf' })}
            targets={[
              { label: 'Compress PDF', path: '/pdf-compressor/' },
              { label: 'Add Watermark', path: '/pdf-watermark-tool/' },
              { label: 'Add Page Numbers', path: '/pdf-page-numbering/' },
              { label: 'Protect with Password', path: '/pdf-password-protection/' },
            ]}
          />
        </div>
      )}
    </div>
  );
}
