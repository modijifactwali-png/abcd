import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

export type DocPageSize = 'a4' | 'letter';
export type DocOrientation = 'portrait' | 'landscape';
export type DocMarginPreset = 'narrow' | 'normal' | 'wide';

export type DocBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string; bold?: boolean; italic?: boolean }
  | { type: 'list-item'; text: string; ordered?: boolean; index?: number }
  | { type: 'table'; rows: string[][] }
  | { type: 'image'; dataUrl: string; alt?: string }
  | { type: 'divider' }
  | { type: 'page-break' };

export interface BuildPdfOptions {
  title?: string;
  pageSize?: DocPageSize;
  orientation?: DocOrientation;
  margins?: DocMarginPreset;
  fontSize?: number;
  showPageNumbers?: boolean;
  renderMode?: 'auto' | 'vector' | 'unicode-canvas';
  showTableGridlines?: boolean;
  zebraRows?: boolean;
}

const PAGE_DIMS: Record<DocPageSize, { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};

const MARGIN_PTS: Record<DocMarginPreset, number> = {
  narrow: 30,
  normal: 48,
  wide: 68,
};

/**
 * Checks whether any text contains characters outside WinAnsi / Latin-1
 * (e.g. Hindi/Devanagari, Arabic, CJK, emojis) that standard PDF fonts cannot encode.
 */
export function hasNonLatinUnicode(blocks: DocBlock[]): boolean {
  const nonWinAnsi = /[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC\u2122\u20B9]/;
  for (const b of blocks) {
    if (b.type === 'heading' || b.type === 'paragraph' || b.type === 'list-item') {
      if (nonWinAnsi.test(b.text)) return true;
    } else if (b.type === 'table') {
      for (const row of b.rows) {
        for (const cell of row) {
          if (nonWinAnsi.test(cell)) return true;
        }
      }
    }
  }
  return false;
}

/**
 * Normalizes punctuation and strips unsupported control chars so StandardFonts
 * in pdf-lib never throw WinAnsi encoding errors.
 */
export function sanitizeWinAnsi(input: string): string {
  return input
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, '    ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converts HTML (from Mammoth DOCX, user HTML, or Markdown) into structured DocBlocks
 * using browser DOMParser (safe — does not execute scripts or touch live DOM).
 */
export function htmlToDocBlocks(html: string): DocBlock[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: DocBlock[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) {
        blocks.push({ type: 'paragraph', text: txt });
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'head') {
      return;
    }

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        const level: 1 | 2 | 3 = tag === 'h1' ? 1 : tag === 'h2' ? 2 : 3;
        blocks.push({ type: 'heading', level, text });
      }
      return;
    }

    if (tag === 'hr') {
      blocks.push({ type: 'divider' });
      return;
    }

    if (tag === 'img') {
      const src = el.getAttribute('src') || '';
      if (src.startsWith('data:image/')) {
        blocks.push({ type: 'image', dataUrl: src, alt: el.getAttribute('alt') || undefined });
      }
      return;
    }

    if (tag === 'table') {
      const rows: string[][] = [];
      const trs = el.querySelectorAll('tr');
      trs.forEach((tr) => {
        const cells: string[] = [];
        tr.querySelectorAll('th, td').forEach((cell) => {
          cells.push((cell.textContent || '').replace(/\s+/g, ' ').trim());
        });
        if (cells.length > 0 && cells.some((c) => c.length > 0)) {
          rows.push(cells);
        }
      });
      if (rows.length > 0) {
        blocks.push({ type: 'table', rows });
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const ordered = tag === 'ol';
      let idx = 1;
      Array.from(el.children).forEach((child) => {
        if (child.tagName.toLowerCase() === 'li') {
          const text = (child.textContent || '').replace(/\s+/g, ' ').trim();
          if (text) {
            blocks.push({ type: 'list-item', text, ordered, index: idx++ });
          }
        }
      });
      return;
    }

    if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
      // Extract embedded images inside paragraphs first
      const imgs = el.querySelectorAll('img');
      imgs.forEach((img) => {
        const src = img.getAttribute('src') || '';
        if (src.startsWith('data:image/')) {
          blocks.push({ type: 'image', dataUrl: src, alt: img.getAttribute('alt') || undefined });
        }
      });
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        const onlyBold = el.children.length === 1 && ['strong', 'b'].includes(el.children[0].tagName.toLowerCase());
        const onlyItalic = el.children.length === 1 && ['em', 'i'].includes(el.children[0].tagName.toLowerCase());
        blocks.push({ type: 'paragraph', text, bold: onlyBold, italic: onlyItalic });
      }
      return;
    }

    // Recurse for containers (div, section, article, body, main, etc.)
    Array.from(el.childNodes).forEach(walk);
  };

  Array.from(doc.body.childNodes).forEach(walk);
  return blocks;
}

/**
 * Converts Markdown or plain text cleanly into structured DocBlocks.
 */
export function markdownToDocBlocks(input: string): DocBlock[] {
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  const blocks: DocBlock[] = [];
  let tableBuffer: string[][] = [];
  let paraBuffer: string[] = [];

  const flushPara = () => {
    if (paraBuffer.length > 0) {
      const joined = paraBuffer.join(' ').trim();
      if (joined) blocks.push({ type: 'paragraph', text: joined });
      paraBuffer = [];
    }
  };

  const flushTable = () => {
    if (tableBuffer.length > 0) {
      blocks.push({ type: 'table', rows: tableBuffer });
      tableBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushPara();
      flushTable();
      continue;
    }

    // Markdown table row
    if (line.startsWith('|') && line.endsWith('|')) {
      flushPara();
      // Skip separator row like |---|---|
      if (/^\|[\s:-]+\|$/.test(line.replace(/\|/g, '|'))) {
        const cells = line.slice(1, -1).split('|').map((c) => c.trim());
        if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      }
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim().replace(/\*\*([^*]+)\*\*/g, '$1'));
      tableBuffer.push(cells);
      continue;
    } else {
      flushTable();
    }

    if (/^---+$/.test(line) || /^\*\*\*+$/.test(line)) {
      flushPara();
      blocks.push({ type: 'divider' });
      continue;
    }

    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      flushPara();
      const level = Math.min(3, hMatch[1].length) as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        text: hMatch[2].replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1'),
      });
      continue;
    }

    const ulMatch = line.match(/^[-*+]\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      blocks.push({
        type: 'list-item',
        ordered: false,
        text: ulMatch[1].replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1'),
      });
      continue;
    }

    const olMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (olMatch) {
      flushPara();
      blocks.push({
        type: 'list-item',
        ordered: true,
        index: Number(olMatch[1]),
        text: olMatch[2].replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1'),
      });
      continue;
    }

    paraBuffer.push(line.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1'));
  }

  flushPara();
  flushTable();
  return blocks;
}

/**
 * Strips basic RTF control sequences into clean readable text paragraphs.
 */
export function extractTextFromRtf(rtf: string): string {
  return rtf
    .replace(/\{\\[^{}]*\}/g, ' ')
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, '    ')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Best-effort readable text extractor for legacy binary .doc files or HTML-saved .doc files.
 */
export async function extractBlocksFromLegacyDoc(file: File): Promise<DocBlock[]> {
  const buf = await file.arrayBuffer();
  const textUtf8 = new TextDecoder('utf-8', { fatal: false }).decode(buf);

  // Many .doc files exported by web apps are actually HTML or RTF with a .doc extension
  if (/<html[\s>]|<body[\s>]|<p[\s>]|<table[\s>]/i.test(textUtf8.slice(0, 4096))) {
    const parsed = htmlToDocBlocks(textUtf8);
    if (parsed.length > 0) return parsed;
  }
  if (textUtf8.trimStart().startsWith('{\\rtf')) {
    return markdownToDocBlocks(extractTextFromRtf(textUtf8));
  }

  // Binary OLE2 .doc: extract UTF-16LE / ASCII runs of printable document text
  const bytes = new Uint8Array(buf);
  const chunks: string[] = [];
  let current = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if ((b >= 32 && b <= 126) || b === 10 || b === 13 || b === 9) {
      current += String.fromCharCode(b);
    } else {
      if (current.trim().length >= 12 && /[a-zA-Z]{3,}/.test(current)) {
        // Filter out common OLE stream metadata headers
        if (!/Root Entry|WordDocument|SummaryInformation|Microsoft|Times New Roman|Calibri|Cambria|Normal\.dot/i.test(current)) {
          chunks.push(current.trim());
        }
      }
      current = '';
    }
  }
  if (current.trim().length >= 12) chunks.push(current.trim());

  const combined = chunks.join('\n\n').trim();
  if (!combined) {
    throw new Error(
      'This legacy binary .doc file uses a proprietary Word 97-2003 stream. Please re-save it as .docx in Word/Google Docs for full formatting fidelity.'
    );
  }
  return markdownToDocBlocks(combined);
}

function wrapVectorLine(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = sanitizeWinAnsi(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break super-long unbroken token (URL / code) if needed
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let slice = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(slice + ch, fontSize) > maxWidth && slice) {
            lines.push(slice);
            slice = ch;
          } else {
            slice += ch;
          }
        }
        current = slice;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function dataUrlToPngOrJpgBytes(
  dataUrl: string
): Promise<{ kind: 'png' | 'jpg'; bytes: Uint8Array } | null> {
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = dataUrl;
    });
    const canvas = document.createElement('canvas');
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
    if (!blob) return null;
    return { kind: 'jpg', bytes: new Uint8Array(await blob.arrayBuffer()) };
  } catch {
    return null;
  }
}

/**
 * High-DPI Canvas-to-PDF fallback renderer that supports FULL Unicode
 * (Hindi/Devanagari, emojis, Rupee ₹, Arabic, CJK) with crisp multi-page layout.
 */
async function buildUnicodeCanvasPdf(
  blocks: DocBlock[],
  pageW: number,
  pageH: number,
  margin: number,
  baseFontSize: number,
  showPageNumbers: boolean,
  showTableGridlines: boolean,
  zebraRows: boolean
): Promise<Uint8Array> {
  const dpiScale = 2; // crisp 144 DPI
  const cw = Math.round(pageW * dpiScale);
  const ch = Math.round(pageH * dpiScale);
  const m = margin * dpiScale;
  const contentW = cw - m * 2;
  const bottomLimit = ch - m - (showPageNumbers ? 24 * dpiScale : 0);

  const canvases: HTMLCanvasElement[] = [];

  const createPage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cw, ch);
    canvases.push(canvas);
    return ctx;
  };

  let ctx = createPage();
  let y = m;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit && y > m + 10) {
      ctx = createPage();
      y = m;
    }
  };

  const wrapCanvasText = (text: string, maxW: number): string[] => {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  for (const block of blocks) {
    if (block.type === 'page-break') {
      ctx = createPage();
      y = m;
      continue;
    }

    if (block.type === 'divider') {
      ensureSpace(18 * dpiScale);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.2 * dpiScale;
      ctx.beginPath();
      ctx.moveTo(m, y + 6 * dpiScale);
      ctx.lineTo(cw - m, y + 6 * dpiScale);
      ctx.stroke();
      y += 16 * dpiScale;
      continue;
    }

    if (block.type === 'heading') {
      const size = (block.level === 1 ? baseFontSize * 1.75 : block.level === 2 ? baseFontSize * 1.38 : baseFontSize * 1.15) * dpiScale;
      const lineH = size * 1.32;
      ctx.font = `700 ${size}px "Plus Jakarta Sans", system-ui, -apple-system, "Noto Sans Devanagari", sans-serif`;
      const lines = wrapCanvasText(block.text, contentW);
      ensureSpace(lines.length * lineH + 14 * dpiScale);
      y += (block.level === 1 ? 8 : 6) * dpiScale;
      ctx.fillStyle = '#0F172A';
      for (const line of lines) {
        ctx.fillText(line, m, y + size);
        y += lineH;
      }
      y += 6 * dpiScale;
      continue;
    }

    if (block.type === 'paragraph' || block.type === 'list-item') {
      const size = baseFontSize * dpiScale;
      const lineH = size * 1.48;
      const weight = block.type === 'paragraph' && block.bold ? '700' : '400';
      const style = block.type === 'paragraph' && block.italic ? 'italic' : 'normal';
      ctx.font = `${style} ${weight} ${size}px "Plus Jakarta Sans", system-ui, -apple-system, "Noto Sans Devanagari", sans-serif`;
      const indent = block.type === 'list-item' ? 16 * dpiScale : 0;
      const prefix =
        block.type === 'list-item'
          ? block.ordered
            ? `${block.index ?? 1}. `
            : '• '
          : '';
      const lines = wrapCanvasText(`${prefix}${block.text}`, contentW - indent);
      ctx.fillStyle = '#1E293B';
      for (const line of lines) {
        ensureSpace(lineH);
        ctx.fillText(line, m + indent, y + size);
        y += lineH;
      }
      y += (block.type === 'list-item' ? 4 : 8) * dpiScale;
      continue;
    }

    if (block.type === 'image') {
      try {
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error('img'));
          img.src = block.dataUrl;
        });
        const maxH = (bottomLimit - m) * 0.72;
        const scale = Math.min(contentW / img.width, maxH / img.height, 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ensureSpace(drawH + 12 * dpiScale);
        ctx.drawImage(img, m, y, drawW, drawH);
        y += drawH + 12 * dpiScale;
      } catch {
        // skip unreadable image
      }
      continue;
    }

    if (block.type === 'table' && block.rows.length > 0) {
      const colCount = Math.max(...block.rows.map((r) => r.length), 1);
      const colW = contentW / colCount;
      const cellPad = 5 * dpiScale;
      const tSize = Math.max(7.5, Math.min(baseFontSize - 1, colCount > 7 ? 7.5 : 9.5)) * dpiScale;
      const lineH = tSize * 1.35;

      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx];
        const isHeader = rIdx === 0;
        ctx.font = `${isHeader ? '700' : '400'} ${tSize}px "Plus Jakarta Sans", system-ui, -apple-system, "Noto Sans Devanagari", sans-serif`;

        const wrappedCells = Array.from({ length: colCount }, (_, cIdx) =>
          wrapCanvasText(row[cIdx] ?? '', Math.max(20, colW - cellPad * 2))
        );
        const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
        const rowH = maxLines * lineH + cellPad * 2;

        ensureSpace(rowH);

        if (isHeader) {
          ctx.fillStyle = '#EFF6FF';
          ctx.fillRect(m, y, contentW, rowH);
        } else if (zebraRows && rIdx % 2 === 0) {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(m, y, contentW, rowH);
        }

        if (showTableGridlines) {
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 0.8 * dpiScale;
          ctx.strokeRect(m, y, contentW, rowH);
        }

        ctx.fillStyle = isHeader ? '#1E3A8A' : '#1E293B';
        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const cx = m + cIdx * colW;
          if (showTableGridlines && cIdx > 0) {
            ctx.beginPath();
            ctx.moveTo(cx, y);
            ctx.lineTo(cx, y + rowH);
            ctx.stroke();
          }
          const lines = wrappedCells[cIdx];
          lines.forEach((line, lIdx) => {
            ctx.fillText(line, cx + cellPad, y + cellPad + tSize + lIdx * lineH);
          });
        }
        y += rowH;
      }
      y += 10 * dpiScale;
    }
  }

  // Stamp page numbers
  if (showPageNumbers) {
    canvases.forEach((c, idx) => {
      const cCtx = c.getContext('2d')!;
      cCtx.font = `500 ${9 * dpiScale}px system-ui, sans-serif`;
      cCtx.fillStyle = '#64748B';
      const label = `Page ${idx + 1} of ${canvases.length}`;
      const tw = cCtx.measureText(label).width;
      cCtx.fillText(label, (cw - tw) / 2, ch - m * 0.45);
    });
  }

  const pdfDoc = await PDFDocument.create();
  for (const canvas of canvases) {
    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Canvas encode failed'))), 'image/jpeg', 0.92)
    );
    const jpgBytes = new Uint8Array(await blob.arrayBuffer());
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
  }
  return pdfDoc.save();
}

/**
 * Builds a clean multi-page PDF from structured DocBlocks.
 * Uses crisp selectable vector text for Latin scripts and automatically falls back
 * to high-DPI full-Unicode canvas rendering when Devanagari/Hindi/CJK/Emoji scripts are present.
 */
export async function buildPdfFromBlocks(
  blocks: DocBlock[],
  options: BuildPdfOptions = {}
): Promise<{ bytes: Uint8Array; pageCount: number; usedUnicodeMode: boolean }> {
  const {
    title,
    pageSize = 'a4',
    orientation = 'portrait',
    margins = 'normal',
    fontSize = 11,
    showPageNumbers = true,
    renderMode = 'auto',
    showTableGridlines = true,
    zebraRows = true,
  } = options;

  const base = PAGE_DIMS[pageSize];
  const pageW = orientation === 'landscape' ? base.h : base.w;
  const pageH = orientation === 'landscape' ? base.w : base.h;
  const margin = MARGIN_PTS[margins];

  const needUnicode = renderMode === 'unicode-canvas' || (renderMode === 'auto' && hasNonLatinUnicode(blocks));
  if (needUnicode) {
    const bytes = await buildUnicodeCanvasPdf(
      blocks,
      pageW,
      pageH,
      margin,
      fontSize,
      showPageNumbers,
      showTableGridlines,
      zebraRows
    );
    const loaded = await PDFDocument.load(bytes);
    return { bytes, pageCount: loaded.getPageCount(), usedUnicodeMode: true };
  }

  // Vector selectable text PDF via pdf-lib
  const pdfDoc = await PDFDocument.create();
  if (title) pdfDoc.setTitle(sanitizeWinAnsi(title));
  pdfDoc.setCreator('Toolixoo');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const contentW = pageW - margin * 2;
  const bottomLimit = margin + (showPageNumbers ? 22 : 0);

  let page: PDFPage = pdfDoc.addPage([pageW, pageH]);
  let y = pageH - margin;

  const newPage = () => {
    page = pdfDoc.addPage([pageW, pageH]);
    y = pageH - margin;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < bottomLimit && y < pageH - margin - 5) {
      newPage();
    }
  };

  for (const block of blocks) {
    if (block.type === 'page-break') {
      newPage();
      continue;
    }

    if (block.type === 'divider') {
      ensureSpace(16);
      page.drawLine({
        start: { x: margin, y: y - 6 },
        end: { x: pageW - margin, y: y - 6 },
        thickness: 0.75,
        color: rgb(0.8, 0.84, 0.88),
      });
      y -= 16;
      continue;
    }

    if (block.type === 'heading') {
      const size = block.level === 1 ? fontSize * 1.7 : block.level === 2 ? fontSize * 1.35 : fontSize * 1.15;
      const lineH = size * 1.32;
      const lines = wrapVectorLine(block.text, fontBold, size, contentW);
      ensureSpace(lines.length * lineH + 12);
      y -= block.level === 1 ? 8 : 5;
      for (const line of lines) {
        page.drawText(line, {
          x: margin,
          y: y - size,
          size,
          font: fontBold,
          color: rgb(0.06, 0.09, 0.16),
        });
        y -= lineH;
      }
      y -= 6;
      continue;
    }

    if (block.type === 'paragraph' || block.type === 'list-item') {
      const font =
        block.type === 'paragraph' && block.bold
          ? fontBold
          : block.type === 'paragraph' && block.italic
            ? fontItalic
            : fontRegular;
      const lineH = fontSize * 1.48;
      const indent = block.type === 'list-item' ? 14 : 0;
      const prefix =
        block.type === 'list-item'
          ? block.ordered
            ? `${block.index ?? 1}. `
            : '- '
          : '';
      const lines = wrapVectorLine(`${prefix}${block.text}`, font, fontSize, contentW - indent);
      for (const line of lines) {
        ensureSpace(lineH);
        page.drawText(line, {
          x: margin + indent,
          y: y - fontSize,
          size: fontSize,
          font,
          color: rgb(0.12, 0.16, 0.23),
        });
        y -= lineH;
      }
      y -= block.type === 'list-item' ? 4 : 8;
      continue;
    }

    if (block.type === 'image') {
      const imgData = await dataUrlToPngOrJpgBytes(block.dataUrl);
      if (!imgData) continue;
      const embedded =
        imgData.kind === 'png'
          ? await pdfDoc.embedPng(imgData.bytes)
          : await pdfDoc.embedJpg(imgData.bytes);
      const maxH = (pageH - margin * 2) * 0.72;
      const scale = Math.min(contentW / embedded.width, maxH / embedded.height, 1);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      ensureSpace(drawH + 10);
      page.drawImage(embedded, {
        x: margin,
        y: y - drawH,
        width: drawW,
        height: drawH,
      });
      y -= drawH + 12;
      continue;
    }

    if (block.type === 'table' && block.rows.length > 0) {
      const colCount = Math.max(...block.rows.map((r) => r.length), 1);
      const colW = contentW / colCount;
      const cellPad = 5;
      const tSize = Math.max(7.2, Math.min(fontSize - 1, colCount > 8 ? 7.2 : colCount > 5 ? 8.5 : 9.5));
      const lineH = tSize * 1.35;

      const drawRow = (row: string[], isHeader: boolean, zebra: boolean) => {
        const font = isHeader ? fontBold : fontRegular;
        const wrapped = Array.from({ length: colCount }, (_, cIdx) =>
          wrapVectorLine(row[cIdx] ?? '', font, tSize, Math.max(16, colW - cellPad * 2))
        );
        const maxLines = Math.max(1, ...wrapped.map((l) => l.length));
        const rowH = maxLines * lineH + cellPad * 2;

        if (y - rowH < bottomLimit && y < pageH - margin - 5) {
          newPage();
          // Repeat table header on new page for multi-page spreadsheets
          if (!isHeader && block.rows.length > 1) {
            drawRow(block.rows[0], true, false);
          }
        }

        if (isHeader) {
          page.drawRectangle({
            x: margin,
            y: y - rowH,
            width: contentW,
            height: rowH,
            color: rgb(0.93, 0.96, 1),
          });
        } else if (zebra) {
          page.drawRectangle({
            x: margin,
            y: y - rowH,
            width: contentW,
            height: rowH,
            color: rgb(0.97, 0.98, 0.99),
          });
        }

        if (showTableGridlines) {
          page.drawRectangle({
            x: margin,
            y: y - rowH,
            width: contentW,
            height: rowH,
            borderColor: rgb(0.8, 0.84, 0.88),
            borderWidth: 0.5,
          });
        }

        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const cx = margin + cIdx * colW;
          if (showTableGridlines && cIdx > 0) {
            page.drawLine({
              start: { x: cx, y },
              end: { x: cx, y: y - rowH },
              thickness: 0.5,
              color: rgb(0.8, 0.84, 0.88),
            });
          }
          const lines = wrapped[cIdx];
          lines.forEach((line, lIdx) => {
            page.drawText(line, {
              x: cx + cellPad,
              y: y - cellPad - tSize - lIdx * lineH,
              size: tSize,
              font,
              color: isHeader ? rgb(0.11, 0.23, 0.54) : rgb(0.12, 0.16, 0.23),
            });
          });
        }

        y -= rowH;
      };

      block.rows.forEach((row, rIdx) => {
        drawRow(row, rIdx === 0, zebraRows && rIdx > 0 && rIdx % 2 === 0);
      });
      y -= 10;
    }
  }

  // Stamp page numbers
  const pages = pdfDoc.getPages();
  if (showPageNumbers) {
    pages.forEach((p, idx) => {
      const label = `Page ${idx + 1} of ${pages.length}`;
      const tw = fontRegular.widthOfTextAtSize(label, 9);
      p.drawText(label, {
        x: (pageW - tw) / 2,
        y: Math.max(14, margin * 0.45),
        size: 9,
        font: fontRegular,
        color: rgb(0.4, 0.45, 0.54),
      });
    });
  }

  const bytes = await pdfDoc.save();
  return { bytes, pageCount: pages.length, usedUnicodeMode: false };
}
