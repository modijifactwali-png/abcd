import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  PenTool,
  ScanText,
  Trash2,
} from 'lucide-react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { FileDropzone } from '../../components/FileDropzone';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { buildPdfFromBlocks, htmlToDocBlocks, sanitizeWinAnsi, type DocBlock } from '../../lib/pdfDocBuilder';
import { copyTextToClipboard, downloadBlob, formatBytes, MAX_PDF_BYTES, sanitizeBaseName } from '../../lib/fileUtils';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';

/* =========================================================================
   7. PDF OCR (Real Tesseract.js OCR on Scanned PDFs)
   ========================================================================= */
const OCR_LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi (हिन्दी)' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
];

export function PdfOcrTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [lang, setLang] = useState('eng');
  const [maxPages, setMaxPages] = useState(5);
  const [processing, setProcessing] = useState(false);
  const convertBusyRef = useRef(false);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [extractedText, setExtractedText] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setFile(f);
    setExtractedText('');
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      const task = pdfjsLib.getDocument({ data: buf });
      const pdf = await task.promise;
      setPageCount(pdf.numPages);
      setMaxPages(Math.min(pdf.numPages, 5));
      await task.destroy();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to inspect PDF file.');
    }
  };

  const runOcr = async () => {
    if (convertBusyRef.current || processing || !file) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-ocr', (msg) => showToast(msg, 'info'));
    setProcessing(true);
    setError('');
    setExtractedText('');
    setProgressPct(0);

    try {
      const Tesseract = await import('tesseract.js');
      const buf = new Uint8Array(await file.arrayBuffer());
      const task = pdfjsLib.getDocument({ data: buf });
      const pdf = await task.promise;
      const limit = Math.min(pdf.numPages, Math.max(1, maxPages));

      setProgressText(`Loading ${OCR_LANGUAGES.find((l) => l.code === lang)?.label || lang} OCR engine…`);
      const worker = await Tesseract.createWorker(lang);

      const pageTexts: string[] = [];
      for (let i = 1; i <= limit; i++) {
        setProgressText(`Recognizing text on page ${i} of ${limit}…`);
        setProgressPct(Math.round(((i - 0.5) / limit) * 100));

        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const { data } = await worker.recognize(canvas);
        pageTexts.push(`--- Page ${i} ---\n${(data.text || '').trim()}`);
        setProgressPct(Math.round((i / limit) * 100));
      }

      await worker.terminate();
      await task.destroy();
      setExtractedText(pageTexts.join('\n\n'));
      setProgressText('OCR complete');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OCR processing failed.');
    } finally {
      convertBusyRef.current = false;
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      {!file ? (
        <FileDropzone
          accept=".pdf,application/pdf"
          maxSizeBytes={MAX_PDF_BYTES}
          onFiles={handleFile}
          title="Upload a scanned PDF for OCR text extraction"
          subtitle="Runs Tesseract OCR locally in your browser — supports multi-page scans"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{file.name}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {formatBytes(file.size)} • {pageCount} total {pageCount === 1 ? 'page' : 'pages'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setExtractedText('');
                setError('');
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              Change PDF
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">OCR Language</label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                disabled={processing}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {OCR_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Pages to Process (1 – {Math.min(pageCount || 1, 25)})
              </label>
              <input
                type="number"
                min={1}
                max={Math.min(pageCount || 1, 25)}
                value={maxPages}
                disabled={processing}
                onChange={(e) => setMaxPages(Math.max(1, Math.min(pageCount || 1, Number(e.target.value) || 1)))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={runOcr}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
            {processing ? 'Running OCR…' : 'Extract Text from Scanned PDF'}
          </button>

          {processing && (
            <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
              <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>{progressText}</span>
                <span className="font-semibold">{progressPct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          )}

          {extractedText && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  Extracted OCR Text
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await copyTextToClipboard(extractedText);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy Text'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlob(
                        new Blob([extractedText], { type: 'text/plain;charset=utf-8' }),
                        `${sanitizeBaseName(file.name)}-ocr.txt`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Download className="h-3.5 w-3.5" /> Download .TXT
                  </button>
                </div>
              </div>
              <textarea
                rows={12}
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-primary)]"
              />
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
   8. EPUB CONVERTER (EPUB → PDF, TXT, HTML)
   ========================================================================= */
interface ParsedEpub {
  title: string;
  author: string;
  chapters: { heading: string; html: string; text: string }[];
}

function resolveRelativePath(baseDir: string, href: string): string {
  const cleanHref = href.split('#')[0];
  const combined = baseDir ? `${baseDir}/${cleanHref}` : cleanHref;
  const parts = combined.split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return stack.join('/');
}

export function EpubConverterTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedEpub | null>(null);
  const [format, setFormat] = useState<'pdf' | 'txt' | 'html'>('pdf');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState('');

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setFile(f);
    setParsed(null);
    setLoading(true);

    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const parser = new DOMParser();

      let opfPath = '';
      const containerFile = zip.file('META-INF/container.xml');
      if (containerFile) {
        const containerXml = await containerFile.async('string');
        const cDoc = parser.parseFromString(containerXml, 'application/xml');
        opfPath = cDoc.querySelector('rootfile')?.getAttribute('full-path') || '';
      }
      if (!opfPath) {
        opfPath = Object.keys(zip.files).find((k) => k.endsWith('.opf')) || '';
      }

      let title = sanitizeBaseName(f.name);
      let author = '';
      const chapterPaths: string[] = [];

      if (opfPath && zip.file(opfPath)) {
        const opfXml = await zip.file(opfPath)!.async('string');
        const opfDoc = parser.parseFromString(opfXml, 'application/xml');
        const titleEl = opfDoc.querySelector('metadata title, dc\\:title, title');
        const creatorEl = opfDoc.querySelector('metadata creator, dc\\:creator, creator');
        if (titleEl?.textContent?.trim()) title = titleEl.textContent.trim();
        if (creatorEl?.textContent?.trim()) author = creatorEl.textContent.trim();

        const baseDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
        const manifest = new Map<string, string>();
        opfDoc.querySelectorAll('manifest item').forEach((item) => {
          const id = item.getAttribute('id');
          const href = item.getAttribute('href');
          if (id && href) manifest.set(id, resolveRelativePath(baseDir, decodeURIComponent(href)));
        });

        opfDoc.querySelectorAll('spine itemref').forEach((ref) => {
          const idref = ref.getAttribute('idref');
          const resolved = idref ? manifest.get(idref) : undefined;
          if (resolved) chapterPaths.push(resolved);
        });
      }

      if (chapterPaths.length === 0) {
        Object.keys(zip.files)
          .filter((k) => /\.(xhtml|html|htm)$/i.test(k) && !k.includes('__MACOSX'))
          .sort()
          .forEach((k) => chapterPaths.push(k));
      }

      const chapters: ParsedEpub['chapters'] = [];
      for (let i = 0; i < chapterPaths.length; i++) {
        const entry = zip.file(chapterPaths[i]);
        if (!entry) continue;
        const rawHtml = await entry.async('string');
        const doc = parser.parseFromString(rawHtml, 'text/html');
        doc.querySelectorAll('script, style, svg').forEach((el) => el.remove());
        const heading =
          doc.querySelector('h1, h2, h3, title')?.textContent?.replace(/\s+/g, ' ').trim() || `Chapter ${i + 1}`;
        const bodyText = (doc.body?.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
        if (bodyText.length > 5) {
          chapters.push({
            heading,
            html: doc.body?.innerHTML || '',
            text: bodyText,
          });
        }
      }

      if (chapters.length === 0) {
        throw new Error('Could not find readable HTML/XHTML chapters inside this EPUB archive.');
      }

      setParsed({ title, author, chapters });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to parse EPUB file.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (convertBusyRef.current || exporting || !parsed || !file) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('epub-converter', (msg) => showToast(msg, 'info'));
    setExporting(true);
    setError('');
    try {
      const base = sanitizeBaseName(parsed.title || file.name);
      if (format === 'txt') {
        const txt = [
          parsed.title,
          parsed.author ? `By ${parsed.author}` : '',
          '='.repeat(40),
          '',
          ...parsed.chapters.map((c) => `${c.heading}\n${'-'.repeat(Math.min(40, c.heading.length))}\n\n${c.text}\n`),
        ]
          .filter(Boolean)
          .join('\n');
        downloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `${base}.txt`);
      } else if (format === 'html') {
        const esc = (s: string) =>
          s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(parsed.title)}</title>
<style>body{max-width:740px;margin:40px auto;padding:0 20px;font-family:Georgia,serif;line-height:1.75;color:#1e293b}h1,h2,h3{font-family:system-ui,sans-serif;color:#0f172a}section{margin-top:2.5rem;padding-top:1.5rem;border-top:1px solid #e2e8f0}</style>
</head>
<body>
<h1>${esc(parsed.title)}</h1>
${parsed.author ? `<p><em>By ${esc(parsed.author)}</em></p>` : ''}
${parsed.chapters
  .map(
    (c) =>
      `<section><h2>${esc(c.heading)}</h2>${c.text
        .split(/\n{2,}/)
        .map((p) => `<p>${esc(p.trim())}</p>`)
        .join('')}</section>`
  )
  .join('\n')}
</body>
</html>`;
        downloadBlob(new Blob([htmlDoc], { type: 'text/html;charset=utf-8' }), `${base}.html`);
      } else {
        const blocks: DocBlock[] = [
          { type: 'heading', level: 1, text: parsed.title },
          ...(parsed.author ? [{ type: 'paragraph' as const, text: `By ${parsed.author}`, italic: true }] : []),
          { type: 'divider' },
        ];
        for (let ci = 0; ci < parsed.chapters.length; ci++) {
          const ch = parsed.chapters[ci];
          blocks.push(...htmlToDocBlocks(ch.html));
          if (ci < parsed.chapters.length - 1) {
            blocks.push({ type: 'page-break' });
          }
        }
        const { bytes } = await buildPdfFromBlocks(blocks, { title: parsed.title, showPageNumbers: true });
        const pdfSlice = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
        downloadBlob(new Blob([pdfSlice], { type: 'application/pdf' }), `${base}.pdf`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed.');
    } finally {
      convertBusyRef.current = false;
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {!file ? (
        <FileDropzone
          accept=".epub,application/epub+zip"
          maxSizeBytes={MAX_PDF_BYTES}
          onFiles={handleFile}
          title="Upload an EPUB eBook to convert"
          subtitle="Convert DRM-free .epub books to PDF, plain TXT, or clean standalone HTML locally"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{parsed?.title || file.name}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {parsed?.author ? `${parsed.author} • ` : ''}
                  {formatBytes(file.size)}
                  {parsed ? ` • ${parsed.chapters.length} chapters extracted` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setParsed(null);
                setError('');
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              Change EPUB
            </button>
          </div>

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
              Unpacking EPUB chapters…
            </div>
          )}

          {parsed && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">Convert to:</span>
                {(
                  [
                    ['pdf', 'PDF Document (.pdf)'],
                    ['txt', 'Plain Text (.txt)'],
                    ['html', 'Readable Webpage (.html)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFormat(id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      format === id
                        ? 'bg-blue-600 text-white'
                        : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="max-h-64 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  Extracted Book Preview ({parsed.chapters.length} sections)
                </p>
                <div className="space-y-3 text-xs text-[var(--text-secondary)]">
                  {parsed.chapters.slice(0, 6).map((ch, idx) => (
                    <div key={idx} className="border-b border-[var(--border)]/60 pb-2.5 last:border-b-0">
                      <p className="font-semibold text-[var(--text-primary)]">{ch.heading}</p>
                      <p className="mt-1 line-clamp-2">{ch.text.slice(0, 260)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={exporting}
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {exporting ? 'Building File…' : `Convert & Download .${format.toUpperCase()}`}
              </button>
            </>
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
   9. PDF SIGN, FILL & ANNOTATE (Non-Duplicate Replacement for PDF to Word)
   ========================================================================= */
interface PdfAnnotation {
  id: string;
  page: number;
  kind: 'text' | 'check' | 'signature';
  xRatio: number; // 0..1 from left
  yRatio: number; // 0..1 from top
  text?: string;
  fontSize?: number;
  colorHex?: string;
  signatureDataUrl?: string;
}

export function PdfFormFillerTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [toolMode, setToolMode] = useState<'text' | 'date' | 'check' | 'signature'>('text');
  const [textInput, setTextInput] = useState('Approved');
  const [fontSize, setFontSize] = useState(14);
  const [colorHex, setColorHex] = useState('#1d4ed8');
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [exporting, setExporting] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState('');

  const pageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingSigRef = useRef(false);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setFile(f);
    setAnnotations([]);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const task = pdfjsLib.getDocument({ data: bytes.slice() });
      const pdf = await task.promise;
      setPageCount(pdf.numPages);
      setCurrentPage(1);
      setPdfBytes(bytes);
      await task.destroy();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open PDF.');
    }
  };

  useEffect(() => {
    if (!pdfBytes || !pageCanvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const task = pdfjsLib.getDocument({ data: pdfBytes.slice() });
        const pdf = await task.promise;
        const page = await pdf.getPage(currentPage);
        const viewport = page.getViewport({ scale: 1.35 });
        const canvas = pageCanvasRef.current;
        if (!canvas || cancelled) {
          await task.destroy();
          return;
        }
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        await task.destroy();
      } catch {
        // ignore cancel
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfBytes, currentPage]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = Math.max(0.02, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const yRatio = Math.max(0.02, Math.min(0.95, (e.clientY - rect.top) / rect.height));

    if (toolMode === 'signature') {
      if (!signatureDataUrl) {
        setError('Draw your signature in the Signature Pad below first, then click the page to place it.');
        return;
      }
      setError('');
      setAnnotations((prev) => [
        ...prev,
        { id: `ann-${Date.now()}`, page: currentPage, kind: 'signature', xRatio, yRatio, signatureDataUrl },
      ]);
      return;
    }

    const label =
      toolMode === 'date'
        ? new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        : toolMode === 'check'
          ? 'X'
          : textInput.trim() || 'Text';

    setAnnotations((prev) => [
      ...prev,
      {
        id: `ann-${Date.now()}`,
        page: currentPage,
        kind: toolMode === 'check' ? 'check' : 'text',
        xRatio,
        yRatio,
        text: label,
        fontSize,
        colorHex,
      },
    ]);
  };

  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return rgb(isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b);
  };

  const exportAnnotatedPdf = async () => {
    if (convertBusyRef.current || exporting || !pdfBytes || !file) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-form-filler', (msg) => showToast(msg, 'info'));
    setExporting(true);
    setError('');
    try {
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const pages = pdfDoc.getPages();

      for (const ann of annotations) {
        const page = pages[ann.page - 1];
        if (!page) continue;
        const { width, height } = page.getSize();
        const x = ann.xRatio * width;
        const yFromBottom = height - ann.yRatio * height;

        if (ann.kind === 'signature' && ann.signatureDataUrl) {
          const res = await fetch(ann.signatureDataUrl);
          const pngBytes = new Uint8Array(await res.arrayBuffer());
          const img = await pdfDoc.embedPng(pngBytes);
          const drawW = 130;
          const drawH = (img.height / img.width) * drawW;
          page.drawImage(img, { x: Math.max(4, x - drawW / 2), y: Math.max(4, yFromBottom - drawH / 2), width: drawW, height: drawH });
        } else if (ann.text) {
          const size = ann.fontSize || 14;
          page.drawText(sanitizeWinAnsi(ann.text), {
            x,
            y: Math.max(4, yFromBottom - size / 2),
            size,
            font,
            color: hexToRgb(ann.colorHex || '#1d4ed8'),
          });
        }
      }

      const out = await pdfDoc.save();
      downloadBlob(
        new Blob([out.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `${sanitizeBaseName(file.name)}-filled-signed.pdf`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save annotated PDF.');
    } finally {
      convertBusyRef.current = false;
      setExporting(false);
    }
  };

  const clearSignature = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    setSignatureDataUrl('');
  };

  const pageAnnotations = annotations.filter((a) => a.page === currentPage);

  return (
    <div className="space-y-5">
      {!file ? (
        <FileDropzone
          accept=".pdf,application/pdf"
          maxSizeBytes={MAX_PDF_BYTES}
          onFiles={handleFile}
          title="Upload a PDF form or contract to fill & sign"
          subtitle="Click directly on the live PDF preview to place text, dates, checkmarks, or your drawn signature"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['text', 'Add Text'],
                  ['date', 'Stamp Date'],
                  ['check', 'Checkmark (X)'],
                  ['signature', 'Place Signature'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setToolMode(id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    toolMode === id
                      ? 'bg-blue-600 text-white'
                      : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={exportAnnotatedPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Download Signed PDF ({annotations.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPdfBytes(null);
                  setAnnotations([]);
                }}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* Controls Column */}
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              {toolMode === 'text' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Text to Place</label>
                  <input
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Type text, then click PDF…"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              )}

              {toolMode !== 'signature' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Font Size</label>
                    <input
                      type="number"
                      min={8}
                      max={36}
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value) || 14)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Ink Color</label>
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="h-9 w-full cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-1"
                    />
                  </div>
                </div>
              )}

              {toolMode === 'signature' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <PenTool className="h-3.5 w-3.5" /> Draw Signature
                    </label>
                    <button type="button" onClick={clearSignature} className="text-xs font-medium text-blue-600 hover:underline">
                      Clear
                    </button>
                  </div>
                  <canvas
                    ref={sigCanvasRef}
                    width={280}
                    height={110}
                    onPointerDown={(e) => {
                      const c = sigCanvasRef.current;
                      if (!c) return;
                      drawingSigRef.current = true;
                      const rect = c.getBoundingClientRect();
                      const ctx = c.getContext('2d')!;
                      ctx.strokeStyle = '#0f172a';
                      ctx.lineWidth = 2.5;
                      ctx.lineCap = 'round';
                      ctx.beginPath();
                      ctx.moveTo(((e.clientX - rect.left) / rect.width) * c.width, ((e.clientY - rect.top) / rect.height) * c.height);
                    }}
                    onPointerMove={(e) => {
                      if (!drawingSigRef.current || !sigCanvasRef.current) return;
                      const c = sigCanvasRef.current;
                      const rect = c.getBoundingClientRect();
                      const ctx = c.getContext('2d')!;
                      ctx.lineTo(((e.clientX - rect.left) / rect.width) * c.width, ((e.clientY - rect.top) / rect.height) * c.height);
                      ctx.stroke();
                    }}
                    onPointerUp={() => {
                      drawingSigRef.current = false;
                      if (sigCanvasRef.current) setSignatureDataUrl(sigCanvasRef.current.toDataURL('image/png'));
                    }}
                    className="w-full touch-none rounded-xl border border-[var(--border)] bg-white"
                  />
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Draw above, then click anywhere on the PDF page preview to stamp your signature.
                  </p>
                </div>
              )}

              <div className="border-t border-[var(--border)] pt-3">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Page {currentPage} of {pageCount}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="rounded border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1 text-xs disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={currentPage >= pageCount}
                      onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                      className="rounded border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1 text-xs disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
                {pageAnnotations.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">Placed on this page:</p>
                    {pageAnnotations.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate">{a.kind === 'signature' ? 'Signature' : a.text}</span>
                        <button
                          type="button"
                          onClick={() => setAnnotations((prev) => prev.filter((x) => x.id !== a.id))}
                          className="text-[var(--text-muted)] hover:text-red-500"
                          aria-label="Delete annotation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Live PDF Canvas */}
            <div className="lg:col-span-2">
              <p className="mb-2 text-xs text-[var(--text-muted)]">
                Click anywhere on the page preview to place your selected field ({toolMode}).
              </p>
              <div
                onClick={handleCanvasClick}
                className="relative inline-block w-full cursor-crosshair overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm"
              >
                <canvas ref={pageCanvasRef} className="block h-auto w-full" />
                {pageAnnotations.map((ann) => (
                  <div
                    key={ann.id}
                    style={{
                      left: `${ann.xRatio * 100}%`,
                      top: `${ann.yRatio * 100}%`,
                    }}
                    className="pointer-events-none absolute -translate-y-1/2"
                  >
                    {ann.kind === 'signature' && ann.signatureDataUrl ? (
                      <img src={ann.signatureDataUrl} alt="Signature" className="h-10 -translate-x-1/2 object-contain" />
                    ) : (
                      <span
                        style={{ color: ann.colorHex, fontSize: `${ann.fontSize || 14}px` }}
                        className="whitespace-nowrap font-bold"
                      >
                        {ann.text}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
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
