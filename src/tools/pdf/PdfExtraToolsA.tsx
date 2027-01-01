import { useEffect, useRef, useState } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import {
  Download,
  RotateCcw,
  RotateCw,
  AlertCircle,
  Loader2,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Trash2,
  Check,
  Minimize2,
  Save,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { NextStepChain } from '../../components/NextStepChain';
import { MAX_PDF_BYTES, downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 1. PDF COMPRESSOR
 * ============================================================================ */

type CompressLevel = 'light' | 'balanced' | 'strong';

export interface PdfCompressorToolProps {
  initialLevel?: CompressLevel;
  targetKbHint?: number;
}

export function PdfCompressorTool({ initialLevel, targetKbHint }: PdfCompressorToolProps = {}) {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [level, setLevel] = useState<CompressLevel>(initialLevel ?? 'balanced');
  const [processing, setProcessing] = useState(false);
  const convertBusyRef = useRef(false);
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialLevel) setLevel(initialLevel);
  }, [initialLevel]);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-compressor/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded PDF from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setResultBlob(null);
    setProgress(0);
    setCurrentPage(0);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError('PDF exceeds 50 MB limit.');
      return;
    }
    try {
      const buf = new Uint8Array(await picked.arrayBuffer());
      const doc = await PDFDocument.load(buf);
      setFile(picked);
      setBytes(buf);
      setPageCount(doc.getPageCount());
    } catch {
      setError('Could not read this PDF. It may be encrypted or damaged.');
    }
  };

  const handleCompress = async () => {
    if (convertBusyRef.current || processing || !file || !bytes) return;
    if (level !== 'light' && pageCount > 999) {
      setError('Raster compression supports up to 999 pages per batch. Use Light (Lossless) for longer PDFs.');
      return;
    }

    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-compressor', (msg) => showToast(msg, 'info'));
    setError(null);
    setProcessing(true);
    setProgress(4);
    setCurrentPage(0);
    setResultBlob(null);

    try {
      if (level === 'light') {
        const doc = await PDFDocument.load(bytes);
        const saved = await doc.save({ useObjectStreams: true });
        setProgress(100);
        const blob = new Blob([saved.buffer as ArrayBuffer], { type: 'application/pdf' });
        setResultBlob(blob);
        showToast(`Optimized PDF (${formatBytes(file.size)} → ${formatBytes(blob.size)})`);
      } else {
        const scale = level === 'balanced' ? 1.25 : 0.95;
        const quality = level === 'balanced' ? 0.65 : 0.42;
        const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
        const pdfDoc = await loadingTask.promise;
        const outDoc = await PDFDocument.create();

        for (let p = 1; p <= pdfDoc.numPages; p++) {
          setCurrentPage(p);
          setProgress(Math.round((p / pdfDoc.numPages) * 94));
          const page = await pdfDoc.getPage(p);
          const origVp = page.getViewport({ scale: 1 });
          const renderVp = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(renderVp.width));
          canvas.height = Math.max(1, Math.round(renderVp.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable.');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;

          const jpgBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (b) => (b ? resolve(b) : reject(new Error('Failed to encode page.'))),
              'image/jpeg',
              quality
            );
          });
          const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
          const embedded = await outDoc.embedJpg(jpgBytes);
          const newPage = outDoc.addPage([origVp.width, origVp.height]);
          newPage.drawImage(embedded, {
            x: 0,
            y: 0,
            width: origVp.width,
            height: origVp.height,
          });
        }

        await loadingTask.destroy();
        const saved = await outDoc.save({ useObjectStreams: true });
        let finalBlob = new Blob([saved.buffer as ArrayBuffer], { type: 'application/pdf' });

        // If rasterized PDF ended up larger than original (e.g. pure text PDF), check lossless and pick smaller
        if (finalBlob.size >= file.size) {
          const losslessDoc = await PDFDocument.load(bytes);
          const losslessSaved = await losslessDoc.save({ useObjectStreams: true });
          const losslessBlob = new Blob([losslessSaved.buffer as ArrayBuffer], {
            type: 'application/pdf',
          });
          if (losslessBlob.size < finalBlob.size) {
            finalBlob = losslessBlob;
          }
        }

        setProgress(100);
        setResultBlob(finalBlob);
        showToast(`Compressed PDF (${formatBytes(file.size)} → ${formatBytes(finalBlob.size)})`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF compression failed.');
    } finally {
      convertBusyRef.current = false;
      setProcessing(false);
    }
  };

  const savedBytes = file && resultBlob ? file.size - resultBlob.size : 0;
  const savingsPct = file && resultBlob && file.size > 0 ? (savedBytes / file.size) * 100 : 0;
  const afterBarWidth =
    file && resultBlob && file.size > 0
      ? Math.max(4, Math.min(100, (resultBlob.size / file.size) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {targetKbHint && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-[#1E3A8A]">
          <span>
            <strong className="font-bold">Target Preset Active: Under {targetKbHint} KB</strong> —{' '}
            {level === 'strong'
              ? 'Strong compression is pre-selected for maximum size reduction.'
              : 'Balanced compression is pre-selected. Switch to Strong if your scan still exceeds the portal limit.'}
          </span>
          {resultBlob && (
            <span
              className={`rounded-md px-2 py-0.5 font-mono font-bold tabular-nums ${
                resultBlob.size <= targetKbHint * 1024
                  ? 'bg-emerald-100 text-[#15803D]'
                  : 'bg-amber-100 text-[#B45309]'
              }`}
            >
              {resultBlob.size <= targetKbHint * 1024
                ? `Under ${targetKbHint} KB ✓ (${formatBytes(resultBlob.size)})`
                : `Output: ${formatBytes(resultBlob.size)} — try Strong mode`}
            </span>
          )}
        </div>
      )}

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          label={
            targetKbHint
              ? `Drop a PDF document here to compress under ${targetKbHint} KB`
              : 'Drop a PDF document here to compress'
          }
          hint="Maximum 50 MB · Choose lossless optimization or image-level compression"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          {/* File Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="truncate">
              <strong className="text-[#0F172A]">{file.name}</strong> · {pageCount} pages ·{' '}
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                {formatBytes(file.size)}
              </span>
            </span>
            <button
              type="button"
              disabled={processing}
              onClick={() => {
                setFile(null);
                setBytes(null);
                setResultBlob(null);
                setError(null);
                setProgress(0);
                setCurrentPage(0);
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change PDF
            </button>
          </div>

          {/* Always-Visible Before vs After PDF Size Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-center">
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Before Size (Original)
                </p>
                <p className="mt-1 font-mono text-lg font-extrabold text-[#0F172A] tabular-nums">
                  {formatBytes(file.size)}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  After Size (Compressed)
                </p>
                {resultBlob ? (
                  <p className="mt-1 font-mono text-lg font-extrabold text-[#2563EB] tabular-nums">
                    {formatBytes(resultBlob.size)}
                  </p>
                ) : processing ? (
                  <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#2563EB] tabular-nums">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    {progress}% ({currentPage || 1}/{pageCount})
                  </p>
                ) : (
                  <p className="mt-1 text-sm font-semibold text-[#64748B]">
                    Click Compress PDF
                  </p>
                )}
              </div>

              <div
                className={`rounded-lg border px-4 py-3 ${
                  resultBlob
                    ? savingsPct > 0
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : 'border-amber-200 bg-amber-50/70'
                    : 'border-slate-200 bg-[#F8FAFC]'
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Size Reduction
                </p>
                {resultBlob ? (
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span
                      className={`font-mono text-lg font-extrabold tabular-nums ${
                        savingsPct > 0 ? 'text-[#16A34A]' : 'text-[#D97706]'
                      }`}
                    >
                      {savingsPct >= 0
                        ? `-${savingsPct.toFixed(1)}%`
                        : `+${Math.abs(savingsPct).toFixed(1)}%`}
                    </span>
                    {savedBytes > 0 && (
                      <span className="font-mono text-xs font-semibold text-[#16A34A] tabular-nums">
                        ({formatBytes(savedBytes)} saved)
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-sm font-semibold text-[#64748B]">Pending</p>
                )}
              </div>
            </div>

            {/* Live Progress Bar while compressing */}
            {processing && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#475569]">
                  <span>
                    {level === 'light'
                      ? 'Optimizing PDF object streams...'
                      : `Compressing page ${Math.max(1, currentPage)} of ${pageCount}...`}
                  </span>
                  <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                    {progress}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Visual Before vs After Comparison Bar */}
            {resultBlob && (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#475569]">
                  <span className="inline-flex items-center gap-1.5">
                    <span>{formatBytes(file.size)}</span>
                    <ArrowRight className="h-3 w-3 text-[#2563EB]" aria-hidden="true" />
                    <span className="text-[#2563EB]">{formatBytes(resultBlob.size)}</span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {afterBarWidth.toFixed(0)}% of original size
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      savingsPct > 0 ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                    }`}
                    style={{ width: `${afterBarWidth}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                id: 'light' as CompressLevel,
                title: 'Light (Lossless)',
                desc: 'Re-packs PDF object streams; keeps selectable text intact',
              },
              {
                id: 'balanced' as CompressLevel,
                title: 'Balanced (Recommended)',
                desc: 'Re-compresses pages cleanly for strong size reduction on scans',
              },
              {
                id: 'strong' as CompressLevel,
                title: 'Strong (Smallest)',
                desc: 'Maximum compression for email and portal upload limits',
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={processing}
                onClick={() => {
                  setLevel(opt.id);
                  setResultBlob(null);
                  setError(null);
                }}
                className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                  level === opt.id
                    ? 'border-[#2563EB] bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className={`text-xs font-bold ${level === opt.id ? 'text-[#2563EB]' : 'text-[#0F172A]'}`}>
                  {opt.title}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">{opt.desc}</p>
              </button>
            ))}
          </div>

          {level !== 'light' && pageCount > 50 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              This PDF has {pageCount} pages. Balanced/Strong mode re-encodes each page locally via Canvas and may take a moment—switch to Light (Lossless) for instant text-preserving optimization.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#64748B]">
              {level === 'light'
                ? 'Light mode re-packs PDF object streams losslessly via pdf-lib.'
                : 'Balanced & Strong modes re-encode pages locally via PDF.js + Canvas for maximum byte reduction.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCompress}
                disabled={processing}
                className="btn-primary px-5 py-2.5"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                )}
                {processing ? `Compressing (${progress}%)...` : resultBlob ? 'Re-Compress PDF' : 'Compress PDF'}
              </button>

              {resultBlob && (
                <button
                  type="button"
                  onClick={() => {
                    const outName = `${sanitizeBaseName(file.name)}-compressed.pdf`;
                    downloadBlob(resultBlob, outName);
                    showToast(`Downloaded ${outName}`);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#15803D] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Compressed PDF ({formatBytes(resultBlob.size)})
                </button>
              )}
            </div>
          </div>

          {resultBlob && savingsPct <= 0 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              This PDF is already tightly optimized. Try Strong compression for image-heavy scans.
            </p>
          )}

          {resultBlob && (
            <NextStepChain
              fromTool="PDF Compressor"
              getFile={() =>
                new File([resultBlob], `${sanitizeBaseName(file.name)}-compressed.pdf`, {
                  type: 'application/pdf',
                })
              }
              targets={[
                { label: 'Add Watermark', path: '/pdf-watermark-tool/' },
                { label: 'Protect with Password', path: '/pdf-password-protection/' },
                { label: 'Convert PDF to JPG', path: '/pdf-to-jpg/' },
                { label: 'Add Page Numbers', path: '/pdf-page-numbering/' },
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. PDF PAGE EXTRACTOR (click-to-select pages cleanly)
 * ============================================================================ */

export function PdfPageExtractorTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [extracting, setExtracting] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.');
      return;
    }
    try {
      const buf = await picked.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const count = doc.getPageCount();
      setFile(picked);
      setBytes(buf);
      setPageCount(count);
      setSelected(new Set([1]));
    } catch {
      setError('Could not read this PDF. It may be encrypted or damaged.');
    }
  };

  const togglePage = (p: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  const selectPreset = (kind: 'all' | 'none' | 'odd' | 'even') => {
    const next = new Set<number>();
    for (let i = 1; i <= pageCount; i++) {
      if (kind === 'all') next.add(i);
      else if (kind === 'odd' && i % 2 === 1) next.add(i);
      else if (kind === 'even' && i % 2 === 0) next.add(i);
    }
    setSelected(next);
  };

  const handleExtract = async () => {
    if (convertBusyRef.current || extracting) return;
    if (!file || !bytes || selected.size === 0) {
      setError('Select at least one page to extract.');
      return;
    }
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-page-extractor', (msg) => showToast(msg, 'info'));
    setExtracting(true);
    setError(null);
    try {
      const src = await PDFDocument.load(bytes);
      const out = await PDFDocument.create();
      const indices = Array.from(selected)
        .sort((a, b) => a - b)
        .map((p) => p - 1);
      const copied = await out.copyPages(src, indices);
      copied.forEach((p) => out.addPage(p));
      const outBytes = await out.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-extracted-${indices.length}p.pdf`;
      downloadBlob(blob, outName);
      showToast(`Extracted ${indices.length} pages to ${outName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      convertBusyRef.current = false;
      setExtracting(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF file to visually pick and extract pages"
          hint="Click individual page tiles, odd pages, or even pages to create a focused PDF"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span>
              <strong className="text-[#0F172A]">{file.name}</strong> ·{' '}
              <strong className="text-[#2563EB] tabular-nums">{selected.size}</strong> of {pageCount} selected
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => selectPreset('all')} className="btn-secondary py-1 px-2.5 text-xs">All</button>
              <button type="button" onClick={() => selectPreset('odd')} className="btn-secondary py-1 px-2.5 text-xs">Odd</button>
              <button type="button" onClick={() => selectPreset('even')} className="btn-secondary py-1 px-2.5 text-xs">Even</button>
              <button type="button" onClick={() => selectPreset('none')} className="btn-secondary py-1 px-2.5 text-xs">None</button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setBytes(null);
                }}
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 md:grid-cols-8">
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
              const isSelected = selected.has(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePage(p)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-center justify-center rounded-lg border py-3 font-mono text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    isSelected
                      ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                      : 'border-slate-200 bg-white text-[#475569] hover:border-slate-300'
                  }`}
                >
                  <span>Page {p}</span>
                  {isSelected && <Check className="mt-1 h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleExtract}
              disabled={selected.size === 0 || extracting}
              className="btn-primary px-5 py-2.5"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {extracting ? 'Extracting...' : `Extract ${selected.size} Selected ${selected.size === 1 ? 'Page' : 'Pages'}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. PDF PAGE ROTATOR (WITH LIVE ROTATING PAGE THUMBNAIL PREVIEWS)
 * ============================================================================ */

export function PdfPageRotatorTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [rotations, setRotations] = useState<number[]>([]);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [renderingThumbs, setRenderingThumbs] = useState(false);
  const [saving, setSaving] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-page-rotator/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded PDF from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!bytes) {
      setThumbs({});
      return;
    }
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

    const renderThumbnails = async () => {
      setRenderingThumbs(true);
      setThumbs({});
      try {
        loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice(0)) });
        const pdfDoc = await loadingTask.promise;
        const limit = Math.min(pdfDoc.numPages, 48);
        for (let p = 1; p <= limit; p++) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(p);
          if (cancelled) break;
          const baseVp = page.getViewport({ scale: 1 });
          const scale = Math.min(0.65, 220 / Math.max(baseVp.width, baseVp.height));
          const vp = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vp.width));
          canvas.height = Math.max(1, Math.round(vp.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          if (cancelled) break;
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          setThumbs((prev) => ({ ...prev, [p - 1]: dataUrl }));
        }
      } catch {
        // Non-fatal: page cards still work if thumbnail fails
      } finally {
        if (!cancelled) setRenderingThumbs(false);
        try {
          await loadingTask?.destroy();
        } catch {
          // no-op
        }
      }
    };

    void renderThumbnails();
    return () => {
      cancelled = true;
      try {
        void loadingTask?.destroy();
      } catch {
        // no-op
      }
    };
  }, [bytes]);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file.');
      return;
    }
    try {
      const buf = await picked.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setFile(picked);
      setBytes(buf);
      setRotations(Array.from({ length: doc.getPageCount() }, () => 0));
    } catch {
      setError('Could not open this PDF.');
    }
  };

  const rotateAll = (delta: number) => {
    setRotations((prev) => prev.map((r) => (r + delta + 360) % 360));
  };

  const rotateOne = (idx: number, delta: number) => {
    setRotations((prev) => prev.map((r, i) => (i === idx ? (r + delta + 360) % 360 : r)));
  };

  const handleSave = async () => {
    if (convertBusyRef.current || saving || !file || !bytes) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-page-rotator', (msg) => showToast(msg, 'info'));
    setSaving(true);
    try {
      const doc = await PDFDocument.load(bytes);
      const pages = doc.getPages();
      pages.forEach((page, i) => {
        const delta = rotations[i] || 0;
        if (delta !== 0) {
          const current = page.getRotation().angle;
          page.setRotation(degrees((current + delta) % 360));
        }
      });
      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-rotated.pdf`;
      downloadBlob(blob, outName);
      showToast(`Saved rotated PDF (${outName})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save rotated PDF.');
    } finally {
      convertBusyRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF file to preview and rotate individual or all pages"
          hint="Live rotating page previews · Rotate 90°, 180°, or 270° without re-encoding text"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
              <span>
                {file.name} ({rotations.length} {rotations.length === 1 ? 'page' : 'pages'})
              </span>
              {renderingThumbs && (
                <span className="inline-flex items-center gap-1 font-normal text-[#64748B]">
                  <Loader2 className="h-3 w-3 animate-spin text-[#2563EB]" aria-hidden="true" />
                  Loading previews...
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => rotateAll(-90)} className="btn-secondary py-1.5 px-3 text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Rotate All Left
              </button>
              <button type="button" onClick={() => rotateAll(90)} className="btn-secondary py-1.5 px-3 text-xs">
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Rotate All Right
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setBytes(null);
                  setRotations([]);
                  setThumbs({});
                }}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {rotations.map((angle, idx) => {
              const thumbUrl = thumbs[idx];
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col"
                >
                  <div className="relative flex h-44 items-center justify-center overflow-hidden bg-slate-100/80 p-4">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={`Page ${idx + 1} live preview`}
                        style={{ transform: `rotate(${angle}deg)` }}
                        className="max-h-32 max-w-[128px] rounded bg-white object-contain shadow-sm ring-1 ring-slate-900/10 transition-transform duration-200 ease-out"
                      />
                    ) : (
                      <div
                        style={{ transform: `rotate(${angle}deg)` }}
                        className="flex h-24 w-18 items-center justify-center rounded border border-slate-300 bg-white font-mono text-xs font-bold text-slate-400 shadow-xs transition-transform duration-200"
                      >
                        P{idx + 1}
                      </div>
                    )}
                    {angle !== 0 && (
                      <span className="absolute right-2 top-2 rounded bg-[#2563EB] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                        +{angle}°
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 px-3.5 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-[#0F172A]">Page {idx + 1}</p>
                      <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {angle === 0 ? 'Original' : `Rotated +${angle}°`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => rotateOne(idx, -90)}
                        aria-label={`Rotate page ${idx + 1} left`}
                        className="rounded border border-slate-200 p-1.5 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rotateOne(idx, 90)}
                        aria-label={`Rotate page ${idx + 1} right`}
                        className="rounded border border-slate-200 p-1.5 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary px-5 py-2.5">
              <Download className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving...' : 'Download Rotated PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. PDF PAGE REORDER
 * ============================================================================ */

export function PdfPageReorderTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [order, setOrder] = useState<number[]>([]); // 1-based original page numbers
  const [saving, setSaving] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file.');
      return;
    }
    try {
      const buf = await picked.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setFile(picked);
      setBytes(buf);
      setOrder(Array.from({ length: doc.getPageCount() }, (_, i) => i + 1));
    } catch {
      setError('Could not load this PDF.');
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= order.length) return;
    setOrder((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  const removeAt = (idx: number) => {
    if (order.length <= 1) {
      setError('A PDF must keep at least one page.');
      return;
    }
    setOrder((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (convertBusyRef.current || saving || !file || !bytes || order.length === 0) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-page-reorder', (msg) => showToast(msg, 'info'));
    setSaving(true);
    setError(null);
    try {
      const src = await PDFDocument.load(bytes);
      const out = await PDFDocument.create();
      const copied = await out.copyPages(
        src,
        order.map((p) => p - 1)
      );
      copied.forEach((p) => out.addPage(p));
      const outBytes = await out.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-reordered.pdf`;
      downloadBlob(blob, outName);
      showToast(`Saved reordered PDF (${order.length} pages)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save reordered PDF.');
    } finally {
      convertBusyRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF file to reorder, reverse, or remove pages"
          hint="Rearrange pages locally using pdf-lib without re-compressing quality"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <span className="text-xs font-semibold text-[#0F172A]">
              {file.name} · {order.length} pages in new order
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOrder((prev) => [...prev].reverse())}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                Reverse Order
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setBytes(null);
                  setOrder([]);
                }}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                Change PDF
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white max-h-96 overflow-y-auto">
            {order.map((origPage, idx) => (
              <li key={`${origPage}-${idx}`} className="flex items-center justify-between px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded bg-blue-50 font-mono text-xs font-bold text-[#2563EB] tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-medium text-[#0F172A]">
                    Original Page {origPage}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move page up"
                    className="rounded border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === order.length - 1}
                    aria-label="Move page down"
                    className="rounded border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    aria-label="Remove page"
                    className="rounded border border-slate-200 p-1.5 text-slate-500 hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex justify-end">
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary px-5 py-2.5">
              <Download className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving...' : 'Download Reordered PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 5. PDF METADATA VIEWER & EDITOR
 * ============================================================================ */

export function PdfMetadataViewerTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [firstPageDims, setFirstPageDims] = useState('');

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [keywords, setKeywords] = useState('');
  const [creator, setCreator] = useState('');
  const [producer, setProducer] = useState('');
  const [dates, setDates] = useState<{ created: string; modified: string }>({
    created: '—',
    modified: '—',
  });
  const [saving, setSaving] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF document.');
      return;
    }
    try {
      const buf = await picked.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setFile(picked);
      setBytes(buf);
      setPageCount(doc.getPageCount());
      const first = doc.getPage(0);
      if (first) {
        const sz = first.getSize();
        setFirstPageDims(`${Math.round(sz.width)} × ${Math.round(sz.height)} pt`);
      }
      setTitle(doc.getTitle() ?? '');
      setAuthor(doc.getAuthor() ?? '');
      setSubject(doc.getSubject() ?? '');
      setKeywords(doc.getKeywords() ?? '');
      setCreator(doc.getCreator() ?? '');
      setProducer(doc.getProducer() ?? '');
      setDates({
        created: doc.getCreationDate()?.toLocaleString() ?? 'Not set',
        modified: doc.getModificationDate()?.toLocaleString() ?? 'Not set',
      });
    } catch {
      setError('Could not inspect this PDF.');
    }
  };

  const handleSaveMetadata = async () => {
    if (convertBusyRef.current || saving || !file || !bytes) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-metadata', (msg) => showToast(msg, 'info'));
    setSaving(true);
    setError(null);
    try {
      const doc = await PDFDocument.load(bytes);
      doc.setTitle(title);
      doc.setAuthor(author);
      doc.setSubject(subject);
      doc.setKeywords(
        keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      );
      doc.setCreator(creator);
      doc.setProducer(producer);
      doc.setModificationDate(new Date());
      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-metadata.pdf`;
      downloadBlob(blob, outName);
      showToast(`Saved updated PDF (${outName})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update PDF metadata.');
    } finally {
      convertBusyRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF file to inspect or update its metadata"
          hint="View Author, Title, Creator, Dates, Page Count, and optionally edit or strip fields"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-4 text-xs">
            <div>
              <p className="text-[#64748B]">File Size</p>
              <p className="mt-1 font-mono font-bold text-[#0F172A] tabular-nums">
                {formatBytes(file.size)}
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">Pages</p>
              <p className="mt-1 font-mono font-bold text-[#0F172A] tabular-nums">{pageCount}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Page 1 Size</p>
              <p className="mt-1 font-mono font-bold text-[#0F172A] tabular-nums">{firstPageDims}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Created</p>
              <p className="mt-1 font-medium text-[#0F172A] truncate">{dates.created}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { id: 'pdf-m-title', label: 'Title', value: title, set: setTitle },
              { id: 'pdf-m-author', label: 'Author', value: author, set: setAuthor },
              { id: 'pdf-m-subject', label: 'Subject', value: subject, set: setSubject },
              { id: 'pdf-m-keywords', label: 'Keywords (comma-separated)', value: keywords, set: setKeywords },
              { id: 'pdf-m-creator', label: 'Creator Application', value: creator, set: setCreator },
              { id: 'pdf-m-producer', label: 'PDF Producer', value: producer, set: setProducer },
            ].map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className="block text-xs font-semibold text-[#0F172A]">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type="text"
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                  className="input-field mt-1.5 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setTitle('');
                  setAuthor('');
                  setSubject('');
                  setKeywords('');
                  setCreator('');
                  setProducer('');
                }}
                className="btn-secondary text-xs"
              >
                Clear All Fields
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setBytes(null);
                }}
                className="btn-secondary text-xs"
              >
                Change PDF
              </button>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveMetadata}
              className="btn-primary px-5 py-2.5 disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save &amp; Download PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
