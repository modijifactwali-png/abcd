import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Code2,
  Download,
  FileImage,
  Loader2,
  Presentation,
  RotateCcw,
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
  hasNonLatinUnicode,
  htmlToDocBlocks,
  markdownToDocBlocks,
  sanitizeWinAnsi,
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

function extractSmartPdfText(items: ReadonlyArray<unknown>): string {
  type Tok = { x: number; endX: number; y: number; size: number; str: string };
  const buckets: Array<{ y: number; toks: Tok[] }> = [];
  for (const raw of items) {
    if (typeof raw !== 'object' || raw === null || !('str' in raw)) continue;
    const item = raw as { str: string; transform: number[]; width?: number };
    const str = item.str;
    if (!str || !str.replace(/\s+/g, '')) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    const size = Math.max(7, Math.hypot(item.transform[0], item.transform[1]) || 10.5);
    const width = item.width && item.width > 0 ? item.width : str.length * size * 0.48;
    let bucket = buckets.find((b) => Math.abs(b.y - y) <= Math.max(3.5, size * 0.42));
    if (!bucket) {
      bucket = { y, toks: [] };
      buckets.push(bucket);
    }
    bucket.toks.push({ x, endX: x + width, y, size, str });
  }
  buckets.sort((a, b) => b.y - a.y);

  const lines: string[] = [];
  for (const b of buckets) {
    b.toks.sort((a, c) => a.x - c.x);
    let out = '';
    for (let i = 0; i < b.toks.length; i++) {
      const t = b.toks[i];
      if (i > 0) {
        const prev = b.toks[i - 1];
        const gap = t.x - prev.endX;
        const ref = Math.max(prev.size, t.size, 8);
        if (!/\s$/.test(out) && !/^\s/.test(t.str) && gap > Math.max(1.2, ref * 0.19)) {
          out += ' ';
        }
      }
      out += t.str;
    }
    const clean = out.replace(/\s+/g, ' ').trim();
    if (clean) lines.push(clean);
  }
  return lines.join('\n');
}

// ============================================================================
// 5. POWERPOINT TO PDF (PPTX -> PDF SLIDES WITH UNICODE + TABLES + MULTI-IMAGE)
// ============================================================================
interface ParsedSlide {
  number: number;
  title: string;
  bullets: string[];
  tables: string[][][];
  images: string[];
}

function normalizePptRelTarget(target: string): string {
  const cleaned = target.replace(/\\/g, '/').trim();
  if (cleaned.startsWith('/')) return cleaned.slice(1);
  if (cleaned.startsWith('ppt/')) return cleaned;
  if (cleaned.startsWith('../')) return cleaned.replace(/^(\.\.\/)+/, 'ppt/');
  if (cleaned.startsWith('media/')) return `ppt/${cleaned}`;
  return `ppt/slides/${cleaned}`;
}

async function renderUnicodeWidescreenDeck(slides: ParsedSlide[], title: string): Promise<Uint8Array> {
  const W = 960;
  const H = 540;
  const dpi = 2;
  const FONT = '"Plus Jakarta Sans", system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(sanitizeWinAnsi(title));
  pdfDoc.setCreator('Toolixoo PPT to PDF');

  const wrapCanvas = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const cand = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(cand).width <= maxW) {
        cur = cand;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  };

  for (const slide of slides) {
    const canvas = document.createElement('canvas');
    canvas.width = W * dpi;
    canvas.height = H * dpi;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpi, dpi);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(0, 0, W, 10);

    // Title (wrapped cleanly)
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = '#0F172A';
    const titleLines = wrapCanvas(ctx, slide.title, W - 96).slice(0, 2);
    let y = 52;
    for (const tl of titleLines) {
      ctx.fillText(tl, 48, y);
      y += 30;
    }

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(48, y - 10);
    ctx.lineTo(W - 48, y - 10);
    ctx.stroke();
    y += 18;

    const hasImages = slide.images.length > 0;
    const textMaxW = hasImages ? W * 0.52 : W - 104;

    // Bullets
    ctx.font = `400 14.5px ${FONT}`;
    ctx.fillStyle = '#1E293B';
    for (const bullet of slide.bullets) {
      const lines = wrapCanvas(ctx, bullet, textMaxW - 22);
      for (let li = 0; li < lines.length; li++) {
        if (y > H - 52) break;
        ctx.fillText(li === 0 ? `•  ${lines[li]}` : `    ${lines[li]}`, 52, y);
        y += 22;
      }
      y += 5;
    }

    // Slide tables
    for (const tbl of slide.tables.slice(0, 1)) {
      if (y > H - 100 || tbl.length === 0) break;
      const colCount = Math.max(...tbl.map((r) => r.length), 1);
      const colW = textMaxW / colCount;
      const rowH = 22;
      ctx.font = `400 11px ${FONT}`;
      tbl.slice(0, Math.floor((H - 54 - y) / rowH)).forEach((row, ri) => {
        ctx.fillStyle = ri === 0 ? '#EFF6FF' : ri % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
        ctx.fillRect(48, y - 14, textMaxW, rowH);
        ctx.strokeStyle = '#CBD5E1';
        ctx.strokeRect(48, y - 14, textMaxW, rowH);
        ctx.fillStyle = ri === 0 ? '#1E3A8A' : '#1E293B';
        row.forEach((cell, ci) => {
          const clipped = cell.length > 26 ? `${cell.slice(0, 24)}…` : cell;
          ctx.fillText(clipped, 48 + ci * colW + 6, y + 1);
        });
        y += rowH;
      });
    }

    // Draw up to 2 images on right side (or centered grid if no text)
    if (hasImages) {
      const imgsToDraw = slide.images.slice(0, 2);
      const areaX = slide.bullets.length > 0 || slide.tables.length > 0 ? W * 0.6 : 60;
      const areaW = slide.bullets.length > 0 || slide.tables.length > 0 ? W * 0.35 : W - 120;
      const areaTop = Math.max(92, titleLines.length * 30 + 48);
      const areaH = H - areaTop - 52;
      const slotH = imgsToDraw.length === 2 ? (areaH - 12) / 2 : areaH;

      for (let ii = 0; ii < imgsToDraw.length; ii++) {
        try {
          const img = new Image();
          await new Promise<void>((res, rej) => {
            img.onload = () => res();
            img.onerror = () => rej(new Error('img'));
            img.src = imgsToDraw[ii];
          });
          const sc = Math.min(areaW / (img.width || 1), slotH / (img.height || 1), 1);
          const dw = img.width * sc;
          const dh = img.height * sc;
          const dx = areaX + (areaW - dw) / 2;
          const dy = areaTop + ii * (slotH + 12) + (slotH - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);
        } catch {
          // ignore broken image
        }
      }
    }

    // Footer
    ctx.font = `500 10px ${FONT}`;
    ctx.fillStyle = '#64748B';
    ctx.fillText(`Slide ${slide.number} / ${slides.length}`, W - 108, H - 20);

    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Slide render failed'))), 'image/jpeg', 0.92)
    );
    const embedded = await pdfDoc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const page = pdfDoc.addPage([W, H]);
    page.drawImage(embedded, { x: 0, y: 0, width: W, height: H });
  }

  return pdfDoc.save();
}

export function PptToPdfTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [slides, setSlides] = useState<ParsedSlide[]>([]);
  const [layoutMode, setLayoutMode] = useState<'widescreen' | 'a4-handout'>('widescreen');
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
    setSlides([]);
    setResult(null);

    if (!picked.name.toLowerCase().endsWith('.pptx')) {
      setError('Please select a PowerPoint presentation (.pptx) file.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError(`Presentation exceeds the ${formatBytes(MAX_PDF_BYTES)} browser limit.`);
      return;
    }

    setFile(picked);
    setParsing(true);

    try {
      const zip = await JSZip.loadAsync(await picked.arrayBuffer());
      const slideNames = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
        .sort((a, b) => {
          const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          return na - nb;
        });

      if (slideNames.length === 0) {
        setError('No slides were found inside this .pptx archive.');
        return;
      }

      const parser = new DOMParser();
      const extracted: ParsedSlide[] = [];

      for (let i = 0; i < slideNames.length; i++) {
        const xmlText = await zip.files[slideNames[i]].async('text');
        const doc = parser.parseFromString(xmlText, 'application/xml');

        // Extract tables (<a:tbl>) cleanly first so their cells aren't dumped twice as bullets
        const tables: string[][][] = [];
        const tblNodes = Array.from(doc.getElementsByTagName('*')).filter((n) => n.localName === 'tbl');
        const tblSet = new Set<Element>(tblNodes);
        for (const tblNode of tblNodes) {
          const rows: string[][] = [];
          const trNodes = Array.from(tblNode.children).filter((ch) => ch.localName === 'tr');
          for (const tr of trNodes) {
            const cells: string[] = [];
            const tcNodes = Array.from(tr.children).filter((ch) => ch.localName === 'tc');
            for (const tc of tcNodes) {
              const tTexts = Array.from(tc.getElementsByTagName('*'))
                .filter((n) => n.localName === 't')
                .map((n) => n.textContent || '');
              cells.push(tTexts.join('').replace(/\s+/g, ' ').trim());
            }
            if (cells.some((c) => c.length > 0)) rows.push(cells);
          }
          const cleaned = cleanTableRows(rows);
          if (cleaned.length > 0) tables.push(cleaned);
        }

        // Extract paragraphs (<a:p>) outside tables
        const paragraphs: string[] = [];
        const pNodes = Array.from(doc.getElementsByTagName('*')).filter((n) => {
          if (n.localName !== 'p') return false;
          let cur: Element | null = n.parentElement;
          while (cur) {
            if (tblSet.has(cur)) return false;
            cur = cur.parentElement;
          }
          return true;
        });
        for (const pNode of pNodes) {
          const texts = Array.from(pNode.getElementsByTagName('*'))
            .filter((n) => n.localName === 't')
            .map((n) => n.textContent || '');
          const line = texts.join('').replace(/\s+/g, ' ').trim();
          if (line) paragraphs.push(line);
        }

        // Extract slide-referenced media images via slide _rels
        const relPath = slideNames[i].replace('ppt/slides/', 'ppt/slides/_rels/') + '.rels';
        const slideImages: string[] = [];
        if (zip.files[relPath]) {
          const relXml = await zip.files[relPath].async('text');
          const relDoc = parser.parseFromString(relXml, 'application/xml');
          const rels = Array.from(relDoc.getElementsByTagName('Relationship'));
          for (const rel of rels) {
            const target = rel.getAttribute('Target') || '';
            if (/\.(png|jpe?g|webp|gif)$/i.test(target)) {
              const normalized = normalizePptRelTarget(target);
              const mediaFile = zip.files[normalized];
              if (mediaFile) {
                const base64 = await mediaFile.async('base64');
                const lower = normalized.toLowerCase();
                const mime = lower.endsWith('.png')
                  ? 'image/png'
                  : lower.endsWith('.webp')
                    ? 'image/webp'
                    : lower.endsWith('.gif')
                      ? 'image/gif'
                      : 'image/jpeg';
                slideImages.push(`data:${mime};base64,${base64}`);
              }
            }
          }
        }

        const title = paragraphs[0] || `Slide ${i + 1}`;
        const bullets = paragraphs.slice(1);
        extracted.push({ number: i + 1, title, bullets, tables, images: slideImages });
      }

      setSlides(extracted);
      showToast(`Parsed ${extracted.length} slide${extracted.length === 1 ? '' : 's'} from presentation`);
    } catch {
      setError('Could not read this .pptx file. Ensure it is an unencrypted PowerPoint .pptx deck.');
    } finally {
      setParsing(false);
    }
  };

  const handleConvert = async () => {
    if (convertBusyRef.current || converting || !file || slides.length === 0) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('ppt-to-pdf', (msg) => showToast(msg, 'info'));
    setConverting(true);
    setError(null);

    try {
      const blocks: DocBlock[] = [];
      slides.forEach((s, idx) => {
        if (idx > 0) blocks.push({ type: 'page-break' });
        blocks.push({ type: 'heading', level: 1, text: `${s.number}. ${s.title}` });
        s.bullets.forEach((b) => blocks.push({ type: 'list-item', text: b, ordered: false }));
        s.tables.forEach((tbl) => blocks.push({ type: 'table', rows: tbl }));
        s.images.slice(0, 3).forEach((img) => blocks.push({ type: 'image', dataUrl: img }));
      });

      if (layoutMode === 'a4-handout') {
        const { bytes, pageCount, usedUnicodeMode } = await buildPdfFromBlocks(blocks, {
          title: sanitizeBaseName(file.name),
          pageSize: 'a4',
          orientation: 'portrait',
          margins: 'normal',
          fontSize: 11,
          showPageNumbers: true,
        });
        const blob = toPdfBlob(bytes);
        setResult({ blob, filename: `${sanitizeBaseName(file.name)}.pdf`, pageCount, usedUnicodeMode });
        showToast(`Created ${pageCount}-page A4 handout PDF`);
        return;
      }

      const needsUnicode = hasNonLatinUnicode(blocks);
      if (needsUnicode) {
        const bytes = await renderUnicodeWidescreenDeck(slides, sanitizeBaseName(file.name));
        const blob = toPdfBlob(bytes);
        setResult({
          blob,
          filename: `${sanitizeBaseName(file.name)}.pdf`,
          pageCount: slides.length,
          usedUnicodeMode: true,
        });
        showToast(`Converted ${slides.length} Unicode slides to PDF`);
        return;
      }

      // Crisp 16:9 vector widescreen slide deck PDF (960 × 540 pt)
      const pdfDoc = await PDFDocument.create();
      pdfDoc.setTitle(sanitizeWinAnsi(sanitizeBaseName(file.name)));
      pdfDoc.setCreator('Toolixoo PPT to PDF');
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

      const W = 960;
      const H = 540;

      const wrapVector = (text: string, font: typeof fontReg, size: number, maxW: number): string[] => {
        const clean = sanitizeWinAnsi(text);
        if (!clean) return [];
        const words = clean.split(' ');
        const lines: string[] = [];
        let cur = '';
        for (const w of words) {
          const next = cur ? `${cur} ${w}` : w;
          if (font.widthOfTextAtSize(next, size) <= maxW) {
            cur = next;
          } else {
            if (cur) lines.push(cur);
            cur = w;
          }
        }
        if (cur) lines.push(cur);
        return lines;
      };

      for (const slide of slides) {
        const page = pdfDoc.addPage([W, H]);

        page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(1, 1, 1) });
        page.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: rgb(0.15, 0.39, 0.92) });

        // Wrapped Slide Title
        const titleLines = wrapVector(slide.title, fontBold, 24, W - 96).slice(0, 2);
        let y = H - 56;
        for (const tl of titleLines) {
          page.drawText(tl, { x: 48, y, size: 24, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
          y -= 30;
        }

        page.drawLine({
          start: { x: 48, y: y + 10 },
          end: { x: W - 48, y: y + 10 },
          thickness: 1,
          color: rgb(0.89, 0.91, 0.94),
        });
        y -= 18;

        const hasImages = slide.images.length > 0;
        const textMaxW = hasImages ? W * 0.52 : W - 110;

        for (const bullet of slide.bullets) {
          const lines = wrapVector(bullet, fontReg, 14.5, textMaxW - 22);
          for (let li = 0; li < lines.length; li++) {
            if (y < 52) break;
            page.drawText(li === 0 ? `*  ${lines[li]}` : `    ${lines[li]}`, {
              x: 52,
              y,
              size: 14.5,
              font: fontReg,
              color: rgb(0.16, 0.21, 0.3),
            });
            y -= 22;
          }
          y -= 5;
        }

        // Slide tables
        for (const tbl of slide.tables.slice(0, 1)) {
          if (y < 95 || tbl.length === 0) break;
          const colCount = Math.max(...tbl.map((r) => r.length), 1);
          const colW = textMaxW / colCount;
          const rowH = 22;
          for (let ri = 0; ri < tbl.length; ri++) {
            if (y - rowH < 48) break;
            page.drawRectangle({
              x: 48,
              y: y - rowH + 6,
              width: textMaxW,
              height: rowH,
              color: ri === 0 ? rgb(0.93, 0.96, 1) : ri % 2 === 0 ? rgb(0.97, 0.98, 0.99) : rgb(1, 1, 1),
              borderColor: rgb(0.8, 0.84, 0.88),
              borderWidth: 0.5,
            });
            tbl[ri].forEach((cell, ci) => {
              const clipped = sanitizeWinAnsi(cell).slice(0, 28);
              page.drawText(clipped, {
                x: 48 + ci * colW + 5,
                y: y - 9,
                size: 10,
                font: ri === 0 ? fontBold : fontReg,
                color: ri === 0 ? rgb(0.11, 0.23, 0.54) : rgb(0.12, 0.16, 0.23),
              });
            });
            y -= rowH;
          }
        }

        // Draw up to 2 slide images on right side (or centered if no bullets/tables)
        if (hasImages) {
          const imgsToDraw = slide.images.slice(0, 2);
          const areaX = slide.bullets.length > 0 || slide.tables.length > 0 ? W * 0.6 : 60;
          const areaW = slide.bullets.length > 0 || slide.tables.length > 0 ? W * 0.35 : W - 120;
          const areaH = H - 150;
          const slotH = imgsToDraw.length === 2 ? (areaH - 12) / 2 : areaH;

          for (let ii = 0; ii < imgsToDraw.length; ii++) {
            try {
              const imgEl = new Image();
              await new Promise<void>((res, rej) => {
                imgEl.onload = () => res();
                imgEl.onerror = () => rej(new Error('img'));
                imgEl.src = imgsToDraw[ii];
              });
              const canvas = document.createElement('canvas');
              canvas.width = Math.min(1200, imgEl.width || 600);
              canvas.height = Math.round(canvas.width * ((imgEl.height || 400) / (imgEl.width || 600)));
              const ctx = canvas.getContext('2d')!;
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
              const jpgBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
              if (jpgBlob) {
                const embedded = await pdfDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
                const sc = Math.min(areaW / embedded.width, slotH / embedded.height, 1);
                const dw = embedded.width * sc;
                const dh = embedded.height * sc;
                const dx = areaX + (areaW - dw) / 2;
                const dy = 48 + (imgsToDraw.length === 2 ? (1 - ii) * (slotH + 12) : 0) + (slotH - dh) / 2;
                page.drawImage(embedded, { x: dx, y: dy, width: dw, height: dh });
              }
            } catch {
              // Skip unreadable image
            }
          }
        }

        page.drawText(`Slide ${slide.number} / ${slides.length}`, {
          x: W - 115,
          y: 20,
          size: 10,
          font: fontReg,
          color: rgb(0.45, 0.5, 0.58),
        });
      }

      const bytes = await pdfDoc.save();
      const blob = toPdfBlob(bytes);
      setResult({
        blob,
        filename: `${sanitizeBaseName(file.name)}.pdf`,
        pageCount: slides.length,
        usedUnicodeMode: false,
      });
      showToast(`Converted ${slides.length} slides to PDF`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PowerPoint to PDF conversion failed.');
    } finally {
      convertBusyRef.current = false;
      setConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        label="Drop a PowerPoint deck (.pptx) or click to convert to PDF"
        hint="Extracts slide titles, bullets, tables, Hindi/Unicode text, and embedded visuals into a clean 16:9 or A4 PDF"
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
          <span>Reading presentation slides...</span>
        </div>
      )}

      {file && slides.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <Presentation className="h-5 w-5 shrink-0 text-orange-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F172A]">{file.name}</p>
                <p className="text-xs text-[#64748B]">
                  {formatBytes(file.size)} · {slides.length} slide{slides.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setSlides([]);
                setResult(null);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change File
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setLayoutMode('widescreen');
                setResult(null);
              }}
              className={`rounded-xl border p-4 text-left cursor-pointer ${
                layoutMode === 'widescreen'
                  ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-[#2563EB]/15'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <p className="text-sm font-bold text-[#0F172A]">16:9 Widescreen Slides PDF</p>
              <p className="mt-1 text-xs text-[#64748B]">One slide per landscape page with full Hindi/Unicode support.</p>
            </button>
            <button
              type="button"
              onClick={() => {
                setLayoutMode('a4-handout');
                setResult(null);
              }}
              className={`rounded-xl border p-4 text-left cursor-pointer ${
                layoutMode === 'a4-handout'
                  ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-[#2563EB]/15'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <p className="text-sm font-bold text-[#0F172A]">A4 Printable Study Handout</p>
              <p className="mt-1 text-xs text-[#64748B]">Portrait A4 layout with tables, images, and Unicode support.</p>
            </button>
          </div>

          {/* Slide preview grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {slides.slice(0, 9).map((s) => (
              <div key={s.number} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#2563EB]">
                  <span>Slide {s.number}</span>
                  <span>
                    {s.tables.length > 0 ? `${s.tables.length} tbl` : ''}
                    {s.tables.length > 0 && s.images.length > 0 ? ' · ' : ''}
                    {s.images.length > 0 ? `${s.images.length} img` : ''}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-xs font-bold text-[#0F172A]">{s.title}</p>
                <ul className="mt-1.5 space-y-0.5 text-[11px] text-[#64748B]">
                  {s.bullets.slice(0, 3).map((b, bi) => (
                    <li key={bi} className="truncate">• {b}</li>
                  ))}
                </ul>
              </div>
            ))}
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
                  Exporting PDF...
                </>
              ) : (
                <>
                  <Presentation className="h-4 w-4" aria-hidden="true" />
                  Convert PowerPoint to PDF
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
                  {result.usedUnicodeMode ? ' · Full Unicode/Hindi rendering' : ' · Crisp vector text'}
                </span>
              </div>
              <PdfPreviewStrip blob={result.blob} pageCount={result.pageCount} />
              <NextStepChain
                fromTool="PowerPoint to PDF"
                getFile={() => new File([result.blob], result.filename, { type: 'application/pdf' })}
                targets={[
                  { label: 'Compress PDF', path: '/pdf-compressor/' },
                  { label: 'Add Watermark', path: '/pdf-watermark-tool/' },
                  { label: 'Merge PDF', path: '/pdf-merger/' },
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
// 6. PDF TO POWERPOINT (PDF -> PPTX PRESENTATION)
// ============================================================================
export function PdfToPptTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [slideRatio, setSlideRatio] = useState<'16x9' | '4x3'>('16x9');
  const [renderScale, setRenderScale] = useState<number>(1.8);
  const [includeSpeakerNotes, setIncludeSpeakerNotes] = useState(true);
  const [converting, setConverting] = useState(false);
  const convertBusyRef = useRef(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [pptxBlob, setPptxBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-to-ppt/');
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
    setPptxBlob(null);
    setThumbnails([]);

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
      setError('Could not read this PDF. It may be corrupted or encrypted.');
    } finally {
      await loadingTask?.destroy();
    }
  };

  const handleConvert = async () => {
    if (convertBusyRef.current || converting || !file || !pdfData) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-to-ppt', (msg) => showToast(msg, 'info'));
    setConverting(true);
    setError(null);
    setPptxBlob(null);

    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    try {
      loadingTask = pdfjsLib.getDocument({ data: pdfData.slice() });
      const pdf = await loadingTask.promise;
      const total = Math.min(pdf.numPages, 150);
      const pptx = new PptxGenJS();
      pptx.layout = slideRatio === '16x9' ? 'LAYOUT_16x9' : 'LAYOUT_4x3';
      pptx.title = sanitizeBaseName(file.name);
      pptx.author = 'Toolixoo PDF to PowerPoint';

      const slideW = 10;
      const slideH = slideRatio === '16x9' ? 5.625 : 7.5;
      const thumbs: string[] = [];

      for (let p = 1; p <= total; p++) {
        setProgress({ current: p, total });
        const page = await pdf.getPage(p);
        const baseVp = page.getViewport({ scale: 1 });
        const clampedScale = safeRenderScale(baseVp.width, baseVp.height, renderScale);
        const viewport = page.getViewport({ scale: clampedScale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        if (thumbs.length < 8) thumbs.push(dataUrl);

        const imgAspect = canvas.width / canvas.height;
        const slideAspect = slideW / slideH;
        let w = slideW;
        let h = slideH;
        let x = 0;
        let y = 0;

        if (imgAspect > slideAspect) {
          w = slideW;
          h = slideW / imgAspect;
          y = (slideH - h) / 2;
        } else {
          h = slideH;
          w = slideH * imgAspect;
          x = (slideW - w) / 2;
        }

        const slide = pptx.addSlide();
        slide.background = { color: 'FFFFFF' };
        slide.addImage({ data: dataUrl, x, y, w, h });

        if (includeSpeakerNotes) {
          const textContent = await page.getTextContent();
          const noteText = extractSmartPdfText(textContent.items);
          if (noteText) slide.addNotes(noteText);
        }
      }

      setThumbnails(thumbs);
      const out = (await pptx.write({ outputType: 'blob' })) as Blob;
      setPptxBlob(out);
      showToast(
        pdf.numPages > 150
          ? `Built first 150 of ${pdf.numPages} slides (browser limit)`
          : `Built ${total}-slide PowerPoint (.pptx) deck`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF to PowerPoint conversion failed.');
    } finally {
      await loadingTask?.destroy();
      convertBusyRef.current = false;
      setConverting(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        label="Drop a PDF file here or click to convert to PowerPoint (.pptx)"
        hint="Turns every PDF page into a crisp HD PowerPoint slide with smartly formatted Speaker Notes"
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
              <Presentation className="h-5 w-5 shrink-0 text-orange-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F172A]">{file.name}</p>
                <p className="text-xs text-[#64748B]">
                  {formatBytes(file.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}
                  {pageCount > 150 ? ' (first 150 pages exported)' : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPdfData(null);
                setPptxBlob(null);
                setThumbnails([]);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change PDF
            </button>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Slide Aspect Ratio</label>
              <select
                value={slideRatio}
                onChange={(e) => {
                  setSlideRatio(e.target.value as '16x9' | '4x3');
                  setPptxBlob(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="16x9">16:9 Widescreen (Modern)</option>
                <option value="4x3">4:3 Standard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">Slide Clarity</label>
              <select
                value={renderScale}
                onChange={(e) => {
                  setRenderScale(Number(e.target.value));
                  setPptxBlob(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={1.3}>Standard (Smaller .pptx)</option>
                <option value={1.8}>High Definition (Recommended)</option>
                <option value={2.4}>Ultra Sharp (Best for charts)</option>
              </select>
            </div>
            <div className="flex items-center pt-4 sm:pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSpeakerNotes}
                  onChange={(e) => setIncludeSpeakerNotes(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
                Copy PDF text into Speaker Notes
              </label>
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
                  Building slide {progress ? `${progress.current}/${progress.total}` : '...'}
                </>
              ) : (
                <>
                  <Presentation className="h-4 w-4" aria-hidden="true" />
                  Convert PDF to PowerPoint
                </>
              )}
            </button>

            {pptxBlob && (
              <button
                type="button"
                onClick={() => downloadBlob(pptxBlob, `${sanitizeBaseName(file.name)}.pptx`)}
                className="btn-secondary border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download .PPTX ({formatBytes(pptxBlob.size)})
              </button>
            )}
          </div>

          {thumbnails.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {thumbnails.map((src, i) => (
                <div key={i} className="overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
                  <img src={src} alt={`Slide ${i + 1}`} className="aspect-video w-full rounded object-contain bg-slate-50" />
                  <p className="mt-1 text-center font-mono text-[10px] font-semibold text-[#64748B]">Slide {i + 1}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 7. PDF TO PNG (LOSSLESS HD PNG + ZIP EXPORT)
// ============================================================================
interface RenderedPngPage {
  pageNumber: number;
  filename: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export function PdfToPngTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [scale, setScale] = useState<number>(2);
  const [rangeText, setRangeText] = useState('');
  const [pages, setPages] = useState<RenderedPngPage[]>([]);
  const [rendering, setRendering] = useState(false);
  const convertBusyRef = useRef(false);
  const [zipping, setZipping] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      pages.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [pages]);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-to-png/');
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
    setPages((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url));
      return [];
    });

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
      setRangeText(doc.numPages === 1 ? '1' : `1-${Math.min(doc.numPages, 20)}`);
    } catch {
      setError('Could not open this PDF. It may be corrupted or password-protected.');
    } finally {
      await loadingTask?.destroy();
    }
  };

  const parsePages = (): number[] | null => {
    if (!rangeText.trim()) return Array.from({ length: pageCount }, (_, i) => i + 1);
    const set = new Set<number>();
    const parts = rangeText.split(',').map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      if (/^\d+$/.test(part)) {
        const n = Number(part);
        if (n < 1 || n > pageCount) {
          setError(`Page ${n} is out of range (1–${pageCount}).`);
          return null;
        }
        set.add(n);
      } else if (/^\d+\s*-\s*\d+$/.test(part)) {
        const [a, b] = part.split('-').map((v) => Number(v.trim()));
        if (a < 1 || b > pageCount || a > b) {
          setError(`Invalid range "${part}". Valid pages: 1–${pageCount}.`);
          return null;
        }
        for (let i = a; i <= b; i++) set.add(i);
      } else {
        setError(`Invalid page range "${part}". Example: 1, 3-5.`);
        return null;
      }
    }
    return Array.from(set).sort((a, b) => a - b);
  };

  const handleRender = async () => {
    if (convertBusyRef.current || rendering || !file || !pdfData) return;
    setError(null);
    const selected = parsePages();
    if (!selected || selected.length === 0) return;

    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-to-png', (msg) => showToast(msg, 'info'));
    setRendering(true);
    setPages((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url));
      return [];
    });

    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    try {
      loadingTask = pdfjsLib.getDocument({ data: pdfData.slice() });
      const pdf = await loadingTask.promise;
      const base = sanitizeBaseName(file.name);
      const rendered: RenderedPngPage[] = [];

      for (let idx = 0; idx < selected.length; idx++) {
        const pageNum = selected[idx];
        setProgress({ current: idx + 1, total: selected.length });
        const page = await pdf.getPage(pageNum);
        const baseVp = page.getViewport({ scale: 1 });
        const clampedScale = safeRenderScale(baseVp.width, baseVp.height, scale);
        const viewport = page.getViewport({ scale: clampedScale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const blob = await new Promise<Blob>((res, rej) =>
          canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG encode failed'))), 'image/png')
        );
        rendered.push({
          pageNumber: pageNum,
          filename: `${base}-page-${pageNum}.png`,
          blob,
          url: URL.createObjectURL(blob),
          width: canvas.width,
          height: canvas.height,
        });
      }

      setPages(rendered);
      showToast(`Rendered ${rendered.length} lossless PNG image${rendered.length === 1 ? '' : 's'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF to PNG conversion failed.');
    } finally {
      await loadingTask?.destroy();
      convertBusyRef.current = false;
      setRendering(false);
      setProgress(null);
    }
  };

  const handleDownloadZip = async () => {
    if (!file || pages.length === 0) return;
    setZipping(true);
    setError(null);
    try {
      const zip = new JSZip();
      pages.forEach((p) => zip.file(p.filename, p.blob));
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${sanitizeBaseName(file.name)}-png-pages.zip`);
      showToast('Downloaded PNG ZIP archive');
    } catch {
      setError('Could not bundle PNG pages into a ZIP file.');
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        label="Drop a PDF file here or click to convert pages to lossless PNG"
        hint="Lossless PNG keeps crisp text, diagrams, QR codes, and UI screenshots razor-sharp with zero JPG artifacts"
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
              <FileImage className="h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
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
                setPages([]);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change PDF
            </button>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#334155]">
                Pages to Export (leave blank for all {pageCount} pages)
              </label>
              <input
                type="text"
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                placeholder={`e.g. 1-${pageCount} or 1, 3, 5-8`}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155]">PNG Resolution (DPI Scale)</label>
              <select
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={1.2}>1.2× Standard Web (~90 DPI)</option>
                <option value={2}>2× Crisp HD (~144 DPI · Recommended)</option>
                <option value={3}>3× Print Quality (~216 DPI)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRender}
              disabled={rendering}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              {rendering ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Rendering {progress ? `${progress.current}/${progress.total}` : '...'}
                </>
              ) : (
                <>
                  <FileImage className="h-4 w-4" aria-hidden="true" />
                  Convert PDF to PNG
                </>
              )}
            </button>

            {pages.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={zipping}
                className="btn-secondary border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800 hover:bg-emerald-100"
              >
                {zipping ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Archive className="h-4 w-4" aria-hidden="true" />
                )}
                Download All as ZIP ({pages.length} PNGs)
              </button>
            )}
          </div>

          {pages.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pages.map((p) => (
                <div key={p.pageNumber} className="overflow-hidden rounded-xl border border-slate-200 bg-white p-3">
                  <img
                    src={p.url}
                    alt={`PDF Page ${p.pageNumber}`}
                    className="h-48 w-full rounded-lg border border-slate-100 bg-slate-50 object-contain"
                  />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#0F172A]">Page {p.pageNumber}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {p.width}×{p.height}px · {formatBytes(p.blob.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(p.blob, p.filename)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      PNG
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 8. HTML / MARKDOWN / TEXT TO PDF
// ============================================================================
const STARTER_TEMPLATE = `# Project Proposal & Summary

Prepared locally with Toolixoo HTML & Markdown to PDF converter.

## Key Deliverables
- Zero-upload browser PDF generation with crisp selectable text
- Clean headings, bullet lists, and smart-sized structured tables
- Instant A4, US Letter, Legal, or A3 pagination with page numbers

## Milestone Schedule
| Phase | Deliverable | Timeline |
| --- | --- | --- |
| Phase 1 | Architecture & Wireframes | Week 1 |
| Phase 2 | Implementation & QA | Week 2–3 |
| Phase 3 | Launch & Handover | Week 4 |

---

Edit this text, paste raw HTML, or drop an .html / .md / .txt file above to export your PDF immediately.`;

export function HtmlToPdfTool() {
  const { showToast } = useToast();
  const [sourceMode, setSourceMode] = useState<'markdown' | 'html'>('markdown');
  const [content, setContent] = useState<string>(STARTER_TEMPLATE);
  const [docName, setDocName] = useState('document');
  const [pageSize, setPageSize] = useState<DocPageSize>('a4');
  const [orientation, setOrientation] = useState<DocOrientation>('portrait');
  const [margins, setMargins] = useState<DocMarginPreset>('normal');
  const [wideTableMode, setWideTableMode] = useState<'auto' | 'fit' | 'split'>('auto');
  const [fontSize, setFontSize] = useState<number>(11);
  const [showPageNumbers, setShowPageNumbers] = useState(true);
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

    if (picked.size > MAX_PDF_BYTES) {
      setError(`File exceeds the ${formatBytes(MAX_PDF_BYTES)} browser limit.`);
      return;
    }

    const text = await picked.text();
    const lower = picked.name.toLowerCase();
    const isHtmlExt = lower.endsWith('.html') || lower.endsWith('.htm');
    const looksHtmlDoc =
      isHtmlExt ||
      (!lower.endsWith('.md') &&
        !lower.endsWith('.markdown') &&
        /(<!doctype html|<html[\s>]|<body[\s>]|<\/(div|p|h[1-6]|table|ul|ol)>)/i.test(text));
    setSourceMode(looksHtmlDoc ? 'html' : 'markdown');
    setContent(text);
    setDocName(sanitizeBaseName(picked.name));
    showToast(`Loaded ${picked.name}`);
  };

  const previewBlocks = useMemo(() => {
    if (!content.trim()) return [];
    return sourceMode === 'html' ? htmlToDocBlocks(content) : markdownToDocBlocks(content);
  }, [content, sourceMode]);

  const handleExport = async () => {
    if (convertBusyRef.current || converting) return;
    if (previewBlocks.length === 0) {
      setError('Enter some HTML, Markdown, or text first.');
      return;
    }
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('html-to-pdf', (msg) => showToast(msg, 'info'));
    setConverting(true);
    setError(null);
    try {
      const { bytes, pageCount, usedUnicodeMode } = await buildPdfFromBlocks(previewBlocks, {
        title: docName || 'document',
        pageSize,
        orientation,
        margins,
        fontSize,
        showPageNumbers,
        wideTableMode,
      });
      const blob = toPdfBlob(bytes);
      const filename = `${sanitizeBaseName(docName || 'document')}.pdf`;
      setResult({ blob, filename, pageCount, usedUnicodeMode });
      showToast(`Generated ${pageCount}-page PDF`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      convertBusyRef.current = false;
      setConverting(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".html,.htm,.md,.markdown,.txt,text/html,text/markdown,text/plain"
        label="Drop an .html, .md, or .txt file — or type/paste directly below"
        hint="Converts HTML tags, Markdown headings, lists, and smart-sized tables into a clean multi-page PDF locally"
        onFiles={handleFiles}
      />

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Mode & File Name Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => {
              setSourceMode('markdown');
              setResult(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              sourceMode === 'markdown' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#64748B]'
            }`}
          >
            Markdown / Text
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceMode('html');
              setResult(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              sourceMode === 'html' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#64748B]'
            }`}
          >
            HTML Code
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-[#475569]">Filename:</label>
          <input
            type="text"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
            className="w-40 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-[#0F172A]"
          />
          <span className="font-mono text-xs text-[#64748B]">.pdf</span>
        </div>
      </div>

      {/* Split Editor + Live Preview */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
            {sourceMode === 'html' ? 'HTML Markup Input' : 'Markdown or Plain Text Input'}
          </label>
          <textarea
            rows={13}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setResult(null);
            }}
            placeholder={
              sourceMode === 'html'
                ? '<h1>Invoice #104</h1><p>Client details...</p>'
                : '# Heading\n\nWrite or paste your notes here...'
            }
            className="w-full rounded-xl border border-slate-300 bg-white p-3.5 font-mono text-xs leading-relaxed text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold text-[#334155]">
            Live Formatted Document Preview ({previewBlocks.length} blocks)
          </p>
          <div className="h-[300px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 space-y-2.5 text-sm">
            {previewBlocks.length === 0 ? (
              <p className="text-xs italic text-[#94A3B8]">Start typing or paste HTML/Markdown to preview...</p>
            ) : (
              previewBlocks.map((b, i) => {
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
                    <p key={i} className="pl-4 text-xs text-[#334155]">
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
                          {b.rows.map((r, ri) => (
                            <tr key={ri} className={ri === 0 ? 'bg-blue-50 font-semibold text-[#1E3A8A]' : ''}>
                              {r.map((c, ci) => (
                                <td key={ci} className="border border-slate-200 px-2 py-1 align-top">
                                  {c}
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
                      alt={b.alt || 'Embedded image'}
                      className="max-h-32 rounded border border-slate-200 object-contain"
                    />
                  );
                }
                if (b.type === 'divider') return <hr key={i} className="border-slate-200" />;
                if (b.type === 'paragraph') {
                  return (
                    <p key={i} className="whitespace-pre-line text-xs leading-relaxed text-[#334155]">
                      {b.text}
                    </p>
                  );
                }
                return null;
              })
            )}
          </div>
        </div>
      </div>

      {/* Layout Settings */}
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5">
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
            <option value="legal">US Legal</option>
            <option value="a3">A3 (Wide)</option>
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
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="narrow">Narrow</option>
            <option value="normal">Normal</option>
            <option value="wide">Wide</option>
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
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="auto">Auto Smart Fit</option>
            <option value="fit">Fit All Columns</option>
            <option value="split">Split Columns</option>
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

      <div className="flex flex-wrap items-center justify-between gap-3">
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
          Include footer page numbers
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            disabled={converting}
            className="btn-primary px-6 py-2.5 text-sm"
          >
            {converting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating PDF...
              </>
            ) : (
              <>
                <Code2 className="h-4 w-4" aria-hidden="true" />
                Export as PDF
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
      </div>

      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              Created <strong>{result.filename}</strong> ({result.pageCount} page{result.pageCount === 1 ? '' : 's'} · {formatBytes(result.blob.size)})
              {result.usedUnicodeMode ? ' · Full Unicode/Hindi rendering' : ' · Crisp vector text'}
            </span>
          </div>

          <PdfPreviewStrip blob={result.blob} pageCount={result.pageCount} />

          <NextStepChain
            fromTool="HTML / Text to PDF"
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
  );
}
