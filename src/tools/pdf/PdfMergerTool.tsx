import { useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Download,
  FileText,
  AlertCircle,
  Loader2,
  RotateCcw,
  Layers,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { NextStepChain } from '../../components/NextStepChain';
import { MAX_PDF_BYTES, downloadBlob, formatBytes } from '../../lib/fileUtils';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';

interface QueuedPdf {
  id: string;
  file: File;
  bytes: ArrayBuffer;
  pageCount: number;
}

let pdfIdSeq = 0;

export function PdfMergerTool() {
  const { showToast } = useToast();
  const [items, setItems] = useState<QueuedPdf[]>([]);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const [mergedPages, setMergedPages] = useState<number>(0);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [merging, setMerging] = useState(false);
  const mergeBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
    setError(null);
    setMergedBlob(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    if (items.length + incoming.length > 100) {
      setError('You can queue up to 100 PDF files (maximum 999 total pages) per merge.');
      return;
    }

    setLoadingFiles(true);
    const added: QueuedPdf[] = [];
    const failures: string[] = [];

    for (const file of incoming) {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        failures.push(`"${file.name}" is not a PDF file.`);
        continue;
      }
      if (file.size > MAX_PDF_BYTES) {
        failures.push(`"${file.name}" exceeds the 50 MB size limit.`);
        continue;
      }

      try {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        added.push({
          id: `pdf-${++pdfIdSeq}`,
          file,
          bytes,
          pageCount: doc.getPageCount(),
        });
      } catch {
        failures.push(
          `"${file.name}" could not be opened (it may be password-protected or corrupted).`
        );
      }
    }

    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
    }
    if (failures.length > 0) {
      setError(failures.join(' '));
    }
    setLoadingFiles(false);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= items.length) return;
    setMergedBlob(null);
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const removeItem = (id: string) => {
    setMergedBlob(null);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (mergeBusyRef.current || merging) return;
    if (items.length < 2) {
      setError('Please add at least two PDF files to merge.');
      return;
    }
    if (totalPagesQueued > 999) {
      setError(`Combined page count (${totalPagesQueued}) exceeds the 999-page browser limit. Remove a file to stay within 999 pages.`);
      return;
    }
    mergeBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-merger', (msg) => showToast(msg, 'info'));
    setError(null);
    setMerging(true);

    try {
      const mergedDoc = await PDFDocument.create();
      let total = 0;

      for (const item of items) {
        const srcDoc = await PDFDocument.load(item.bytes);
        const indices = srcDoc.getPageIndices();
        const copiedPages = await mergedDoc.copyPages(srcDoc, indices);
        copiedPages.forEach((page) => mergedDoc.addPage(page));
        total += indices.length;
      }

      const mergedBytes = await mergedDoc.save();
      const blob = new Blob([mergedBytes.buffer as ArrayBuffer], {
        type: 'application/pdf',
      });
      setMergedBlob(blob);
      setMergedPages(total);
      showToast(`Merged ${items.length} PDFs (${total} total pages)`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Merging failed. Ensure none of the PDFs are encrypted or damaged.'
      );
    } finally {
      mergeBusyRef.current = false;
      setMerging(false);
    }
  };

  const handleDownload = () => {
    if (!mergedBlob) return;
    downloadBlob(mergedBlob, 'toolixoo-merged.pdf');
    showToast('Downloaded toolixoo-merged.pdf');
  };

  const handleReset = () => {
    setItems([]);
    setMergedBlob(null);
    setMergedPages(0);
    setError(null);
  };

  const totalPagesQueued = items.reduce((acc, item) => acc + item.pageCount, 0);
  const totalBytesQueued = items.reduce((acc, item) => acc + item.file.size, 0);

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
        accept="application/pdf,.pdf"
        multiple
        compact={items.length > 0}
        disabled={loadingFiles || merging}
        label={
          items.length === 0
            ? 'Drop two or more PDF files here to merge'
            : 'Add more PDF files to the merge queue'
        }
        hint="Up to 999 combined pages across multiple PDFs (max 50 MB per file) · Processed locally via pdf-lib"
        onFiles={handleFiles}
      />

      {loadingFiles && (
        <div className="flex items-center gap-2 text-sm text-[#475569]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
          <span>Reading PDF files...</span>
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-4">
          {(totalPagesQueued > 150 || totalBytesQueued > 60 * 1024 * 1024) && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              Large merge queue ({totalPagesQueued} pages · {formatBytes(totalBytesQueued)}). Merging runs locally in your browser memory and may take a few seconds.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="tabular-nums">
              <strong className="text-[#0F172A]">{items.length}</strong>{' '}
              {items.length === 1 ? 'file' : 'files'} queued ·{' '}
              <strong className={totalPagesQueued > 999 ? 'text-[#DC2626]' : 'text-[#0F172A]'}>
                {totalPagesQueued}
              </strong>{' '}
              / 999 pages · {formatBytes(totalBytesQueued)}
            </span>
            <button type="button" onClick={handleReset} className="btn-secondary py-1.5 px-3 text-xs">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All
            </button>
          </div>

          <ul className="max-h-[420px] overflow-y-auto divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {items.map((item, idx) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB] font-mono text-xs font-bold tabular-nums">
                    {idx + 1}
                  </span>
                  <FileText className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-[#64748B] tabular-nums">
                      {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move ${item.file.name} up`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === items.length - 1}
                    aria-label={`Move ${item.file.name} down`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[#64748B]">
              {items.length < 2
                ? 'Add at least one more PDF to enable merging.'
                : 'Files will be combined in the numbered order shown above.'}
            </p>
            <button
              type="button"
              onClick={handleMerge}
              disabled={items.length < 2 || merging}
              className="btn-primary px-5 py-2.5"
            >
              {merging ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Layers className="h-4 w-4" aria-hidden="true" />
              )}
              {merging ? 'Merging PDFs...' : `Merge ${items.length} PDFs`}
            </button>
          </div>
        </div>
      )}

      {mergedBlob && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-4">
            <div>
              <p className="text-sm font-bold text-[#0F172A]">
                Merged PDF Ready
              </p>
              <p className="mt-0.5 text-xs text-[#475569] tabular-nums">
                toolixoo-merged.pdf · {mergedPages} pages · {formatBytes(mergedBlob.size)}
              </p>
            </div>
            <button type="button" onClick={handleDownload} className="btn-primary">
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Merged PDF
            </button>
          </div>
          <NextStepChain
            fromTool="PDF Merger"
            getFile={() => new File([mergedBlob], 'toolixoo-merged.pdf', { type: 'application/pdf' })}
            targets={[
              { label: 'Compress PDF', path: '/pdf-compressor/' },
              { label: 'Add Watermark', path: '/pdf-watermark-tool/' },
              { label: 'Add Page Numbers', path: '/pdf-page-numbering/' },
              { label: 'Rotate Pages', path: '/pdf-page-rotator/' },
              { label: 'Protect with Password', path: '/pdf-password-protection/' },
            ]}
          />
        </div>
      )}
    </div>
  );
}
