import { useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import {
  Scissors,
  Download,
  Archive,
  RotateCcw,
  AlertCircle,
  Loader2,
  FileText,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { MAX_PDF_BYTES, downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';

type SplitMode = 'extract-combined' | 'split-ranges' | 'split-all';

interface SplitOutput {
  filename: string;
  pagesLabel: string;
  pageCount: number;
  blob: Blob;
}

interface ParsedRange {
  label: string;
  indices: number[]; // 0-based
}

function parsePageRanges(input: string, maxPages: number): { ranges?: ParsedRange[]; error?: string } {
  const cleaned = input.trim();
  if (!cleaned) {
    return { error: 'Enter at least one page number or range (for example: 1-3, 5, 7-9).' };
  }

  const tokens = cleaned.split(',').map((t) => t.trim()).filter(Boolean);
  if (tokens.length === 0) {
    return { error: 'Enter valid comma-separated page numbers or ranges.' };
  }

  const ranges: ParsedRange[] = [];

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const p = Number(token);
      if (p < 1 || p > maxPages) {
        return { error: `Page ${p} is out of range (this PDF has ${maxPages} pages).` };
      }
      ranges.push({ label: `page-${p}`, indices: [p - 1] });
    } else if (/^\d+\s*-\s*\d+$/.test(token)) {
      const [startStr, endStr] = token.split('-').map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
        return { error: `Range "${token}" is outside valid bounds (1–${maxPages}).` };
      }
      if (start > end) {
        return { error: `Range "${token}" is reversed. Start page must be ≤ end page.` };
      }
      const indices: number[] = [];
      for (let p = start; p <= end; p++) {
        indices.push(p - 1);
      }
      ranges.push({ label: `pages-${start}-${end}`, indices });
    } else {
      return {
        error: `Invalid syntax "${token}". Use single numbers or dash ranges separated by commas (e.g., 1-3, 5).`,
      };
    }
  }

  return { ranges };
}

export function PdfSplitterTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<SplitMode>('extract-combined');
  const [rangeText, setRangeText] = useState<string>('1-2');
  const [outputs, setOutputs] = useState<SplitOutput[]>([]);
  const [processing, setProcessing] = useState(false);
  const splitBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setOutputs([]);

    const isPdf =
      picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please select a valid PDF file.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError(`PDF exceeds 50 MB size limit (${formatBytes(picked.size)}).`);
      return;
    }

    try {
      const buf = await picked.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const count = doc.getPageCount();
      setFile(picked);
      setBytes(buf);
      setPageCount(count);
      setRangeText(count > 1 ? `1-${Math.min(2, count)}` : '1');
    } catch {
      setError('Could not read this PDF. It may be encrypted or corrupted.');
    }
  };

  const handleSplit = async () => {
    if (splitBusyRef.current || processing || !file || !bytes) return;

    let parsedRanges: ParsedRange[] | undefined;
    if (mode === 'split-all') {
      if (pageCount > 999) {
        setError(
          'Splitting every page individually is limited to 999 pages per batch. Use custom ranges for larger documents.'
        );
        return;
      }
    } else {
      const parsed = parsePageRanges(rangeText, pageCount);
      if (parsed.error || !parsed.ranges) {
        setError(parsed.error ?? 'Invalid page range.');
        return;
      }
      parsedRanges = parsed.ranges;
    }

    splitBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-splitter', (msg) => showToast(msg, 'info'));

    setError(null);
    setOutputs([]);
    setProcessing(true);

    try {
      const srcDoc = await PDFDocument.load(bytes);
      const baseName = sanitizeBaseName(file.name);
      const created: SplitOutput[] = [];

      if (mode === 'split-all') {
        for (let i = 0; i < pageCount; i++) {
          const outDoc = await PDFDocument.create();
          const [copied] = await outDoc.copyPages(srcDoc, [i]);
          outDoc.addPage(copied);
          const outBytes = await outDoc.save();
          created.push({
            filename: `${baseName}-page-${i + 1}.pdf`,
            pagesLabel: `Page ${i + 1}`,
            pageCount: 1,
            blob: new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
          });
        }
      } else if (parsedRanges) {
        if (mode === 'extract-combined') {
          const allIndices = parsedRanges.flatMap((r) => r.indices);
          const outDoc = await PDFDocument.create();
          const copied = await outDoc.copyPages(srcDoc, allIndices);
          copied.forEach((p) => outDoc.addPage(p));
          const outBytes = await outDoc.save();
          created.push({
            filename: `${baseName}-extracted.pdf`,
            pagesLabel: `Pages: ${rangeText.trim()}`,
            pageCount: allIndices.length,
            blob: new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
          });
        } else {
          for (let idx = 0; idx < parsedRanges.length; idx++) {
            const range = parsedRanges[idx];
            const outDoc = await PDFDocument.create();
            const copied = await outDoc.copyPages(srcDoc, range.indices);
            copied.forEach((p) => outDoc.addPage(p));
            const outBytes = await outDoc.save();
            created.push({
              filename: `${baseName}-${range.label}.pdf`,
              pagesLabel: range.label.replace(/-/g, ' '),
              pageCount: range.indices.length,
              blob: new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
            });
          }
        }
      }

      setOutputs(created);
      showToast(`Created ${created.length} PDF ${created.length === 1 ? 'file' : 'files'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF splitting failed.');
    } finally {
      splitBusyRef.current = false;
      setProcessing(false);
    }
  };

  const handleDownloadZip = async () => {
    if (outputs.length === 0 || !file) return;
    const zip = new JSZip();
    outputs.forEach((out) => {
      zip.file(out.filename, out.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const zipName = `${sanitizeBaseName(file.name)}-split.zip`;
    downloadBlob(zipBlob, zipName);
    showToast(`Downloaded ${zipName}`);
  };

  const handleReset = () => {
    setFile(null);
    setBytes(null);
    setPageCount(0);
    setOutputs([]);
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
          label="Drop a PDF file here to split or extract pages"
          hint="Maximum 50 MB · Instant page count detection · Processed locally"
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
                    <strong className="text-[#0F172A]">{pageCount}</strong>{' '}
                    {pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <button type="button" onClick={handleReset} className="btn-secondary py-1.5 px-3 text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Change PDF
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#0F172A]">Split Mode</p>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                {[
                  {
                    id: 'extract-combined' as SplitMode,
                    title: 'Extract Selected Pages',
                    desc: 'Combine chosen ranges into one new PDF',
                  },
                  {
                    id: 'split-ranges' as SplitMode,
                    title: 'Split Ranges Separately',
                    desc: 'Create a separate PDF per comma-separated range',
                  },
                  {
                    id: 'split-all' as SplitMode,
                    title: 'Every Page Individually',
                    desc: `Generate ${pageCount} single-page PDF files`,
                  },
                ].map((opt) => {
                  const active = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setMode(opt.id);
                        setOutputs([]);
                        setError(null);
                      }}
                      className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#2563EB] bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className={`text-xs font-bold ${active ? 'text-[#2563EB]' : 'text-[#0F172A]'}`}>
                        {opt.title}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {mode !== 'split-all' && (
              <div>
                <label htmlFor="pdf-page-ranges" className="block text-xs font-semibold text-[#0F172A]">
                  Page Ranges (1 to {pageCount})
                </label>
                <input
                  id="pdf-page-ranges"
                  type="text"
                  value={rangeText}
                  onChange={(e) => setRangeText(e.target.value)}
                  placeholder="e.g. 1-3, 5, 8-10"
                  className="input-field mt-1.5 font-mono"
                />
                <p className="mt-1.5 text-xs text-[#64748B]">
                  Use commas between ranges or single pages. Example: <code className="text-[#0F172A]">1-2, 4</code>
                </p>
              </div>
            )}

            {mode === 'split-all' && pageCount > 100 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                Splitting {pageCount} individual PDF files in your browser may take a few seconds. Use Download All as ZIP once ready.
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSplit}
                disabled={processing}
                className="btn-primary px-5 py-2.5"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                )}
                {processing ? 'Splitting PDF...' : 'Split PDF'}
              </button>
            </div>
          </div>

          {outputs.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-[#0F172A]">
                  Generated PDF Files ({outputs.length})
                </h2>
                {outputs.length > 1 && (
                  <button type="button" onClick={handleDownloadZip} className="btn-primary text-xs">
                    <Archive className="h-4 w-4" aria-hidden="true" />
                    Download All as ZIP
                  </button>
                )}
              </div>

              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {outputs.map((out) => (
                  <li
                    key={out.filename}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {out.filename}
                      </p>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {out.pagesLabel} · {out.pageCount} {out.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                        {formatBytes(out.blob.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        downloadBlob(out.blob, out.filename);
                        showToast(`Downloaded ${out.filename}`);
                      }}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
