import { useEffect, useMemo, useState } from 'react';
import * as mammoth from 'mammoth/mammoth.browser';
import {
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  TextRun,
} from 'docx';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
  Table as TableIcon,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { NextStepChain } from '../../components/NextStepChain';
import {
  MAX_PDF_BYTES,
  downloadBlob,
  formatBytes,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { useToast } from '../../lib/toast';
import {
  buildPdfFromBlocks,
  extractBlocksFromLegacyDoc,
  extractTextFromRtf,
  htmlToDocBlocks,
  markdownToDocBlocks,
  type DocBlock,
  type DocMarginPreset,
  type DocOrientation,
  type DocPageSize,
} from '../../lib/pdfDocBuilder';

function toPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

// ============================================================================
// 1. WORD TO PDF (DOCX, DOC, RTF, TXT -> PDF)
// ============================================================================
export function WordToPdfTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [blocks, setBlocks] = useState<DocBlock[]>([]);
  const [parsing, setParsing] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pageSize, setPageSize] = useState<DocPageSize>('a4');
  const [orientation, setOrientation] = useState<DocOrientation>('portrait');
  const [margins, setMargins] = useState<DocMarginPreset>('normal');
  const [fontSize, setFontSize] = useState<number>(11);
  const [showPageNumbers, setShowPageNumbers] = useState(true);

  const [result, setResult] = useState<{
    blob: Blob;
    filename: string;
    pageCount: number;
    usedUnicodeMode: boolean;
  } | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setResult(null);
    setBlocks([]);

    if (picked.size > MAX_PDF_BYTES) {
      setError(`File exceeds the ${formatBytes(MAX_PDF_BYTES)} browser limit.`);
      return;
    }

    const lower = picked.name.toLowerCase();
    const isDocx = lower.endsWith('.docx');
    const isDoc = lower.endsWith('.doc');
    const isRtf = lower.endsWith('.rtf');
    const isTxt = lower.endsWith('.txt') || lower.endsWith('.md');

    if (!isDocx && !isDoc && !isRtf && !isTxt) {
      setError('Please select a Word document (.docx, .doc, .rtf) or plain text (.txt) file.');
      return;
    }

    setFile(picked);
    setParsing(true);

    try {
      let parsed: DocBlock[] = [];
      if (isDocx) {
        const arrayBuffer = await picked.arrayBuffer();
        const res = await mammoth.convertToHtml(
          { arrayBuffer },
          { convertImage: mammoth.images.dataUri }
        );
        parsed = htmlToDocBlocks(res.value);
        if (parsed.length === 0) {
          const raw = await mammoth.extractRawText({ arrayBuffer });
          parsed = markdownToDocBlocks(raw.value);
        }
      } else if (isDoc) {
        parsed = await extractBlocksFromLegacyDoc(picked);
      } else if (isRtf) {
        const txt = await picked.text();
        parsed = markdownToDocBlocks(extractTextFromRtf(txt));
      } else {
        const txt = await picked.text();
        parsed = markdownToDocBlocks(txt);
      }

      if (parsed.length === 0) {
        setError('No readable content was found in this document.');
      } else {
        setBlocks(parsed);
        showToast(`Loaded ${parsed.length} document blocks`);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read this Word document. Ensure it is a valid, uncorrupted .docx or .doc file.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleConvert = async () => {
    if (!file || blocks.length === 0) return;
    setConverting(true);
    setError(null);

    try {
      const { bytes, pageCount, usedUnicodeMode } = await buildPdfFromBlocks(blocks, {
        title: sanitizeBaseName(file.name),
        pageSize,
        orientation,
        margins,
        fontSize,
        showPageNumbers,
      });
      const blob = toPdfBlob(bytes);
      const filename = `${sanitizeBaseName(file.name)}.pdf`;
      setResult({ blob, filename, pageCount, usedUnicodeMode });
      showToast(`Converted to ${pageCount}-page PDF`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF conversion failed.');
    } finally {
      setConverting(false);
    }
  };

  const wordCount = useMemo(() => {
    return blocks.reduce((acc, b) => {
      if (b.type === 'heading' || b.type === 'paragraph' || b.type === 'list-item') {
        return acc + b.text.split(/\s+/).filter(Boolean).length;
      }
      if (b.type === 'table') {
        return acc + b.rows.flat().join(' ').split(/\s+/).filter(Boolean).length;
      }
      return acc;
    }, 0);
  }, [blocks]);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".docx,.doc,.rtf,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
        label="Drop a Word document (.docx, .doc, .rtf) or click to browse"
        hint="Preserves headings, paragraphs, lists, tables, and embedded images locally in your browser"
        onFiles={handleFiles}
      />

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {parsing && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-[#475569]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
          <span>Reading Word document structure...</span>
        </div>
      )}

      {file && blocks.length > 0 && (
        <div className="space-y-5">
          {/* File summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F172A]">{file.name}</p>
                <p className="text-xs text-[#64748B]">
                  {formatBytes(file.size)} · {wordCount.toLocaleString()} words · {blocks.length} sections
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setBlocks([]);
                setResult(null);
                setError(null);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change File
            </button>
          </div>

          {/* Layout controls */}
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Page Size</label>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.target.value as DocPageSize);
                  setResult(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Orientation</label>
              <select
                value={orientation}
                onChange={(e) => {
                  setOrientation(e.target.value as DocOrientation);
                  setResult(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Margins</label>
              <select
                value={margins}
                onChange={(e) => {
                  setMargins(e.target.value as DocMarginPreset);
                  setResult(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="narrow">Narrow (10 mm)</option>
                <option value="normal">Standard (17 mm)</option>
                <option value="wide">Wide (24 mm)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Body Font Size ({fontSize} pt)</label>
              <input
                type="range"
                min={9}
                max={15}
                step={0.5}
                value={fontSize}
                onChange={(e) => {
                  setFontSize(Number(e.target.value));
                  setResult(null);
                }}
                className="mt-3 w-full accent-[#2563EB]"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={showPageNumbers}
              onChange={(e) => {
                setShowPageNumbers(e.target.checked);
                setResult(null);
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
            />
            Add footer page numbers (Page 1 of N)
          </label>

          {/* Live Document Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A]">Live Document Preview</span>
              <span className="text-[11px] text-[#64748B]">Showing first {Math.min(blocks.length, 40)} sections</span>
            </div>
            <div className="max-h-80 overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 space-y-2.5 text-sm text-[#1E293B]">
              {blocks.slice(0, 40).map((b, i) => {
                if (b.type === 'heading') {
                  return (
                    <p
                      key={i}
                      className={
                        b.level === 1
                          ? 'text-lg font-extrabold text-[#0F172A]'
                          : b.level === 2
                            ? 'text-base font-bold text-[#0F172A]'
                            : 'text-sm font-bold text-[#0F172A]'
                      }
                    >
                      {b.text}
                    </p>
                  );
                }
                if (b.type === 'list-item') {
                  return (
                    <p key={i} className="pl-4 text-xs leading-relaxed">
                      {b.ordered ? `${b.index ?? 1}. ` : '• '}
                      {b.text}
                    </p>
                  );
                }
                if (b.type === 'table') {
                  return (
                    <div key={i} className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs">
                        <tbody>
                          {b.rows.slice(0, 8).map((row, ri) => (
                            <tr key={ri} className={ri === 0 ? 'bg-blue-50 font-semibold text-[#1E3A8A]' : ri % 2 === 0 ? 'bg-slate-50' : ''}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="border border-slate-200 px-2 py-1">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                if (b.type === 'image') {
                  return (
                    <img
                      key={i}
                      src={b.dataUrl}
                      alt={b.alt || 'Embedded document image'}
                      className="max-h-36 rounded border border-slate-200 object-contain"
                    />
                  );
                }
                if (b.type === 'divider') {
                  return <hr key={i} className="border-slate-200" />;
                }
                if (b.type === 'paragraph') {
                  return (
                    <p key={i} className={`text-xs leading-relaxed ${b.bold ? 'font-bold' : ''} ${b.italic ? 'italic' : ''}`}>
                      {b.text}
                    </p>
                  );
                }
                return null;
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleConvert}
              disabled={converting}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              {converting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Convert Word to PDF
                </>
              )}
            </button>

            {result && (
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, result.filename)}
                className="btn-secondary border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download PDF ({formatBytes(result.blob.size)})
              </button>
            )}
          </div>

          {result && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  Ready: <strong>{result.filename}</strong> · {result.pageCount} page{result.pageCount === 1 ? '' : 's'} · {formatBytes(result.blob.size)}
                  {result.usedUnicodeMode ? ' · Full Unicode/Hindi rendering enabled' : ' · Crisp selectable vector text'}
                </span>
              </div>

              <NextStepChain
                fromTool="Word to PDF"
                getFile={() => new File([result.blob], result.filename, { type: 'application/pdf' })}
                targets={[
                  { label: 'Compress PDF', path: '/pdf-compressor/' },
                  { label: 'Add Watermark', path: '/pdf-watermark-tool/' },
                  { label: 'Protect with Password', path: '/pdf-password-protection/' },
                  { label: 'Merge with Another PDF', path: '/pdf-merger/' },
                ]}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. PDF TO WORD (PDF -> EDITABLE DOCX / DOC)
// ============================================================================
interface ExtractedPageLines {
  pageNumber: number;
  lines: Array<{ text: string; fontSize: number }>;
  avgFontSize: number;
}

export function PdfToWordTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<'editable' | 'layout-hybrid'>('editable');
  const [extracting, setExtracting] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [previewPages, setPreviewPages] = useState<ExtractedPageLines[]>([]);
  const [docxBlob, setDocxBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-to-word/');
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
    setDocxBlob(null);
    setPreviewPages([]);

    if (!picked.name.toLowerCase().endsWith('.pdf') && picked.type !== 'application/pdf') {
      setError('Please select a valid PDF (.pdf) file.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError(`PDF exceeds the ${formatBytes(MAX_PDF_BYTES)} browser limit.`);
      return;
    }

    try {
      const bytes = new Uint8Array(await picked.arrayBuffer());
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      const doc = await loadingTask.promise;
      setFile(picked);
      setPdfData(bytes);
      setPageCount(doc.numPages);
      await loadingTask.destroy();
    } catch {
      setError('Could not open this PDF. It may be corrupted or password-protected.');
    }
  };

  const handleConvert = async () => {
    if (!file || !pdfData) return;
    setExtracting(true);
    setError(null);
    setDocxBlob(null);

    try {
      const loadingTask = pdfjsLib.getDocument({ data: pdfData.slice() });
      const pdf = await loadingTask.promise;
      const total = pdf.numPages;
      const extracted: ExtractedPageLines[] = [];
      const docChildren: Paragraph[] = [];

      for (let p = 1; p <= total; p++) {
        setProgress({ current: p, total });
        const page = await pdf.getPage(p);
        const textContent = await page.getTextContent();

        // Group text items by Y coordinate (within ~4pt tolerance) into lines
        const lineBuckets: Array<{ y: number; items: Array<{ x: number; str: string; size: number }> }> = [];
        for (const rawItem of textContent.items) {
          if (!('str' in rawItem)) continue;
          const str = rawItem.str;
          if (!str.trim()) continue;
          const tx = rawItem.transform;
          const x = tx[4];
          const y = tx[5];
          const size = Math.max(8, Math.hypot(tx[0], tx[1]) || 11);

          let bucket = lineBuckets.find((b) => Math.abs(b.y - y) <= Math.max(4, size * 0.45));
          if (!bucket) {
            bucket = { y, items: [] };
            lineBuckets.push(bucket);
          }
          bucket.items.push({ x, str, size });
        }

        // Top to bottom (higher Y first in PDF coordinates), left to right within line
        lineBuckets.sort((a, b) => b.y - a.y);
        const lines: Array<{ text: string; fontSize: number }> = [];
        let sizeSum = 0;

        for (const bucket of lineBuckets) {
          bucket.items.sort((a, b) => a.x - b.x);
          const joined = bucket.items
            .map((it) => it.str)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (!joined) continue;
          const avgSize = bucket.items.reduce((s, it) => s + it.size, 0) / bucket.items.length;
          sizeSum += avgSize;
          lines.push({ text: joined, fontSize: avgSize });
        }

        const avgFontSize = lines.length > 0 ? sizeSum / lines.length : 11;
        extracted.push({ pageNumber: p, lines, avgFontSize });

        if (p > 1) {
          docChildren.push(new Paragraph({ children: [new PageBreak()] }));
        }

        if (mode === 'layout-hybrid') {
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          const imgBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.88));
          if (imgBlob) {
            const imgData = new Uint8Array(await imgBlob.arrayBuffer());
            const maxW = 580;
            const scale = Math.min(1, maxW / canvas.width);
            docChildren.push(
              new Paragraph({
                children: [
                  new ImageRun({
                    data: imgData,
                    type: 'jpg',
                    transformation: {
                      width: Math.round(canvas.width * scale),
                      height: Math.round(canvas.height * scale),
                    },
                  }),
                ],
                spacing: { after: 160 },
              })
            );
          }
        }

        if (lines.length === 0 && mode === 'editable') {
          docChildren.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: `[Page ${p}: Scanned image page — switch to "Layout + Editable Text" mode to include visual page snaps]`,
                  italics: true,
                  color: '64748B',
                }),
              ],
            })
          );
        } else {
          for (const line of lines) {
            const isH1 = line.fontSize >= avgFontSize * 1.45 && line.text.length < 140;
            const isH2 = !isH1 && line.fontSize >= avgFontSize * 1.2 && line.text.length < 160;
            docChildren.push(
              new Paragraph({
                heading: isH1 ? HeadingLevel.HEADING_1 : isH2 ? HeadingLevel.HEADING_2 : undefined,
                spacing: { after: isH1 ? 160 : isH2 ? 120 : 90 },
                children: [
                  new TextRun({
                    text: line.text,
                    bold: isH1 || isH2,
                    size: Math.round(Math.min(40, Math.max(18, line.fontSize * 2))),
                  }),
                ],
              })
            );
          }
        }
      }

      await loadingTask.destroy();
      setPreviewPages(extracted);

      const wordDoc = new Document({
        creator: 'Toolixoo PDF to Word',
        title: sanitizeBaseName(file.name),
        sections: [{ children: docChildren }],
      });
      const blob = await Packer.toBlob(wordDoc);
      setDocxBlob(blob);
      showToast(`Converted ${total} pages to editable Word (.docx)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not convert PDF to Word.');
    } finally {
      setExtracting(false);
      setProgress(null);
    }
  };

  const downloadLegacyDocHtml = () => {
    if (!file || previewPages.length === 0) return;
    const htmlBody = previewPages
      .map(
        (pg) =>
          `<div style="page-break-after:always;margin-bottom:24px;">${pg.lines
            .map((l) =>
              l.fontSize >= pg.avgFontSize * 1.35
                ? `<h2>${l.text.replace(/</g, '&lt;')}</h2>`
                : `<p>${l.text.replace(/</g, '&lt;')}</p>`
            )
            .join('')}</div>`
      )
      .join('');
    const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${sanitizeBaseName(file.name)}</title></head><body style="font-family:Calibri,Arial,sans-serif;">${htmlBody}</body></html>`;
    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
    downloadBlob(blob, `${sanitizeBaseName(file.name)}.doc`);
    showToast('Downloaded Word .doc file');
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        label="Drop a PDF file here or click to convert to Word (.docx / .doc)"
        hint="Reconstructs headings, paragraphs, and page breaks into editable Microsoft Word format locally"
        onFiles={handleFiles}
      />

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {file && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F172A]">{file.name}</p>
                <p className="text-xs text-[#64748B]">
                  {formatBytes(file.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPdfData(null);
                setDocxBlob(null);
                setPreviewPages([]);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change PDF
            </button>
          </div>

          {/* Mode selector */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setMode('editable');
                setDocxBlob(null);
              }}
              className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                mode === 'editable'
                  ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-[#2563EB]/15'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-bold text-[#0F172A]">Editable Text Mode (.docx)</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Best for text PDFs, resumes, essays, and reports. Produces a clean, lightweight, 100% editable Word document.
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('layout-hybrid');
                setDocxBlob(null);
              }}
              className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                mode === 'layout-hybrid'
                  ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-[#2563EB]/15'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-bold text-[#0F172A]">Layout Visual + Text Mode (.docx)</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Ideal for scanned PDFs, invoices, and complex forms—embeds crisp HD page renders alongside extracted text.
              </p>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleConvert}
              disabled={extracting}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              {extracting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Converting {progress ? `page ${progress.current}/${progress.total}` : '...'}
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Convert PDF to Word
                </>
              )}
            </button>

            {docxBlob && (
              <>
                <button
                  type="button"
                  onClick={() => downloadBlob(docxBlob, `${sanitizeBaseName(file.name)}.docx`)}
                  className="btn-secondary border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800 hover:bg-emerald-100"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download .DOCX ({formatBytes(docxBlob.size)})
                </button>
                <button
                  type="button"
                  onClick={downloadLegacyDocHtml}
                  className="btn-secondary px-4 py-2.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download .DOC
                </button>
              </>
            )}
          </div>

          {previewPages.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">Extracted Word Document Preview</span>
                <span className="text-[11px] text-[#64748B]">{previewPages.length} pages extracted</span>
              </div>
              <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 space-y-4">
                {previewPages.slice(0, 10).map((pg) => (
                  <div key={pg.pageNumber} className="border-b border-slate-100 pb-3 last:border-b-0">
                    <p className="mb-1.5 font-mono text-[10px] font-bold uppercase text-[#2563EB]">
                      Page {pg.pageNumber}
                    </p>
                    {pg.lines.length === 0 ? (
                      <p className="text-xs italic text-[#64748B]">
                        No selectable text detected on this page (likely a scanned image).
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {pg.lines.slice(0, 18).map((l, idx) => (
                          <p
                            key={idx}
                            className={
                              l.fontSize >= pg.avgFontSize * 1.35
                                ? 'text-sm font-bold text-[#0F172A]'
                                : 'text-xs text-[#334155]'
                            }
                          >
                            {l.text}
                          </p>
                        ))}
                      </div>
                    )}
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

// ============================================================================
// 3. EXCEL / CSV TO PDF (XLSX, XLS, CSV, TSV -> PDF)
// ============================================================================
interface ParsedSheet {
  name: string;
  rows: string[][];
}

export function ExcelToPdfTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);
  const [activePreviewSheet, setActivePreviewSheet] = useState<string>('');
  const [pageSize, setPageSize] = useState<DocPageSize>('a4');
  const [orientation, setOrientation] = useState<DocOrientation>('landscape');
  const [showGridlines, setShowGridlines] = useState(true);
  const [zebraRows, setZebraRows] = useState(true);
  const [showPageNumbers, setShowPageNumbers] = useState(true);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; filename: string; pageCount: number } | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setResult(null);
    setSheets([]);

    if (picked.size > MAX_PDF_BYTES) {
      setError(`Spreadsheet exceeds the ${formatBytes(MAX_PDF_BYTES)} browser limit.`);
      return;
    }

    try {
      const buf = await picked.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const parsed: ParsedSheet[] = wb.SheetNames.map((name) => {
        const sheet = wb.Sheets[name];
        const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
        const rows = rawRows
          .map((r) => (Array.isArray(r) ? r.map((c) => (c == null ? '' : String(c).trim())) : []))
          .filter((r) => r.some((c) => c.length > 0));
        return { name, rows };
      }).filter((s) => s.rows.length > 0);

      if (parsed.length === 0) {
        setError('This spreadsheet appears empty. Please select a file containing data rows.');
        return;
      }

      setFile(picked);
      setSheets(parsed);
      setSelectedSheets(parsed.map((s) => s.name));
      setActivePreviewSheet(parsed[0].name);
      const maxCols = Math.max(...parsed[0].rows.map((r) => r.length), 1);
      setOrientation(maxCols >= 5 ? 'landscape' : 'portrait');
      showToast(`Loaded ${parsed.length} sheet${parsed.length > 1 ? 's' : ''}`);
    } catch {
      setError('Could not read this spreadsheet. Supported formats: .xlsx, .xls, .csv, .tsv, .ods.');
    }
  };

  const toggleSheet = (name: string) => {
    setResult(null);
    setSelectedSheets((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const handleConvert = async () => {
    if (!file || selectedSheets.length === 0) {
      setError('Select at least one sheet to include in the PDF.');
      return;
    }
    setConverting(true);
    setError(null);

    try {
      const blocks: DocBlock[] = [];
      const chosen = sheets.filter((s) => selectedSheets.includes(s.name));
      chosen.forEach((sheet, idx) => {
        if (idx > 0) blocks.push({ type: 'page-break' });
        blocks.push({ type: 'heading', level: 2, text: sheet.name });
        blocks.push({ type: 'table', rows: sheet.rows });
      });

      const { bytes, pageCount } = await buildPdfFromBlocks(blocks, {
        title: sanitizeBaseName(file.name),
        pageSize,
        orientation,
        margins: 'narrow',
        fontSize: 9.5,
        showPageNumbers,
        showTableGridlines: showGridlines,
        zebraRows,
      });

      const blob = toPdfBlob(bytes);
      const filename = `${sanitizeBaseName(file.name)}.pdf`;
      setResult({ blob, filename, pageCount });
      showToast(`Exported ${pageCount}-page spreadsheet PDF`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel to PDF conversion failed.');
    } finally {
      setConverting(false);
    }
  };

  const previewSheet = sheets.find((s) => s.name === activePreviewSheet) ?? sheets[0];

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".xlsx,.xls,.csv,.tsv,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        label="Drop an Excel or CSV file (.xlsx, .xls, .csv, .ods) or click to browse"
        hint="Auto-fits columns, repeats table headers across pages, and supports Portrait & Landscape PDF output"
        onFiles={handleFiles}
      />

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {file && sheets.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F172A]">{file.name}</p>
                <p className="text-xs text-[#64748B]">
                  {formatBytes(file.size)} · {sheets.length} sheet{sheets.length > 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setSheets([]);
                setResult(null);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change File
            </button>
          </div>

          {/* Sheet picker */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#334155]">Sheets to Export</p>
            <div className="flex flex-wrap gap-2">
              {sheets.map((s) => {
                const checked = selectedSheets.includes(s.name);
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => toggleSheet(s.name)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      checked
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-[#64748B] hover:border-slate-300'
                    }`}
                  >
                    {checked ? '✓ ' : ''}
                    {s.name} ({s.rows.length} rows)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options */}
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Page Size</label>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.target.value as DocPageSize);
                  setResult(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Orientation</label>
              <select
                value={orientation}
                onChange={(e) => {
                  setOrientation(e.target.value as DocOrientation);
                  setResult(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="landscape">Landscape (Best for wide tables)</option>
                <option value="portrait">Portrait</option>
              </select>
            </div>
            <div className="flex flex-col justify-center gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGridlines}
                  onChange={(e) => {
                    setShowGridlines(e.target.checked);
                    setResult(null);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
                Table gridlines
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={zebraRows}
                  onChange={(e) => {
                    setZebraRows(e.target.checked);
                    setResult(null);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
                Alternating row shading
              </label>
            </div>
            <div className="flex items-center pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPageNumbers}
                  onChange={(e) => {
                    setShowPageNumbers(e.target.checked);
                    setResult(null);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
                Footer page numbers
              </label>
            </div>
          </div>

          {/* Live Spreadsheet Preview */}
          {previewSheet && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TableIcon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span className="text-xs font-bold text-[#0F172A]">Live Sheet Preview</span>
                </div>
                {sheets.length > 1 && (
                  <div className="flex flex-wrap gap-1">
                    {sheets.map((s) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => setActivePreviewSheet(s.name)}
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          previewSheet.name === s.name
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-white text-[#475569] border border-slate-200'
                        }`}
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {previewSheet.rows.slice(0, 25).map((row, ri) => (
                      <tr
                        key={ri}
                        className={
                          ri === 0
                            ? 'bg-blue-50 font-bold text-[#1E3A8A]'
                            : zebraRows && ri % 2 === 0
                              ? 'bg-slate-50/80'
                              : ''
                        }
                      >
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className={`whitespace-nowrap px-2.5 py-1.5 ${
                              showGridlines ? 'border border-slate-200' : 'border-b border-slate-100'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {previewSheet.rows.length > 25 && (
                <p className="mt-1.5 text-[11px] text-[#64748B]">
                  Showing first 25 of {previewSheet.rows.length} rows. All rows are included in the exported PDF.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleConvert}
              disabled={converting}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              {converting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Building PDF...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  Convert Excel to PDF
                </>
              )}
            </button>

            {result && (
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, result.filename)}
                className="btn-secondary border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download PDF ({formatBytes(result.blob.size)})
              </button>
            )}
          </div>

          {result && (
            <NextStepChain
              fromTool="Excel to PDF"
              getFile={() => new File([result.blob], result.filename, { type: 'application/pdf' })}
              targets={[
                { label: 'Compress PDF', path: '/pdf-compressor/' },
                { label: 'Add Watermark', path: '/pdf-watermark-tool/' },
                { label: 'Protect PDF', path: '/pdf-password-protection/' },
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. PDF TO EXCEL (PDF -> XLSX WORKBOOK & CSV)
// ============================================================================
interface ExtractedTableSheet {
  pageNumber: number;
  rows: string[][];
}

export function PdfToExcelTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mergeIntoOneSheet, setMergeIntoOneSheet] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [tables, setTables] = useState<ExtractedTableSheet[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-to-excel/');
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
    setTables([]);

    if (!picked.name.toLowerCase().endsWith('.pdf') && picked.type !== 'application/pdf') {
      setError('Please select a valid PDF (.pdf) file.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError(`PDF exceeds the ${formatBytes(MAX_PDF_BYTES)} browser limit.`);
      return;
    }

    try {
      const bytes = new Uint8Array(await picked.arrayBuffer());
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      const doc = await loadingTask.promise;
      setFile(picked);
      setPdfData(bytes);
      setPageCount(doc.numPages);
      await loadingTask.destroy();
    } catch {
      setError('Could not open this PDF. It may be corrupted or encrypted.');
    }
  };

  const handleExtract = async () => {
    if (!pdfData) return;
    setExtracting(true);
    setError(null);
    setTables([]);

    try {
      const loadingTask = pdfjsLib.getDocument({ data: pdfData.slice() });
      const pdf = await loadingTask.promise;
      const extracted: ExtractedTableSheet[] = [];

      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();

        type CellToken = { x: number; y: number; width: number; text: string };
        const rowBuckets: Array<{ y: number; items: CellToken[] }> = [];

        for (const item of content.items) {
          if (!('str' in item)) continue;
          const text = item.str.trim();
          if (!text) continue;
          const x = item.transform[4];
          const y = item.transform[5];
          const width = item.width || text.length * 5;
          let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 4.5);
          if (!bucket) {
            bucket = { y, items: [] };
            rowBuckets.push(bucket);
          }
          bucket.items.push({ x, y, width, text });
        }

        rowBuckets.sort((a, b) => b.y - a.y);

        // Merge nearby tokens on the same line into distinct columns based on X gaps
        const rawRowCells: Array<Array<{ x: number; text: string }>> = [];
        const allColumnXs: number[] = [];

        for (const bucket of rowBuckets) {
          bucket.items.sort((a, b) => a.x - b.x);
          const cells: Array<{ x: number; text: string }> = [];
          for (const tok of bucket.items) {
            const prev = cells[cells.length - 1];
            const prevToken = bucket.items[bucket.items.indexOf(tok) - 1];
            const gap = prevToken ? tok.x - (prevToken.x + prevToken.width) : Infinity;
            if (prev && gap < 14) {
              prev.text = `${prev.text} ${tok.text}`;
            } else {
              cells.push({ x: tok.x, text: tok.text });
              allColumnXs.push(tok.x);
            }
          }
          if (cells.length > 0) rawRowCells.push(cells);
        }

        // Cluster X anchors to align columns consistently across rows
        allColumnXs.sort((a, b) => a - b);
        const colAnchors: number[] = [];
        for (const x of allColumnXs) {
          const existing = colAnchors.find((c) => Math.abs(c - x) <= 22);
          if (existing === undefined) colAnchors.push(x);
        }

        const rows: string[][] = rawRowCells.map((cells) => {
          if (colAnchors.length <= 1) {
            return cells.map((c) => c.text);
          }
          const grid = Array<string>(colAnchors.length).fill('');
          for (const cell of cells) {
            let bestIdx = 0;
            let bestDist = Infinity;
            colAnchors.forEach((ax, idx) => {
              const d = Math.abs(ax - cell.x);
              if (d < bestDist) {
                bestDist = d;
                bestIdx = idx;
              }
            });
            grid[bestIdx] = grid[bestIdx] ? `${grid[bestIdx]} ${cell.text}` : cell.text;
          }
          return grid;
        });

        extracted.push({ pageNumber: p, rows });
      }

      await loadingTask.destroy();
      const totalRows = extracted.reduce((s, t) => s + t.rows.length, 0);
      if (totalRows === 0) {
        setError('No selectable table text was found in this PDF (it may be a scanned image).');
      } else {
        setTables(extracted);
        setActiveSheetIdx(0);
        showToast(`Extracted ${totalRows} rows from ${extracted.length} page(s)`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract spreadsheet data from PDF.');
    } finally {
      setExtracting(false);
    }
  };

  const downloadWorkbook = (format: 'xlsx' | 'csv') => {
    if (!file || tables.length === 0) return;
    const wb = XLSX.utils.book_new();

    if (mergeIntoOneSheet || format === 'csv') {
      const combined = tables.flatMap((t) => t.rows);
      const ws = XLSX.utils.aoa_to_sheet(combined);
      if (format === 'csv') {
        const csv = XLSX.utils.sheet_to_csv(ws);
        downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${sanitizeBaseName(file.name)}.csv`);
        showToast('Downloaded CSV file');
        return;
      }
      XLSX.utils.book_append_sheet(wb, ws, 'Extracted Data');
    } else {
      tables.forEach((t) => {
        const ws = XLSX.utils.aoa_to_sheet(t.rows.length ? t.rows : [['']]);
        XLSX.utils.book_append_sheet(wb, ws, `Page ${t.pageNumber}`);
      });
    }

    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([out], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      `${sanitizeBaseName(file.name)}.xlsx`
    );
    showToast('Downloaded Excel .xlsx workbook');
  };

  const activeRows = useMemo(() => {
    if (tables.length === 0) return [];
    if (mergeIntoOneSheet) return tables.flatMap((t) => t.rows);
    return tables[activeSheetIdx]?.rows ?? [];
  }, [tables, mergeIntoOneSheet, activeSheetIdx]);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        label="Drop a PDF file here or click to extract tables to Excel (.xlsx / .csv)"
        hint="Detects rows and column coordinates locally—ideal for bank statements, invoices, and data reports"
        onFiles={handleFiles}
      />

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {file && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F172A]">{file.name}</p>
                <p className="text-xs text-[#64748B]">
                  {formatBytes(file.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPdfData(null);
                setTables([]);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change PDF
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={mergeIntoOneSheet}
              onChange={(e) => setMergeIntoOneSheet(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
            />
            Combine all pages into a single Excel sheet (uncheck for one sheet per PDF page)
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExtract}
              disabled={extracting}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              {extracting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Extracting Tables...
                </>
              ) : (
                <>
                  <TableIcon className="h-4 w-4" aria-hidden="true" />
                  Extract to Excel
                </>
              )}
            </button>

            {tables.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => downloadWorkbook('xlsx')}
                  className="btn-secondary border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800 hover:bg-emerald-100"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download .XLSX
                </button>
                <button
                  type="button"
                  onClick={() => downloadWorkbook('csv')}
                  className="btn-secondary px-4 py-2.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download .CSV
                </button>
              </>
            )}
          </div>

          {activeRows.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A]">
                  Extracted Spreadsheet Preview ({activeRows.length} rows)
                </span>
                {!mergeIntoOneSheet && tables.length > 1 && (
                  <div className="flex flex-wrap gap-1">
                    {tables.map((t, idx) => (
                      <button
                        key={t.pageNumber}
                        type="button"
                        onClick={() => setActiveSheetIdx(idx)}
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          activeSheetIdx === idx
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-white text-[#475569] border border-slate-200'
                        }`}
                      >
                        Page {t.pageNumber}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {activeRows.slice(0, 40).map((row, ri) => (
                      <tr key={ri} className={ri === 0 ? 'bg-blue-50 font-semibold text-[#1E3A8A]' : ri % 2 === 0 ? 'bg-slate-50/70' : ''}>
                        {row.map((cell, ci) => (
                          <td key={ci} className="border border-slate-200 px-2.5 py-1.5 whitespace-nowrap">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
