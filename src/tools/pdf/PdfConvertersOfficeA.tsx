import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import * as mammoth from 'mammoth/mammoth.browser';
import {
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Loader2,
  RotateCcw,
  Table as TableIcon,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { NextStepChain } from '../../components/NextStepChain';
import { PdfPreviewStrip } from '../../components/PdfPreviewStrip';
import {
  MAX_PDF_BYTES,
  downloadBlob,
  formatBytes,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';
import {
  buildPdfFromBlocks,
  cleanTableRows,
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
  return new Blob(
    [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
    { type: 'application/pdf' }
  );
}

/**
 * Formats a Word numbering counter value according to OOXML <w:numFmt>.
 */
function formatWordCounter(val: number, numFmt: string): string {
  const n = Math.max(1, val);
  if (numFmt === 'lowerLetter') {
    let v = n;
    let out = '';
    while (v > 0) {
      v--;
      out = String.fromCharCode(97 + (v % 26)) + out;
      v = Math.floor(v / 26);
    }
    return out;
  }
  if (numFmt === 'upperLetter') {
    return formatWordCounter(n, 'lowerLetter').toUpperCase();
  }
  if (numFmt === 'lowerRoman' || numFmt === 'upperRoman') {
    const map: Array<[number, string]> = [
      [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i'],
    ];
    let rem = n;
    let out = '';
    for (const [k, sym] of map) {
      while (rem >= k) {
        out += sym;
        rem -= k;
      }
    }
    return numFmt === 'upperRoman' ? out.toUpperCase() : out;
  }
  return String(n);
}

/**
 * Materializes Word automatic numbering labels (like "a)", "b)", "c)", "d)" inside MCQ
 * nested table cells where Mammoth strips or resets <ol> counters across separate cells).
 * Falls back safely to the original ArrayBuffer on any unexpected XML structure.
 */
async function materializeDocxCellListPrefixes(arrayBuffer: ArrayBuffer): Promise<ArrayBuffer> {
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const numFile = zip.file('word/numbering.xml');
    const docFile = zip.file('word/document.xml');
    if (!numFile || !docFile) return arrayBuffer;

    const parser = new DOMParser();
    const numXml = parser.parseFromString(await numFile.async('string'), 'application/xml');
    const docXml = parser.parseFromString(await docFile.async('string'), 'application/xml');
    if (numXml.querySelector('parsererror') || docXml.querySelector('parsererror')) {
      return arrayBuffer;
    }

    const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const wAttr = (el: Element, local: string): string =>
      el.getAttribute(`w:${local}`) ?? el.getAttributeNS(W_NS, local) ?? el.getAttribute(local) ?? '';

    interface LevelSpec {
      fmt: string;
      lvlText: string;
      start: number;
    }

    const abstractMap = new Map<string, Map<number, LevelSpec>>();
    Array.from(numXml.getElementsByTagNameNS(W_NS, 'abstractNum')).forEach((absEl) => {
      const absId = wAttr(absEl, 'abstractNumId');
      if (!absId) return;
      const levels = new Map<number, LevelSpec>();
      Array.from(absEl.getElementsByTagNameNS(W_NS, 'lvl')).forEach((lvlEl) => {
        const ilvl = parseInt(wAttr(lvlEl, 'ilvl') || '0', 10) || 0;
        const fmtEl = lvlEl.getElementsByTagNameNS(W_NS, 'numFmt')[0];
        const txtEl = lvlEl.getElementsByTagNameNS(W_NS, 'lvlText')[0];
        const startEl = lvlEl.getElementsByTagNameNS(W_NS, 'start')[0];
        levels.set(ilvl, {
          fmt: fmtEl ? wAttr(fmtEl, 'val') : 'decimal',
          lvlText: txtEl ? wAttr(txtEl, 'val') : `%${ilvl + 1}.`,
          start: startEl ? parseInt(wAttr(startEl, 'val') || '1', 10) || 1 : 1,
        });
      });
      abstractMap.set(absId, levels);
    });

    const numToAbs = new Map<string, string>();
    const numStartOverrides = new Map<string, number>();
    Array.from(numXml.getElementsByTagNameNS(W_NS, 'num')).forEach((numEl) => {
      const numId = wAttr(numEl, 'numId');
      const absRef = numEl.getElementsByTagNameNS(W_NS, 'abstractNumId')[0];
      if (numId && absRef) {
        numToAbs.set(numId, wAttr(absRef, 'val'));
      }
      const override = numEl.getElementsByTagNameNS(W_NS, 'startOverride')[0];
      if (numId && override) {
        const v = parseInt(wAttr(override, 'val'), 10);
        if (Number.isFinite(v)) numStartOverrides.set(`${numId}:0`, v);
      }
    });

    const isInsideTableCell = (el: Element): boolean => {
      let cur: Node | null = el.parentNode;
      while (cur && cur.nodeType === 1) {
        if ((cur as Element).localName === 'tc') return true;
        cur = cur.parentNode;
      }
      return false;
    };

    const counters = new Map<string, number>();
    let modified = false;

    const allPs = Array.from(docXml.getElementsByTagNameNS(W_NS, 'p'));
    for (const p of allPs) {
      const pPr = Array.from(p.children).find((ch) => ch.localName === 'pPr');
      const numPr = pPr ? Array.from(pPr.children).find((ch) => ch.localName === 'numPr') : undefined;
      if (!numPr) continue;
      if (!isInsideTableCell(p)) continue;

      const numIdEl = numPr.getElementsByTagNameNS(W_NS, 'numId')[0];
      const ilvlEl = numPr.getElementsByTagNameNS(W_NS, 'ilvl')[0];
      const numId = numIdEl ? wAttr(numIdEl, 'val') : '';
      const ilvl = ilvlEl ? parseInt(wAttr(ilvlEl, 'val') || '0', 10) || 0 : 0;
      if (!numId || numId === '0') continue;

      const absId = numToAbs.get(numId);
      const spec = absId ? abstractMap.get(absId)?.get(ilvl) : undefined;
      if (!spec || spec.fmt === 'bullet' || spec.fmt === 'none') continue;

      const key = `${numId}:${ilvl}`;
      const startVal = numStartOverrides.get(key) ?? spec.start;
      const nextVal = counters.has(key) ? counters.get(key)! + 1 : startVal;
      counters.set(key, nextVal);

      const formatted = formatWordCounter(nextVal, spec.fmt);
      const token = `%${ilvl + 1}`;
      const rawLabel = spec.lvlText.includes(token)
        ? spec.lvlText.replace(token, formatted)
        : `${formatted})`;
      const prefix = `${rawLabel.trim()} `;

      // Avoid double-prefixing if the paragraph text already starts with "a)" / "b." etc.
      const existingTxt = (p.textContent || '').trim();
      if (/^(?:[a-dA-D]|[ivxIVX]+|\d+)\s*[).]\s/.test(existingTxt)) {
        numPr.parentNode?.removeChild(numPr);
        modified = true;
        continue;
      }

      const run = docXml.createElementNS(W_NS, 'w:r');
      const t = docXml.createElementNS(W_NS, 'w:t');
      t.setAttribute('xml:space', 'preserve');
      t.textContent = prefix;
      run.appendChild(t);

      // Insert right after <w:pPr>
      if (pPr && pPr.nextSibling) {
        p.insertBefore(run, pPr.nextSibling);
      } else {
        p.appendChild(run);
      }
      numPr.parentNode?.removeChild(numPr);
      modified = true;
    }

    if (!modified) return arrayBuffer;

    const serializer = new XMLSerializer();
    zip.file('word/document.xml', serializer.serializeToString(docXml));
    return await zip.generateAsync({ type: 'arraybuffer' });
  } catch {
    return arrayBuffer;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeRenderScale(baseW: number, baseH: number, desiredScale: number): number {
  const maxDim = 4096;
  const maxArea = 12_000_000;
  let scale = desiredScale;
  if (baseW * scale > maxDim || baseH * scale > maxDim) {
    scale = Math.min(scale, maxDim / Math.max(1, baseW, baseH));
  }
  if (baseW * scale * (baseH * scale) > maxArea) {
    scale = Math.min(scale, Math.sqrt(maxArea / Math.max(1, baseW * baseH)));
  }
  return Math.max(0.5, scale);
}

/**
 * Joins adjacent PDF.js text tokens into natural text without inserting bogus spaces
 * between kerning-split characters (e.g. avoids "Q. N o" or "forfei ted").
 */
interface PdfTextToken {
  x: number;
  endX: number;
  y: number;
  size: number;
  str: string;
  bold: boolean;
  italic: boolean;
}

function joinTokensSmart(tokens: PdfTextToken[]): { text: string; bold: boolean; italic: boolean } {
  const sorted = [...tokens].sort((a, b) => a.x - b.x);
  let out = '';
  let boldChars = 0;
  let italicChars = 0;
  let totalChars = 0;

  for (let i = 0; i < sorted.length; i++) {
    const tok = sorted[i];
    const clean = tok.str;
    if (!clean) continue;

    if (i > 0 && out.length > 0) {
      const prev = sorted[i - 1];
      const gap = tok.x - prev.endX;
      const fontSize = Math.max(prev.size, tok.size, 8);
      const prevEndsSpace = /\s$/.test(out);
      const curStartsSpace = /^\s/.test(clean);
      if (!prevEndsSpace && !curStartsSpace && gap > Math.max(1.2, fontSize * 0.19)) {
        out += ' ';
      }
    }

    out += clean;
    const len = clean.trim().length;
    totalChars += len;
    if (tok.bold) boldChars += len;
    if (tok.italic) italicChars += len;
  }

  const text = out.replace(/\s+/g, ' ').trim();
  return {
    text,
    bold: totalChars > 0 && boldChars / totalChars >= 0.65,
    italic: totalChars > 0 && italicChars / totalChars >= 0.65,
  };
}

/**
 * Extracts structured row tokens & font styles from a PDF.js page.
 */
async function extractPageTokens(page: Awaited<ReturnType<Awaited<ReturnType<typeof pdfjsLib.getDocument>['promise']>['getPage']>>) {
  const content = await page.getTextContent();
  const styles = (content as { styles?: Record<string, { fontFamily?: string }> }).styles ?? {};

  const rowBuckets: Array<{ y: number; items: PdfTextToken[] }> = [];

  for (const rawItem of content.items) {
    if (!('str' in rawItem)) continue;
    const str = rawItem.str;
    if (!str || !str.replace(/\s+/g, '')) continue;
    const tx = rawItem.transform;
    const x = tx[4];
    const y = tx[5];
    const size = Math.max(7, Math.hypot(tx[0], tx[1]) || 10.5);
    const width = rawItem.width && rawItem.width > 0 ? rawItem.width : str.length * size * 0.48;
    const fontName = String(rawItem.fontName || '');
    const family = String(styles[fontName]?.fontFamily || '');
    const hint = `${fontName} ${family}`;
    const bold = /bold|black|heavy|semibold|demi|medi(?!a)/i.test(hint);
    const italic = /italic|oblique/i.test(hint);

    let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= Math.max(3.5, size * 0.42));
    if (!bucket) {
      bucket = { y, items: [] };
      rowBuckets.push(bucket);
    }
    bucket.items.push({ x, endX: x + width, y, size, str, bold, italic });
  }

  rowBuckets.sort((a, b) => b.y - a.y);
  return rowBuckets;
}

/**
 * Clusters table column cells across rows using left/center/right anchor proximity
 * so right-aligned numeric columns (e.g. Amounts, Marks) stay in their true column.
 */
function buildAlignedTableRows(
  rowBuckets: Array<{ y: number; items: PdfTextToken[] }>
): { rows: string[][]; colCount: number } {
  type CellSeg = { x: number; endX: number; center: number; text: string };
  const rawRowCells: CellSeg[][] = [];
  const sampleLeftEdges: number[] = [];

  for (const bucket of rowBuckets) {
    const sorted = [...bucket.items].sort((a, b) => a.x - b.x);
    const segs: CellSeg[] = [];

    for (let i = 0; i < sorted.length; i++) {
      const tok = sorted[i];
      const prev = segs[segs.length - 1];
      const prevTok = i > 0 ? sorted[i - 1] : null;
      const refSize = prevTok ? Math.max(prevTok.size, tok.size, 8) : Math.max(tok.size, 8);
      const gap = prevTok ? tok.x - prevTok.endX : Infinity;

      // Dynamic column-split threshold scales with font size
      const colGapThreshold = Math.max(11, refSize * 1.35);
      if (prev && gap < colGapThreshold) {
        const needsSpace = gap > Math.max(1.2, refSize * 0.19) && !/\s$/.test(prev.text) && !/^\s/.test(tok.str);
        prev.text = `${prev.text}${needsSpace ? ' ' : ''}${tok.str}`;
        prev.endX = Math.max(prev.endX, tok.endX);
        prev.center = (prev.x + prev.endX) / 2;
      } else {
        const trimmed = tok.str.trim();
        if (trimmed) {
          segs.push({
            x: tok.x,
            endX: tok.endX,
            center: (tok.x + tok.endX) / 2,
            text: trimmed,
          });
        }
      }
    }

    const cleanedSegs = segs
      .map((s) => ({ ...s, text: s.text.replace(/\s+/g, ' ').trim() }))
      .filter((s) => s.text.length > 0);

    if (cleanedSegs.length > 0) {
      rawRowCells.push(cleanedSegs);
      cleanedSegs.forEach((s) => sampleLeftEdges.push(s.x));
    }
  }

  if (rawRowCells.length === 0) return { rows: [], colCount: 0 };

  // Cluster column anchor ranges (merge close X starts into one anchor bucket)
  sampleLeftEdges.sort((a, b) => a - b);
  const clusters: Array<{ sum: number; count: number; mean: number }> = [];
  for (const x of sampleLeftEdges) {
    const match = clusters.find((c) => Math.abs(c.mean - x) <= 18);
    if (match) {
      match.sum += x;
      match.count += 1;
      match.mean = match.sum / match.count;
    } else {
      clusters.push({ sum: x, count: 1, mean: x });
    }
  }
  clusters.sort((a, b) => a.mean - b.mean);

  const anchors = clusters.map((c) => c.mean);
  // Check right-edge clusters too if rows have fewer left-anchored cells (right-aligned numbers)
  const colRightSum = Array<number>(anchors.length).fill(0);
  const colRightCnt = Array<number>(anchors.length).fill(0);
  for (const row of rawRowCells) {
    for (const seg of row) {
      let best = 0;
      let bestD = Infinity;
      for (let ci = 0; ci < anchors.length; ci++) {
        const d = Math.abs(anchors[ci] - seg.x);
        if (d < bestD) {
          bestD = d;
          best = ci;
        }
      }
      if (bestD <= 24) {
        colRightSum[best] += seg.endX;
        colRightCnt[best] += 1;
      }
    }
  }
  const rightAnchors = anchors.map((a, i) => (colRightCnt[i] > 0 ? colRightSum[i] / colRightCnt[i] : a));

  const aligned = rawRowCells.map((segs) => {
    if (anchors.length <= 1) return segs.map((s) => s.text);
    const grid = Array<string>(anchors.length).fill('');
    for (const seg of segs) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let ci = 0; ci < anchors.length; ci++) {
        const dLeft = Math.abs(anchors[ci] - seg.x);
        const dRight = Math.abs(rightAnchors[ci] - seg.endX);
        const d = Math.min(dLeft, dRight * 1.15);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = ci;
        }
      }
      grid[bestIdx] = grid[bestIdx] ? `${grid[bestIdx]} ${seg.text}` : seg.text;
    }
    return grid;
  });

  const cleaned = cleanTableRows(aligned);
  const colCount = cleaned.length > 0 ? Math.max(...cleaned.map((r) => r.length), 1) : 0;
  return { rows: cleaned, colCount };
}

function parseExcelCellValue(raw: string): string | number {
  const s = raw.trim();
  if (!s) return '';
  if (/^[+-]?\d{1,3}(?:,\d{3})*(?:\.\d+)?$/.test(s) || /^[+-]?\d+(?:\.\d+)?$/.test(s)) {
    const cleaned = s.replace(/,/g, '');
    // Preserve long ID strings (e.g. phone numbers, Aadhaar, ZIP with leading 0) as text
    if (/^0\d+/.test(cleaned) || cleaned.replace(/[+-]/, '').length > 13) return s;
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return s;
}

function autoSizeWorksheetColumns(ws: XLSX.WorkSheet, rows: Array<Array<string | number>>) {
  const maxCols = Math.max(...rows.map((r) => r.length), 0);
  if (maxCols === 0) return;
  const cols: XLSX.ColInfo[] = [];
  for (let c = 0; c < maxCols; c++) {
    let maxLen = 8;
    for (let r = 0; r < Math.min(rows.length, 200); r++) {
      const val = rows[r]?.[c];
      if (val == null) continue;
      const str = String(val);
      const longestLine = Math.max(...str.split('\n').map((l) => l.length), 0);
      if (longestLine > maxLen) maxLen = longestLine;
    }
    cols.push({ wch: Math.min(60, Math.max(8, maxLen + 3)) });
  }
  ws['!cols'] = cols;
}

// ============================================================================
// 1. WORD TO PDF (DOCX, DOC, RTF, TXT, MD -> PDF)
// ============================================================================
export function WordToPdfTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [blocks, setBlocks] = useState<DocBlock[]>([]);
  const [parsing, setParsing] = useState(false);
  const [converting, setConverting] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const [pageSize, setPageSize] = useState<DocPageSize>('a4');
  const [orientation, setOrientation] = useState<DocOrientation>('portrait');
  const [margins, setMargins] = useState<DocMarginPreset>('normal');
  const [fontSize, setFontSize] = useState<number>(11);
  const [showPageNumbers, setShowPageNumbers] = useState(true);
  const [wideTableMode, setWideTableMode] = useState<'auto' | 'fit' | 'split'>('auto');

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
      setError('Please select a Word document (.docx, .doc, .rtf), Markdown (.md), or text (.txt) file.');
      return;
    }

    setFile(picked);
    setParsing(true);

    try {
      let parsed: DocBlock[] = [];
      if (isDocx) {
        const rawBuffer = await picked.arrayBuffer();
        const arrayBuffer = await materializeDocxCellListPrefixes(rawBuffer);
        const res = await mammoth.convertToHtml(
          { arrayBuffer },
          { convertImage: mammoth.images.dataUri }
        );
        parsed = htmlToDocBlocks(res.value);
        if (parsed.length === 0) {
          const raw = await mammoth.extractRawText({ arrayBuffer: rawBuffer });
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
        const maxTableCols = parsed.reduce(
          (mx, b) => (b.type === 'table' ? Math.max(mx, ...b.rows.map((r) => r.length)) : mx),
          0
        );
        if (maxTableCols >= 7) {
          setOrientation('landscape');
        }
        showToast(`Loaded ${parsed.length} document sections`);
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
    if (convertBusyRef.current || converting || !file || blocks.length === 0) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('word-to-pdf', (msg) => showToast(msg, 'info'));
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
        wideTableMode,
      });
      const blob = toPdfBlob(bytes);
      const filename = `${sanitizeBaseName(file.name)}.pdf`;
      setResult({ blob, filename, pageCount, usedUnicodeMode });
      showToast(`Converted to ${pageCount}-page PDF`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF conversion failed.');
    } finally {
      convertBusyRef.current = false;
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
        accept=".docx,.doc,.rtf,.txt,.md,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,text/plain,text/markdown"
        label="Drop a Word document (.docx, .doc, .rtf, .md, .txt) or click to browse"
        hint="Preserves headings, paragraphs, lists, smart-sized tables, Hindi/Unicode, and embedded images locally"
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
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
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
                <option value="legal">US Legal (8.5 × 14 in)</option>
                <option value="a3">A3 (Wide Layout)</option>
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
                <option value="normal">Standard (15 mm)</option>
                <option value="wide">Wide (22 mm)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Wide Tables</label>
              <select
                value={wideTableMode}
                onChange={(e) => {
                  setWideTableMode(e.target.value as 'auto' | 'fit' | 'split');
                  setResult(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="auto">Auto Smart Fit</option>
                <option value="fit">Fit All Columns on 1 Page</option>
                <option value="split">Split Into Column Parts</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Font Size ({fontSize} pt)</label>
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
              <span className="text-xs font-bold text-[#0F172A]">Document Content Preview</span>
              <span className="text-[11px] text-[#64748B]">
                Showing {Math.min(blocks.length, 40)} of {blocks.length} sections
              </span>
            </div>
            <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 space-y-2.5 text-sm text-[#1E293B]">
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
                            <tr
                              key={ri}
                              className={
                                ri === 0 ? 'bg-blue-50 font-semibold text-[#1E3A8A]' : ri % 2 === 0 ? 'bg-slate-50' : ''
                              }
                            >
                              {row.map((cell, ci) => (
                                <td key={ci} className="border border-slate-200 px-2 py-1 align-top">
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
                    <p
                      key={i}
                      className={`whitespace-pre-line text-xs leading-relaxed ${b.bold ? 'font-bold' : ''} ${b.italic ? 'italic' : ''}`}
                    >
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

              <PdfPreviewStrip blob={result.blob} pageCount={result.pageCount} />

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
// 2. PDF TO WORD (PDF -> EDITABLE DOCX / DOC WITH SMART SPACING & TABLES)
// ============================================================================
interface ExtractedLine {
  text: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
}

interface ExtractedPageData {
  pageNumber: number;
  lines: ExtractedLine[];
  tableRows: string[][] | null;
  avgFontSize: number;
}

export function PdfToWordTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<'editable' | 'layout-hybrid'>('editable');
  const [detectTables, setDetectTables] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const convertBusyRef = useRef(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [previewPages, setPreviewPages] = useState<ExtractedPageData[]>([]);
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

    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    try {
      const bytes = new Uint8Array(await picked.arrayBuffer());
      loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      const doc = await loadingTask.promise;
      setFile(picked);
      setPdfData(bytes);
      setPageCount(doc.numPages);
    } catch {
      setError('Could not open this PDF. It may be corrupted or password-protected.');
    } finally {
      await loadingTask?.destroy();
    }
  };

  const handleConvert = async () => {
    if (convertBusyRef.current || extracting || !file || !pdfData) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-to-word', (msg) => showToast(msg, 'info'));
    setExtracting(true);
    setError(null);
    setDocxBlob(null);

    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    try {
      loadingTask = pdfjsLib.getDocument({ data: pdfData.slice() });
      const pdf = await loadingTask.promise;
      const total = pdf.numPages;
      const extracted: ExtractedPageData[] = [];
      const docChildren: Array<Paragraph | Table> = [];

      for (let p = 1; p <= total; p++) {
        setProgress({ current: p, total });
        const page = await pdf.getPage(p);
        const rowBuckets = await extractPageTokens(page);

        const lines: ExtractedLine[] = [];
        let sizeSum = 0;

        for (const bucket of rowBuckets) {
          const joined = joinTokensSmart(bucket.items);
          if (!joined.text) continue;
          const avgSize =
            bucket.items.reduce((s, it) => s + it.size, 0) / Math.max(1, bucket.items.length);
          sizeSum += avgSize;
          lines.push({
            text: joined.text,
            fontSize: avgSize,
            bold: joined.bold,
            italic: joined.italic,
          });
        }

        const avgFontSize = lines.length > 0 ? sizeSum / lines.length : 11;

        // Detect cleanly tabular pages (multiple rows aligned into >= 3 columns)
        let tableRows: string[][] | null = null;
        if (detectTables && rowBuckets.length >= 2) {
          const candidate = buildAlignedTableRows(rowBuckets);
          if (candidate.colCount >= 3 && candidate.rows.length >= 2) {
            const filledCells = candidate.rows.flat().filter((c) => c.length > 0).length;
            const totalCells = candidate.rows.length * candidate.colCount;
            const multiCellRows = candidate.rows.filter(
              (r) => r.filter((c) => c.length > 0).length >= 2
            ).length;
            if (multiCellRows / candidate.rows.length >= 0.6 && filledCells / totalCells >= 0.35) {
              tableRows = candidate.rows;
            }
          }
        }

        extracted.push({ pageNumber: p, lines, tableRows, avgFontSize });

        if (p > 1) {
          docChildren.push(new Paragraph({ children: [new PageBreak()] }));
        }

        if (mode === 'layout-hybrid') {
          const baseVp = page.getViewport({ scale: 1 });
          const renderScale = safeRenderScale(baseVp.width, baseVp.height, 1.5);
          const viewport = page.getViewport({ scale: renderScale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
            const imgBlob = await new Promise<Blob | null>((res) =>
              canvas.toBlob(res, 'image/jpeg', 0.88)
            );
            if (imgBlob) {
              const imgData = new Uint8Array(await imgBlob.arrayBuffer());
              const maxW = 580;
              const sc = Math.min(1, maxW / canvas.width);
              docChildren.push(
                new Paragraph({
                  children: [
                    new ImageRun({
                      data: imgData,
                      type: 'jpg',
                      transformation: {
                        width: Math.round(canvas.width * sc),
                        height: Math.round(canvas.height * sc),
                      },
                    }),
                  ],
                  spacing: { after: 160 },
                })
              );
            }
          }
        }

        if (lines.length === 0 && mode === 'editable') {
          docChildren.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: `[Page ${p}: Scanned image page — switch to "Layout Visual + Text Mode" or use PDF OCR to extract text]`,
                  italics: true,
                  color: '64748B',
                }),
              ],
            })
          );
        } else if (tableRows) {
          const colCount = Math.max(...tableRows.map((r) => r.length), 1);
          docChildren.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: tableRows.map(
                (row, rIdx) =>
                  new TableRow({
                    tableHeader: rIdx === 0,
                    children: Array.from({ length: colCount }, (_, cIdx) => {
                      const cellText = row[cIdx] ?? '';
                      return new TableCell({
                        children: [
                          new Paragraph({
                            spacing: { after: 40, before: 40 },
                            children: [
                              new TextRun({
                                text: cellText,
                                bold: rIdx === 0,
                                size: colCount > 6 ? 17 : 20,
                              }),
                            ],
                          }),
                        ],
                      });
                    }),
                  })
              ),
            })
          );
        } else {
          for (const line of lines) {
            const isH1 = line.fontSize >= avgFontSize * 1.42 && line.text.length < 140;
            const isH2 = !isH1 && line.fontSize >= avgFontSize * 1.18 && line.text.length < 160;
            docChildren.push(
              new Paragraph({
                heading: isH1 ? HeadingLevel.HEADING_1 : isH2 ? HeadingLevel.HEADING_2 : undefined,
                spacing: { after: isH1 ? 160 : isH2 ? 120 : 90 },
                children: [
                  new TextRun({
                    text: line.text,
                    bold: isH1 || isH2 || line.bold,
                    italics: line.italic,
                    size: Math.round(Math.min(40, Math.max(18, line.fontSize * 2))),
                  }),
                ],
              })
            );
          }
        }
      }

      setPreviewPages(extracted);

      const wordDoc = new Document({
        creator: 'Toolixoo PDF to Word',
        title: sanitizeBaseName(file.name),
        sections: [{ children: docChildren }],
      });
      const blob = await Packer.toBlob(wordDoc);
      setDocxBlob(blob);
      showToast(`Converted ${total} page${total === 1 ? '' : 's'} to editable Word (.docx)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not convert PDF to Word.');
    } finally {
      await loadingTask?.destroy();
      convertBusyRef.current = false;
      setExtracting(false);
      setProgress(null);
    }
  };

  const downloadLegacyDocHtml = () => {
    if (!file || previewPages.length === 0) return;
    const htmlBody = previewPages
      .map((pg) => {
        if (pg.tableRows && pg.tableRows.length > 0) {
          const tbl = `<table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;font-size:10pt;">${pg.tableRows
            .map(
              (r, ri) =>
                `<tr>${r
                  .map((c) =>
                    ri === 0
                      ? `<th style="background:#EFF6FF;text-align:left;">${escapeHtml(c)}</th>`
                      : `<td>${escapeHtml(c)}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('')}</table>`;
          return `<div style="page-break-after:always;margin-bottom:24px;">${tbl}</div>`;
        }
        return `<div style="page-break-after:always;margin-bottom:24px;">${pg.lines
          .map((l) => {
            const safe = escapeHtml(l.text);
            if (l.fontSize >= pg.avgFontSize * 1.35) return `<h2>${safe}</h2>`;
            const styled = l.bold ? `<strong>${safe}</strong>` : l.italic ? `<em>${safe}</em>` : safe;
            return `<p>${styled}</p>`;
          })
          .join('')}</div>`;
      })
      .join('');
    const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${escapeHtml(sanitizeBaseName(file.name))}</title></head><body style="font-family:Calibri,Arial,sans-serif;">${htmlBody}</body></html>`;
    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
    downloadBlob(blob, `${sanitizeBaseName(file.name)}.doc`);
    showToast('Downloaded Word .doc file');
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        label="Drop a PDF file here or click to convert to Word (.docx / .doc)"
        hint="Smart gap-aware spacing, bold/italic styles, editable Word tables, and page breaks reconstructed locally"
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
                Best for text PDFs, resumes, essays, and reports. Produces a clean, lightweight, editable Word document.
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

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={detectTables}
              onChange={(e) => {
                setDetectTables(e.target.checked);
                setDocxBlob(null);
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
            />
            Automatically detect tabular pages and export as real editable Word tables
          </label>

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
                      Page {pg.pageNumber} {pg.tableRows ? '· Table Detected' : ''}
                    </p>
                    {pg.tableRows ? (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-xs">
                          <tbody>
                            {pg.tableRows.slice(0, 10).map((r, ri) => (
                              <tr key={ri} className={ri === 0 ? 'bg-blue-50 font-semibold text-[#1E3A8A]' : ''}>
                                {r.map((c, ci) => (
                                  <td key={ci} className="border border-slate-200 px-2 py-1">
                                    {c}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : pg.lines.length === 0 ? (
                      <p className="text-xs italic text-[#64748B]">
                        No selectable text detected on this page (likely a scanned image).
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {pg.lines.slice(0, 18).map((l, idx) => (
                          <p
                            key={idx}
                            className={
                              l.fontSize >= pg.avgFontSize * 1.35 || l.bold
                                ? 'text-xs font-bold text-[#0F172A]'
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

          {docxBlob && (
            <NextStepChain
              fromTool="PDF to Word"
              getFile={() => new File([docxBlob], `${sanitizeBaseName(file.name)}.docx`, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })}
              targets={[
                { label: 'PDF OCR (Scanned)', path: '/pdf-ocr/' },
                { label: 'PDF to Excel', path: '/pdf-converter/?format=pdf-to-excel' },
                { label: 'Compress PDF', path: '/pdf-compressor/' },
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. EXCEL / CSV TO PDF (XLSX, XLS, CSV, TSV, ODS -> PDF)
// ============================================================================
interface ParsedSheet {
  name: string;
  rows: string[][];
  removedEmptyCols: number;
}

export function ExcelToPdfTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);
  const [activePreviewSheet, setActivePreviewSheet] = useState<string>('');
  const [pageSize, setPageSize] = useState<DocPageSize>('a4');
  const [orientation, setOrientation] = useState<DocOrientation>('landscape');
  const [wideTableMode, setWideTableMode] = useState<'auto' | 'fit' | 'split'>('auto');
  const [showGridlines, setShowGridlines] = useState(true);
  const [zebraRows, setZebraRows] = useState(true);
  const [repeatHeader, setRepeatHeader] = useState(true);
  const [showSheetTitle, setShowSheetTitle] = useState(false);
  const [showPageNumbers, setShowPageNumbers] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [converting, setConverting] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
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
    setSheets([]);

    if (picked.size > MAX_PDF_BYTES) {
      setError(`Spreadsheet exceeds the ${formatBytes(MAX_PDF_BYTES)} browser limit.`);
      return;
    }

    setParsing(true);
    try {
      const buf = await picked.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', codepage: 65001, cellDates: true });
      const parsed: ParsedSheet[] = wb.SheetNames.map((name) => {
        const sheet = wb.Sheets[name];
        const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: '',
          raw: false,
          blankrows: false,
        });
        const rawMaxCols = rawRows.reduce(
          (mx, r) => (Array.isArray(r) ? Math.max(mx, r.length) : mx),
          0
        );
        // Strip empty trailing & phantom interior columns (fixes crushed narrow columns!)
        const rows = cleanTableRows(rawRows);
        const cleanMaxCols = rows.length > 0 ? Math.max(...rows.map((r) => r.length), 0) : 0;
        return {
          name,
          rows,
          removedEmptyCols: Math.max(0, rawMaxCols - cleanMaxCols),
        };
      }).filter((s) => s.rows.length > 0);

      if (parsed.length === 0) {
        setError('This spreadsheet appears empty. Please select a file containing data rows.');
        return;
      }

      setFile(picked);
      setSheets(parsed);
      setSelectedSheets(parsed.map((s) => s.name));
      setActivePreviewSheet(parsed[0].name);
      setShowSheetTitle(parsed.length > 1);

      const maxCols = Math.max(...parsed[0].rows.map((r) => r.length), 1);
      const hasLongCells = parsed[0].rows.some((r) => r.some((c) => c.length > 80));
      setOrientation(maxCols >= 5 || (maxCols >= 4 && hasLongCells) ? 'landscape' : 'portrait');
      setPageSize(maxCols >= 12 ? 'a3' : 'a4');
      setWideTableMode(maxCols >= 14 ? 'split' : 'auto');

      const totalRemoved = parsed.reduce((s, sh) => s + sh.removedEmptyCols, 0);
      showToast(
        totalRemoved > 0
          ? `Loaded ${parsed.length} sheet(s) · Removed ${totalRemoved} empty column(s)`
          : `Loaded ${parsed.length} sheet${parsed.length > 1 ? 's' : ''}`
      );
    } catch {
      setError('Could not read this spreadsheet. Supported formats: .xlsx, .xls, .csv, .tsv, .ods.');
    } finally {
      setParsing(false);
    }
  };

  const toggleSheet = (name: string) => {
    setResult(null);
    setSelectedSheets((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const handleConvert = async () => {
    if (convertBusyRef.current || converting) return;
    if (!file || selectedSheets.length === 0) {
      setError('Select at least one sheet to include in the PDF.');
      return;
    }
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('excel-to-pdf', (msg) => showToast(msg, 'info'));
    setConverting(true);
    setError(null);

    try {
      const blocks: DocBlock[] = [];
      const chosen = sheets.filter((s) => selectedSheets.includes(s.name));
      chosen.forEach((sheet, idx) => {
        if (idx > 0) blocks.push({ type: 'page-break' });
        if (showSheetTitle) {
          blocks.push({ type: 'heading', level: 2, text: sheet.name });
        }
        blocks.push({ type: 'table', rows: sheet.rows });
      });

      const { bytes, pageCount, usedUnicodeMode } = await buildPdfFromBlocks(blocks, {
        title: sanitizeBaseName(file.name),
        pageSize,
        orientation,
        margins: 'narrow',
        fontSize: 9.5,
        showPageNumbers,
        showTableGridlines: showGridlines,
        zebraRows,
        wideTableMode,
        repeatTableHeader: repeatHeader,
      });

      const blob = toPdfBlob(bytes);
      const filename = `${sanitizeBaseName(file.name)}.pdf`;
      setResult({ blob, filename, pageCount, usedUnicodeMode });
      showToast(`Exported ${pageCount}-page spreadsheet PDF`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel to PDF conversion failed.');
    } finally {
      convertBusyRef.current = false;
      setConverting(false);
    }
  };

  const previewSheet = sheets.find((s) => s.name === activePreviewSheet) ?? sheets[0];
  const totalRemovedEmptyCols = sheets.reduce((s, sh) => s + sh.removedEmptyCols, 0);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".xlsx,.xls,.csv,.tsv,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/ms-excel,text/csv"
        label="Drop an Excel or CSV file (.xlsx, .xls, .csv, .ods) or click to browse"
        hint="Smart column auto-sizing, removes phantom empty columns, splits wide tables cleanly, and previews the exact PDF"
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
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" aria-hidden="true" />
          <span>Analyzing spreadsheet columns &amp; formatting...</span>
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
                  {formatBytes(file.size)} · {sheets.length} sheet{sheets.length > 1 ? 's' : ''} ·{' '}
                  {previewSheet ? `${previewSheet.rows.length} rows × ${previewSheet.rows[0]?.length ?? 0} active columns` : ''}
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

          {totalRemovedEmptyCols > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <span>
                Automatically cleaned out <strong>{totalRemovedEmptyCols}</strong> blank/phantom Excel column
                {totalRemovedEmptyCols === 1 ? '' : 's'} so your real columns get full readable width instead of squeezing into narrow strips.
              </span>
            </div>
          )}

          {/* Sheet picker */}
          {sheets.length > 1 && (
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
                      {s.name} ({s.rows.length} rows × {s.rows[0]?.length ?? 0} cols)
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="legal">US Legal</option>
                <option value="a3">A3 (Best for wide sheets)</option>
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
                <option value="landscape">Landscape (Recommended)</option>
                <option value="portrait">Portrait</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Wide Table Scaling</label>
              <select
                value={wideTableMode}
                onChange={(e) => {
                  setWideTableMode(e.target.value as 'auto' | 'fit' | 'split');
                  setResult(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="auto">Auto Smart Fit (Recommended)</option>
                <option value="fit">Fit All Columns on 1 Page</option>
                <option value="split">Split Wide Columns Across Pages</option>
              </select>
            </div>
            <div className="flex flex-col justify-center gap-1.5 text-xs text-[#334155]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGridlines}
                  onChange={(e) => {
                    setShowGridlines(e.target.checked);
                    setResult(null);
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
                />
                Table gridlines
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={zebraRows}
                  onChange={(e) => {
                    setZebraRows(e.target.checked);
                    setResult(null);
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
                />
                Alternating row shading
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={repeatHeader}
                  onChange={(e) => {
                    setRepeatHeader(e.target.checked);
                    setResult(null);
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
                />
                Repeat header on every page
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSheetTitle}
                  onChange={(e) => {
                    setShowSheetTitle(e.target.checked);
                    setResult(null);
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
                />
                Print sheet name title
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPageNumbers}
                  onChange={(e) => {
                    setShowPageNumbers(e.target.checked);
                    setResult(null);
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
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
                  <span className="text-xs font-bold text-[#0F172A]">Cleaned Sheet Data Preview</span>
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
              <div className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {previewSheet.rows.slice(0, 20).map((row, ri) => (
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
                            className={`max-w-[280px] px-2.5 py-1.5 align-top ${
                              showGridlines ? 'border border-slate-200' : 'border-b border-slate-100'
                            }`}
                          >
                            <div className="line-clamp-3">{cell}</div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {previewSheet.rows.length > 20 && (
                <p className="mt-1.5 text-[11px] text-[#64748B]">
                  Showing first 20 of {previewSheet.rows.length} rows. All rows are included in the exported PDF.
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
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  Ready: <strong>{result.filename}</strong> · {result.pageCount} page{result.pageCount === 1 ? '' : 's'} · {formatBytes(result.blob.size)}
                  {result.usedUnicodeMode ? ' · Full Unicode/Hindi rendering enabled' : ' · Crisp selectable vector text'}
                </span>
              </div>

              <PdfPreviewStrip blob={result.blob} pageCount={result.pageCount} />

              <NextStepChain
                fromTool="Excel to PDF"
                getFile={() => new File([result.blob], result.filename, { type: 'application/pdf' })}
                targets={[
                  { label: 'Compress PDF', path: '/pdf-compressor/' },
                  { label: 'Add Watermark', path: '/pdf-watermark-tool/' },
                  { label: 'Protect PDF', path: '/pdf-password-protection/' },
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
// 4. PDF TO EXCEL (PDF -> XLSX WORKBOOK & CSV WITH SMART ANCHOR ALIGNMENT)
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
  const convertBusyRef = useRef(false);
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

    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    try {
      const bytes = new Uint8Array(await picked.arrayBuffer());
      loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      const doc = await loadingTask.promise;
      setFile(picked);
      setPdfData(bytes);
      setPageCount(doc.numPages);
    } catch {
      setError('Could not open this PDF. It may be corrupted or encrypted.');
    } finally {
      await loadingTask?.destroy();
    }
  };

  const handleExtract = async () => {
    if (convertBusyRef.current || extracting || !pdfData) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-to-excel', (msg) => showToast(msg, 'info'));
    setExtracting(true);
    setError(null);
    setTables([]);

    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    try {
      loadingTask = pdfjsLib.getDocument({ data: pdfData.slice() });
      const pdf = await loadingTask.promise;
      const extracted: ExtractedTableSheet[] = [];

      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const rowBuckets = await extractPageTokens(page);
        const { rows } = buildAlignedTableRows(rowBuckets);
        if (rows.length > 0) {
          extracted.push({ pageNumber: p, rows });
        }
      }

      const totalRows = extracted.reduce((s, t) => s + t.rows.length, 0);
      if (totalRows === 0) {
        setError('No selectable table text was found in this PDF (it may be a scanned image — try PDF OCR first).');
      } else {
        setTables(extracted);
        setActiveSheetIdx(0);
        showToast(`Extracted ${totalRows} rows from ${extracted.length} page(s)`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract spreadsheet data from PDF.');
    } finally {
      await loadingTask?.destroy();
      convertBusyRef.current = false;
      setExtracting(false);
    }
  };

  const downloadWorkbook = (format: 'xlsx' | 'csv') => {
    if (!file || tables.length === 0) return;

    if (format === 'csv') {
      const targetRows = mergeIntoOneSheet
        ? cleanTableRows(tables.flatMap((t) => t.rows))
        : tables[activeSheetIdx]?.rows ?? [];
      const ws = XLSX.utils.aoa_to_sheet(targetRows.length ? targetRows : [['']]);
      const csv = XLSX.utils.sheet_to_csv(ws);
      // Prepend UTF-8 BOM so Microsoft Excel displays ₹, Hindi, and accents properly
      downloadBlob(
        new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }),
        `${sanitizeBaseName(file.name)}${!mergeIntoOneSheet ? `-page-${tables[activeSheetIdx]?.pageNumber ?? 1}` : ''}.csv`
      );
      showToast('Downloaded UTF-8 CSV file');
      return;
    }

    const wb = XLSX.utils.book_new();
    if (mergeIntoOneSheet) {
      const combined = cleanTableRows(tables.flatMap((t) => t.rows));
      const typedRows = combined.map((r) => r.map(parseExcelCellValue));
      const ws = XLSX.utils.aoa_to_sheet(typedRows.length ? typedRows : [['']]);
      autoSizeWorksheetColumns(ws, typedRows);
      XLSX.utils.book_append_sheet(wb, ws, 'Extracted Data');
    } else {
      tables.forEach((t) => {
        const typedRows = t.rows.map((r) => r.map(parseExcelCellValue));
        const ws = XLSX.utils.aoa_to_sheet(typedRows.length ? typedRows : [['']]);
        autoSizeWorksheetColumns(ws, typedRows);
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
    if (mergeIntoOneSheet) return cleanTableRows(tables.flatMap((t) => t.rows));
    return tables[activeSheetIdx]?.rows ?? [];
  }, [tables, mergeIntoOneSheet, activeSheetIdx]);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        label="Drop a PDF file here or click to extract tables to Excel (.xlsx / .csv)"
        hint="Smart left/right column alignment, auto-sized Excel columns, numeric type preservation, and UTF-8 CSV export"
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
                  Extracted Spreadsheet Preview ({activeRows.length} rows × {activeRows[0]?.length ?? 0} columns)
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
                      <tr
                        key={ri}
                        className={
                          ri === 0 ? 'bg-blue-50 font-semibold text-[#1E3A8A]' : ri % 2 === 0 ? 'bg-slate-50/70' : ''
                        }
                      >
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
              {activeRows.length > 40 && (
                <p className="mt-1.5 text-[11px] text-[#64748B]">
                  Showing first 40 of {activeRows.length} rows. Download .XLSX or .CSV for the complete dataset.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
