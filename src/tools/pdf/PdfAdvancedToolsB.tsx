import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  GitCompare,
  Loader2,
} from 'lucide-react';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import * as XLSX from 'xlsx';
import { FileDropzone } from '../../components/FileDropzone';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { copyTextToClipboard, downloadBlob, formatBytes, MAX_PDF_BYTES, sanitizeBaseName } from '../../lib/fileUtils';

/* =========================================================================
   10. MARKDOWN TO WORD (.DOCX) & HTML CONVERTER (Replaces Word to PDF)
   ========================================================================= */
const SAMPLE_MD = `# Quarterly Product Update

## Key Highlights
- Launched real-time preview across all document converters.
- Improved client-side processing speed by 42%.
- Added dedicated AI productivity workflows.

## Next Steps
1. Finalize Q4 documentation release.
2. Publish user onboarding checklist.

Thank you for collaborating with our product engineering team.`;

export function MarkdownToDocxTool() {
  const [markdown, setMarkdown] = useState(SAMPLE_MD);
  const [fileName, setFileName] = useState('document');
  const [exporting, setExporting] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(sanitizeBaseName(f.name));
    setMarkdown(await f.text());
  };

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');

  const exportDocx = async () => {
    setExporting(true);
    try {
      const children: Paragraph[] = [];
      for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;
        if (line.startsWith('### ')) {
          children.push(new Paragraph({ text: line.slice(4), heading: HeadingLevel.HEADING_3 }));
        } else if (line.startsWith('## ')) {
          children.push(new Paragraph({ text: line.slice(3), heading: HeadingLevel.HEADING_2 }));
        } else if (line.startsWith('# ')) {
          children.push(new Paragraph({ text: line.slice(2), heading: HeadingLevel.HEADING_1 }));
        } else if (/^[-*+]\s+/.test(line)) {
          children.push(
            new Paragraph({
              text: line.replace(/^[-*+]\s+/, '').replace(/\*\*([^*]+)\*\*/g, '$1'),
              bullet: { level: 0 },
            })
          );
        } else {
          const parts = line.split(/(\*\*[^*]+\*\*)/g);
          children.push(
            new Paragraph({
              children: parts.map((p) =>
                p.startsWith('**') && p.endsWith('**')
                  ? new TextRun({ text: p.slice(2, -2), bold: true })
                  : new TextRun({ text: p })
              ),
            })
          );
        }
      }
      const doc = new Document({ sections: [{ children }] });
      const blob = await Packer.toBlob(doc);
      downloadBlob(blob, `${fileName || 'document'}.docx`);
    } finally {
      setExporting(false);
    }
  };

  const exportHtml = () => {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const htmlBody = lines
      .map((raw) => {
        const l = raw.trim();
        if (!l) return '';
        if (l.startsWith('### ')) return `<h3>${esc(l.slice(4))}</h3>`;
        if (l.startsWith('## ')) return `<h2>${esc(l.slice(3))}</h2>`;
        if (l.startsWith('# ')) return `<h1>${esc(l.slice(2))}</h1>`;
        if (/^[-*+]\s+/.test(l)) return `<li>${esc(l.replace(/^[-*+]\s+/, ''))}</li>`;
        return `<p>${esc(l)}</p>`;
      })
      .join('\n');
    const full = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${esc(
      fileName
    )}</title><style>body{max-width:740px;margin:40px auto;padding:0 20px;font-family:system-ui,sans-serif;line-height:1.7;color:#0f172a}</style></head><body>${htmlBody}</body></html>`;
    downloadBlob(new Blob([full], { type: 'text/html;charset=utf-8' }), `${fileName || 'document'}.html`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-blue-500">
            <FileText className="h-3.5 w-3.5" />
            Upload .MD File
            <input type="file" accept=".md,.markdown,.txt" onChange={handleUpload} className="hidden" />
          </label>
          <input
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="Output filename"
            className="w-40 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportHtml}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Download className="h-3.5 w-3.5" /> Download .HTML
          </button>
          <button
            type="button"
            disabled={exporting || !markdown.trim()}
            onClick={exportDocx}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Download .DOCX
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Markdown Input</label>
          <textarea
            rows={14}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Formatted Document Preview</label>
          <div className="h-[312px] overflow-y-auto rounded-xl border border-[var(--border)] bg-white p-5 text-slate-900">
            {lines.map((raw, idx) => {
              const l = raw.trim();
              if (!l) return <div key={idx} className="h-2" />;
              if (l.startsWith('### ')) return <h3 key={idx} className="mt-3 text-sm font-bold">{l.slice(4)}</h3>;
              if (l.startsWith('## ')) return <h2 key={idx} className="mt-4 text-base font-bold text-slate-800">{l.slice(3)}</h2>;
              if (l.startsWith('# ')) return <h1 key={idx} className="text-xl font-extrabold">{l.slice(2)}</h1>;
              if (/^[-*+]\s+/.test(l)) {
                return (
                  <p key={idx} className="pl-4 text-xs leading-relaxed">
                    • {l.replace(/^[-*+]\s+/, '')}
                  </p>
                );
              }
              return <p key={idx} className="text-xs leading-relaxed text-slate-700">{l}</p>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   11. EXCEL TO CSV / JSON CONVERTER (Replaces Excel to PDF)
   ========================================================================= */
export function ExcelToCsvJsonTool() {
  const [file, setFile] = useState<File | null>(null);
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [outputFormat, setOutputFormat] = useState<'csv' | 'tsv' | 'json'>('json');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setFile(f);
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
      if (!wb.SheetNames.length) throw new Error('Workbook contains no sheets.');
      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      setSelectedSheet(wb.SheetNames[0]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to parse spreadsheet.');
    }
  };

  const sheet = workbook && selectedSheet ? workbook.Sheets[selectedSheet] : null;
  const previewRows = sheet ? (XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][]).slice(0, 12) : [];

  const outputText = (() => {
    if (!sheet) return '';
    if (outputFormat === 'json') {
      return JSON.stringify(XLSX.utils.sheet_to_json(sheet, { defval: '' }), null, 2);
    }
    if (outputFormat === 'tsv') {
      return XLSX.utils.sheet_to_csv(sheet, { FS: '\t' });
    }
    return XLSX.utils.sheet_to_csv(sheet);
  })();

  return (
    <div className="space-y-5">
      {!file ? (
        <FileDropzone
          accept=".xlsx,.xls,.ods,.csv"
          maxSizeBytes={MAX_PDF_BYTES}
          onFiles={handleFile}
          title="Upload an Excel (.xlsx / .xls / .ods) workbook"
          subtitle="Select any sheet and convert instantly to clean JSON, CSV, or TSV locally"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{file.name}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {formatBytes(file.size)} • {sheetNames.length} {sheetNames.length === 1 ? 'sheet' : 'sheets'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setWorkbook(null);
                setSheetNames([]);
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
            >
              Change File
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Sheet:</label>
              <select
                value={selectedSheet}
                onChange={(e) => setSelectedSheet(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              >
                {sheetNames.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              {(['json', 'csv', 'tsv'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setOutputFormat(fmt)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase ${
                    outputFormat === fmt
                      ? 'bg-blue-600 text-white'
                      : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(outputText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const mime =
                    outputFormat === 'json'
                      ? 'application/json;charset=utf-8'
                      : outputFormat === 'tsv'
                        ? 'text/tab-separated-values;charset=utf-8'
                        : 'text/csv;charset=utf-8';
                  downloadBlob(
                    new Blob([outputText], { type: mime }),
                    `${sanitizeBaseName(file.name)}-${sanitizeBaseName(selectedSheet)}.${outputFormat}`
                  );
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" /> Download .{outputFormat.toUpperCase()}
              </button>
            </div>
          </div>

          {previewRows.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-[var(--border)]">
                  {previewRows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx === 0 ? 'bg-[var(--surface-muted)] font-semibold' : ''}>
                      {row.slice(0, 10).map((cell, cIdx) => (
                        <td key={cIdx} className="whitespace-nowrap px-3 py-2 text-[var(--text-primary)]">
                          {String(cell ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <textarea
            readOnly
            rows={10}
            value={outputText.slice(0, 50_000)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)]"
          />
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
   12. PDF COMPARE / DIFF TOOL (Replaces PDF to Excel)
   ========================================================================= */
interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

function diffLines(aLines: string[], bLines: string[]): DiffLine[] {
  const result: DiffLine[] = [];
  const aSet = new Set(aLines);
  const bSet = new Set(bLines);
  const max = Math.max(aLines.length, bLines.length);
  for (let i = 0; i < max; i++) {
    const a = aLines[i];
    const b = bLines[i];
    if (a === b && a !== undefined) {
      result.push({ type: 'same', text: a });
    } else {
      if (a !== undefined) {
        result.push({ type: bSet.has(a) ? 'same' : 'removed', text: a });
      }
      if (b !== undefined) {
        result.push({ type: aSet.has(b) ? 'same' : 'added', text: b });
      }
    }
  }
  return result;
}

export function PdfCompareTool() {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [bytesA, setBytesA] = useState<Uint8Array | null>(null);
  const [bytesB, setBytesB] = useState<Uint8Array | null>(null);
  const [pagesA, setPagesA] = useState<string[]>([]);
  const [pagesB, setPagesB] = useState<string[]>([]);
  const [activePage, setActivePage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canvasARef = useRef<HTMLCanvasElement | null>(null);
  const canvasBRef = useRef<HTMLCanvasElement | null>(null);

  const loadPdf = async (f: File, slot: 'A' | 'B') => {
    setError('');
    setLoading(true);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const task = pdfjsLib.getDocument({ data: bytes.slice() });
      const pdf = await task.promise;
      const texts: string[] = [];
      for (let i = 1; i <= Math.min(pdf.numPages, 40); i++) {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        const text = tc.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        texts.push(text);
      }
      await task.destroy();
      if (slot === 'A') {
        setFileA(f);
        setBytesA(bytes);
        setPagesA(texts);
      } else {
        setFileB(f);
        setBytesB(bytes);
        setPagesB(texts);
      }
      setActivePage(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to inspect PDF.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const renderOne = async (bytes: Uint8Array | null, canvas: HTMLCanvasElement | null, pageNum: number) => {
      if (!bytes || !canvas) return;
      try {
        const task = pdfjsLib.getDocument({ data: bytes.slice() });
        const pdf = await task.promise;
        if (pageNum > pdf.numPages) {
          const ctx = canvas.getContext('2d')!;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          await task.destroy();
          return;
        }
        const page = await pdf.getPage(pageNum);
        const vp = page.getViewport({ scale: 1.0 });
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        await task.destroy();
      } catch {
        // ignore
      }
    };
    renderOne(bytesA, canvasARef.current, activePage);
    renderOne(bytesB, canvasBRef.current, activePage);
  }, [bytesA, bytesB, activePage]);

  const maxPages = Math.max(pagesA.length, pagesB.length);
  const currentDiff =
    bytesA && bytesB
      ? diffLines(
          (pagesA[activePage - 1] || '').split(/(?<=[.!?])\s+/).filter(Boolean),
          (pagesB[activePage - 1] || '').split(/(?<=[.!?])\s+/).filter(Boolean)
        )
      : [];

  const addedCount = currentDiff.filter((d) => d.type === 'added').length;
  const removedCount = currentDiff.filter((d) => d.type === 'removed').length;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
            Original PDF (Version A)
          </p>
          {fileA ? (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-[var(--text-primary)]">
                {fileA.name} ({pagesA.length} pp)
              </span>
              <button
                type="button"
                onClick={() => {
                  setFileA(null);
                  setBytesA(null);
                  setPagesA([]);
                }}
                className="text-blue-600 hover:underline"
              >
                Replace
              </button>
            </div>
          ) : (
            <FileDropzone
              accept=".pdf,application/pdf"
              maxSizeBytes={MAX_PDF_BYTES}
              onFiles={(fs) => fs[0] && loadPdf(fs[0], 'A')}
              title="Upload Original PDF"
              subtitle="Version A"
            />
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
            Revised PDF (Version B)
          </p>
          {fileB ? (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-[var(--text-primary)]">
                {fileB.name} ({pagesB.length} pp)
              </span>
              <button
                type="button"
                onClick={() => {
                  setFileB(null);
                  setBytesB(null);
                  setPagesB([]);
                }}
                className="text-blue-600 hover:underline"
              >
                Replace
              </button>
            </div>
          ) : (
            <FileDropzone
              accept=".pdf,application/pdf"
              maxSizeBytes={MAX_PDF_BYTES}
              onFiles={(fs) => fs[0] && loadPdf(fs[0], 'B')}
              title="Upload Revised PDF"
              subtitle="Version B"
            />
          )}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-blue-500" /> Loading PDF pages…
        </div>
      )}

      {bytesA && bytesB && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <div className="flex items-center gap-3 text-xs">
              <GitCompare className="h-4 w-4 text-blue-600" />
              <span className="font-semibold text-[var(--text-primary)]">
                Page {activePage} of {maxPages}
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                +{addedCount} added
              </span>
              <span className="rounded bg-red-500/15 px-2 py-0.5 font-semibold text-red-700 dark:text-red-300">
                -{removedCount} removed
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activePage <= 1}
                onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs disabled:opacity-40"
              >
                Prev Page
              </button>
              <button
                type="button"
                disabled={activePage >= maxPages}
                onClick={() => setActivePage((p) => Math.min(maxPages, p + 1))}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs disabled:opacity-40"
              >
                Next Page
              </button>
              <button
                type="button"
                onClick={() => {
                  const report = currentDiff
                    .map((d) => `${d.type === 'added' ? '+ ' : d.type === 'removed' ? '- ' : '  '}${d.text}`)
                    .join('\n');
                  downloadBlob(new Blob([report], { type: 'text/plain;charset=utf-8' }), `pdf-diff-page-${activePage}.txt`);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Export Diff
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] bg-white p-2">
              <p className="mb-1 text-center text-[11px] font-semibold text-slate-600">Original (Page {activePage})</p>
              <canvas ref={canvasARef} className="mx-auto block h-auto max-h-[380px] w-auto max-w-full" />
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-white p-2">
              <p className="mb-1 text-center text-[11px] font-semibold text-slate-600">Revised (Page {activePage})</p>
              <canvas ref={canvasBRef} className="mx-auto block h-auto max-h-[380px] w-auto max-w-full" />
            </div>
          </div>

          <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 text-xs">
            <p className="mb-2 font-bold uppercase tracking-wide text-[var(--text-muted)]">Text Comparison (Page {activePage})</p>
            {currentDiff.length === 0 ? (
              <p className="text-[var(--text-muted)]">No selectable text on this page.</p>
            ) : (
              currentDiff.map((d, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg px-2.5 py-1.5 leading-relaxed ${
                    d.type === 'added'
                      ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                      : d.type === 'removed'
                        ? 'bg-red-500/15 text-red-900 line-through dark:text-red-200'
                        : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="mr-2 font-mono font-bold">
                    {d.type === 'added' ? '+' : d.type === 'removed' ? '-' : ' '}
                  </span>
                  {d.text}
                </div>
              ))
            )}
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
