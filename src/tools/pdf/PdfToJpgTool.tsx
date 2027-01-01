import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  FileImage,
  Download,
  Archive,
  RotateCcw,
  AlertCircle,
  Loader2,
  FileText,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { MAX_PDF_BYTES, downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';

interface RenderedPage {
  pageNumber: number;
  filename: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

function parsePageSelection(input: string, maxPages: number): { pages?: number[]; error?: string } {
  const cleaned = input.trim();
  if (!cleaned) return { error: 'Enter page numbers or ranges (e.g., 1, 3-5).' };

  const set = new Set<number>();
  const tokens = cleaned.split(',').map((t) => t.trim()).filter(Boolean);

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const n = Number(token);
      if (n < 1 || n > maxPages) {
        return { error: `Page ${n} is out of range (1–${maxPages}).` };
      }
      set.add(n);
    } else if (/^\d+\s*-\s*\d+$/.test(token)) {
      const [s, e] = token.split('-').map((v) => Number(v.trim()));
      if (s < 1 || e < 1 || s > maxPages || e > maxPages || s > e) {
        return { error: `Invalid range "${token}". Valid pages: 1–${maxPages}.` };
      }
      for (let i = s; i <= e; i++) set.add(i);
    } else {
      return { error: `Invalid page syntax "${token}".` };
    }
  }

  const pages = Array.from(set).sort((a, b) => a - b);
  if (pages.length > 999) {
    return {
      error: 'Maximum 999 pages can be rendered per batch.',
    };
  }
  return { pages };
}

export function PdfToJpgTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);

  const [selectionMode, setSelectionMode] = useState<'all' | 'custom'>('all');
  const [customRange, setCustomRange] = useState<string>('1');
  const [scale, setScale] = useState<number>(1.5);
  const [jpgQuality, setJpgQuality] = useState<number>(88);

  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [rendering, setRendering] = useState(false);
  const convertBusyRef = useRef(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      pages.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [pages]);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-to-jpg/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded PDF from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearRendered = () => {
    setPages((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url));
      return [];
    });
  };

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    clearRendered();

    const isPdf =
      picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please select a valid PDF document.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError(`PDF exceeds 50 MB maximum (${formatBytes(picked.size)}).`);
      return;
    }

    try {
      const buffer = await picked.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      const loadingTask = pdfjsLib.getDocument({ data: uint8.slice() });
      const pdfDoc = await loadingTask.promise;
      const total = pdfDoc.numPages;
      await loadingTask.destroy();

      setFile(picked);
      setPdfData(uint8);
      setPageCount(total);
      setSelectionMode(total > 40 ? 'custom' : 'all');
      setCustomRange(total > 1 ? `1-${Math.min(5, total)}` : '1');
    } catch {
      setError('Unable to open this PDF. It may be password-protected or corrupted.');
    }
  };

  const handleConvert = async () => {
    if (convertBusyRef.current || rendering || !file || !pdfData) return;

    let targetPages: number[] = [];
    if (selectionMode === 'all') {
      if (pageCount > 999) {
        setError(
          `This PDF has ${pageCount} pages. Switch to Specific Pages to convert up to 999 pages per batch.`
        );
        return;
      }
      targetPages = Array.from({ length: pageCount }, (_, i) => i + 1);
    } else {
      const parsed = parsePageSelection(customRange, pageCount);
      if (parsed.error || !parsed.pages) {
        setError(parsed.error ?? 'Invalid page selection.');
        return;
      }
      targetPages = parsed.pages;
    }

    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-to-jpg', (msg) => showToast(msg, 'info'));
    setError(null);
    clearRendered();

    setRendering(true);
    setProgress({ current: 0, total: targetPages.length });

    try {
      const loadingTask = pdfjsLib.getDocument({ data: pdfData.slice() });
      const pdfDoc = await loadingTask.promise;
      const baseName = sanitizeBaseName(file.name);
      const rendered: RenderedPage[] = [];

      for (let i = 0; i < targetPages.length; i++) {
        const pageNum = targetPages[i];
        setProgress({ current: i + 1, total: targetPages.length });

        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable.');

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error(`Failed to export page ${pageNum}.`))),
            'image/jpeg',
            jpgQuality / 100
          );
        });

        rendered.push({
          pageNumber: pageNum,
          filename: `${baseName}-page-${pageNum}.jpg`,
          blob,
          url: URL.createObjectURL(blob),
          width: canvas.width,
          height: canvas.height,
        });
      }

      await loadingTask.destroy();
      setPages(rendered);
      showToast(`Rendered ${rendered.length} JPG ${rendered.length === 1 ? 'image' : 'images'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF rendering failed.');
    } finally {
      convertBusyRef.current = false;
      setRendering(false);
      setProgress(null);
    }
  };

  const handleDownloadZip = async () => {
    if (!file || pages.length === 0) return;
    const zip = new JSZip();
    pages.forEach((p) => {
      zip.file(p.filename, p.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const zipName = `${sanitizeBaseName(file.name)}-jpg-pages.zip`;
    downloadBlob(zipBlob, zipName);
    showToast(`Downloaded ${zipName}`);
  };

  const handleReset = () => {
    clearRendered();
    setFile(null);
    setPdfData(null);
    setPageCount(0);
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

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF document here to convert pages to JPG"
          hint="Maximum 50 MB · Local PDF.js rendering with preview and ZIP download"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0F172A]">{file.name}</p>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <button type="button" onClick={handleReset} className="btn-secondary py-1.5 px-3 text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Change PDF
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A]">Pages to Convert</label>
                <div className="mt-1.5 flex rounded-lg border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setSelectionMode('all')}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectionMode === 'all'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    All ({pageCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectionMode('custom')}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectionMode === 'custom'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    Specific
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="pdf-jpg-scale" className="block text-xs font-semibold text-[#0F172A]">
                  Resolution Scale
                </label>
                <select
                  id="pdf-jpg-scale"
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="input-field mt-1.5 text-sm"
                >
                  <option value={1}>Standard (1.0x)</option>
                  <option value={1.5}>Sharp (1.5x Recommended)</option>
                  <option value={2}>High DPI (2.0x)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="pdf-jpg-quality" className="text-xs font-semibold text-[#0F172A]">
                    JPG Quality
                  </label>
                  <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                    {jpgQuality}%
                  </span>
                </div>
                <input
                  id="pdf-jpg-quality"
                  type="range"
                  min={50}
                  max={100}
                  value={jpgQuality}
                  onChange={(e) => setJpgQuality(Number(e.target.value))}
                  className="mt-3.5 w-full accent-[#2563EB]"
                />
              </div>
            </div>

            {selectionMode === 'custom' && (
              <div>
                <label htmlFor="pdf-jpg-range" className="block text-xs font-semibold text-[#0F172A]">
                  Page Selection (1–{pageCount})
                </label>
                <input
                  id="pdf-jpg-range"
                  type="text"
                  value={customRange}
                  onChange={(e) => setCustomRange(e.target.value)}
                  placeholder="e.g. 1, 3-5"
                  className="input-field mt-1.5 font-mono"
                />
              </div>
            )}

            {selectionMode === 'all' && pageCount > 40 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                Rendering all {pageCount} pages to JPG runs locally in browser memory and may take a moment. Switch to Specific Pages if you only need certain pages.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#64748B] tabular-nums">
                {progress
                  ? `Rendering page ${progress.current} of ${progress.total}...`
                  : 'Pages render locally onto an HTML5 Canvas.'}
              </span>
              <button
                type="button"
                onClick={handleConvert}
                disabled={rendering}
                className="btn-primary px-5 py-2.5"
              >
                {rendering ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileImage className="h-4 w-4" aria-hidden="true" />
                )}
                {rendering ? 'Rendering Pages...' : 'Convert to JPG'}
              </button>
            </div>
          </div>

          {pages.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-[#0F172A]">
                  Rendered JPG Images ({pages.length})
                </h2>
                {pages.length > 1 && (
                  <button type="button" onClick={handleDownloadZip} className="btn-primary text-xs">
                    <Archive className="h-4 w-4" aria-hidden="true" />
                    Download All as ZIP
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pages.map((p) => (
                  <div
                    key={p.pageNumber}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="flex h-52 items-center justify-center bg-slate-100 p-3">
                      <img
                        src={p.url}
                        alt={`Rendered PDF page ${p.pageNumber}`}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain rounded shadow-xs"
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A]">
                          Page {p.pageNumber}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                          {p.width}×{p.height} · {formatBytes(p.blob.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          downloadBlob(p.blob, p.filename);
                          showToast(`Downloaded ${p.filename}`);
                        }}
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        JPG
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
