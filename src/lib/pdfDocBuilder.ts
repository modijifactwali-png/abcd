import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

export type DocPageSize = 'a4' | 'letter' | 'legal' | 'a3';
export type DocOrientation = 'portrait' | 'landscape';
export type DocMarginPreset = 'narrow' | 'normal' | 'wide';

export type TableCellSegment =
  | { type: 'text'; text: string }
  | { type: 'subtable'; rows: string[][] };

export type DocBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string; bold?: boolean; italic?: boolean }
  | { type: 'list-item'; text: string; ordered?: boolean; index?: number }
  | {
      type: 'table';
      rows: string[][];
      columnWidths?: number[];
      /** Optional rich cell contents (keyed by "rowIdx,colIdx") preserving nested tables inside cells. */
      richCells?: Record<string, TableCellSegment[]>;
    }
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
  /** Keep all table columns on one page width by auto-scaling font, or split wide tables horizontally into readable column bands. */
  wideTableMode?: 'auto' | 'fit' | 'split';
  /** Repeat first row as header across page breaks. Defaults to true. */
  repeatTableHeader?: boolean;
}

const PAGE_DIMS: Record<DocPageSize, { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
  legal: { w: 612, h: 1008 },
  a3: { w: 841.89, h: 1190.55 },
};

const MARGIN_PTS: Record<DocMarginPreset, number> = {
  narrow: 28,
  normal: 44,
  wide: 64,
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
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/[^\S\n]+/g, ' ')
    .trim();
}

/**
 * Cleans a 2D spreadsheet/table matrix by:
 *  - Normalizing cell values & stripping NBSP / zero-width chars
 *  - Dropping completely blank rows
 *  - Removing trailing completely-empty phantom columns AND interior completely-empty columns
 *    (which commonly appear in Excel/Google Sheets exports with stray formatting and crush real columns into 2-char slivers)
 *  - Padding ragged rows to uniform column count
 */
export function cleanTableRows(rawRows: unknown[][], opts?: { keepInteriorEmpty?: boolean }): string[][] {
  const normalized = rawRows
    .map((r) =>
      Array.isArray(r)
        ? r.map((c) => {
            if (c == null) return '';
            return String(c)
              .replace(/[\u200B-\u200D\uFEFF]/g, '')
              .replace(/\u00A0/g, ' ')
              .replace(/\r\n/g, '\n')
              .replace(/\r/g, '\n')
              .split('\n')
              .map((line) => line.trim())
              .join('\n')
              .trim();
          })
        : []
    )
    .filter((r) => r.some((c) => c.length > 0));

  if (normalized.length === 0) return [];

  const maxCols = Math.max(...normalized.map((r) => r.length), 0);
  if (maxCols === 0) return [];

  // Determine which column indices actually have at least one non-empty cell
  const activeColIndices: number[] = [];
  if (opts?.keepInteriorEmpty) {
    let lastNonEmpty = -1;
    for (let c = 0; c < maxCols; c++) {
      if (normalized.some((r) => (r[c] ?? '').length > 0)) {
        lastNonEmpty = c;
      }
    }
    for (let c = 0; c <= lastNonEmpty; c++) {
      activeColIndices.push(c);
    }
  } else {
    for (let c = 0; c < maxCols; c++) {
      if (normalized.some((r) => (r[c] ?? '').length > 0)) {
        activeColIndices.push(c);
      }
    }
  }

  if (activeColIndices.length === 0) return [];

  return normalized.map((r) => activeColIndices.map((c) => r[c] ?? ''));
}

/**
 * Checks if a column looks predominantly numeric (currency, scores, IDs, percentages, dates)
 * so we can size it cleanly and right-align values where appropriate.
 */
function isNumericText(val: string): boolean {
  const s = val.trim();
  if (!s) return false;
  return /^[+-]?(?:[$€£¥₹]|Rs\.?\s*)?[\d,]+(?:\.\d+)?%?(?:\s*\/\s*\d+)?$/.test(s);
}

/**
 * Computes content-aware proportional column widths so short columns like "Q.No" / "Marks"
 * stay snug while long columns like "Question" / "Description" receive the lion's share of width.
 */
export function computeTableColumnWidths(
  rows: string[][],
  totalWidth: number,
  colCount: number,
  fontSizePts: number,
  cellPadPts: number
): number[] {
  if (colCount <= 0) return [];
  if (colCount === 1) return [totalWidth];

  const charW = fontSizePts * 0.52;
  const sampleRows = rows.slice(0, 200);
  const minWidths: number[] = [];
  const naturalWeights: number[] = [];

  for (let c = 0; c < colCount; c++) {
    const header = (sampleRows[0]?.[c] ?? '').trim();
    const headerLen = Math.min(header.length, 32);

    // Measure longest token in header so headers like "Marks", "Q.No", "Amount" don't snap mid-word when possible
    const headerLongestWord = Math.max(
      1,
      ...header.split(/[\s/\-_]+/).map((w) => Math.min(w.length, 14))
    );

    const lengths: number[] = [];
    let bodyLongestWord = 1;
    for (let r = 1; r < sampleRows.length; r++) {
      const val = (sampleRows[r]?.[c] ?? '').trim();
      if (!val) continue;
      // Longest single line inside multi-line cell
      const lineLen = Math.max(...val.split('\n').map((l) => l.length), 0);
      lengths.push(lineLen);
      for (const tok of val.split(/[\s/\-_]+/)) {
        if (tok.length > bodyLongestWord) bodyLongestWord = tok.length;
      }
    }
    lengths.sort((a, b) => a - b);

    const p90 = lengths.length > 0 ? lengths[Math.floor((lengths.length - 1) * 0.9)] : 0;
    const maxLen = lengths.length > 0 ? lengths[lengths.length - 1] : 0;
    const avgLen =
      lengths.length > 0 ? lengths.reduce((sum, n) => sum + n, 0) / lengths.length : 0;

    // Blend header, typical length, and upper percentile so one outlier cell doesn't crush everyone,
    // while genuinely long narrative columns ("Questions", "Notes", "Description") dominate.
    const effectiveChars = Math.max(
      headerLen * 1.15,
      Math.min(maxLen, p90 * 0.8 + avgLen * 0.35 + 2)
    );

    // Minimum readable width based on header word or body token (prevents empty-header option columns from collapsing to 28pt)
    const tokenFloorChars = Math.max(Math.min(headerLongestWord, 12), Math.min(bodyLongestWord, 6));
    const desiredMin = Math.min(
      totalWidth * 0.25,
      Math.max(28, tokenFloorChars * charW + cellPadPts * 2 + 4)
    );
    minWidths.push(desiredMin);

    // Concave curve for very long text keeps option columns crisp beside 200-500 char questions
    const weight =
      effectiveChars <= 10
        ? Math.max(4, effectiveChars * 1.15)
        : effectiveChars <= 28
          ? 11.5 + (effectiveChars - 10) * 1.15
          : 32.2 + Math.pow(effectiveChars - 28, 0.72) * 1.15;

    naturalWeights.push(weight);
  }

  // First try minimum widths; if total exceeds totalWidth, scale minimums proportionally
  const minSum = minWidths.reduce((s, w) => s + w, 0);
  if (minSum >= totalWidth) {
    const scale = totalWidth / minSum;
    return minWidths.map((w) => w * scale);
  }

  // Distribute remaining free space proportionally to (naturalWeight) clamped cleanly
  const idealSum = naturalWeights.reduce((s, w) => s + w, 0) || colCount;
  const rawWidths = naturalWeights.map((w) => (w / idealSum) * totalWidth);

  // Enforce minimums iteratively, redistributing surplus from wider columns
  const widths = rawWidths.map((w, i) => Math.max(w, minWidths[i]));
  for (let iter = 0; iter < 4; iter++) {
    const currentSum = widths.reduce((s, w) => s + w, 0);
    const excess = currentSum - totalWidth;
    if (Math.abs(excess) < 0.5) break;

    if (excess > 0) {
      const shrinkable = widths.map((w, i) => Math.max(0, w - minWidths[i]));
      const shrinkTotal = shrinkable.reduce((s, v) => s + v, 0);
      if (shrinkTotal <= 0) break;
      for (let i = 0; i < colCount; i++) {
        widths[i] -= (shrinkable[i] / shrinkTotal) * excess;
      }
    } else {
      const extra = -excess;
      const wSum = naturalWeights.reduce((s, v) => s + v, 0) || colCount;
      for (let i = 0; i < colCount; i++) {
        widths[i] += (naturalWeights[i] / wSum) * extra;
      }
    }
  }

  // Final cap: allow narrative column up to 86% on 3-4 col tables (e.g. Q.No | Questions | Marks)
  // while keeping 5+ column tables balanced so option columns stay readable.
  if (colCount >= 3) {
    const maxSingle = totalWidth * (colCount >= 5 ? 0.52 : 0.86);
    let surplus = 0;
    const capped = widths.map((w) => {
      if (w > maxSingle) {
        surplus += w - maxSingle;
        return maxSingle;
      }
      return w;
    });
    if (surplus > 0) {
      const receivers = capped.filter((w) => w < maxSingle).length;
      if (receivers > 0) {
        const recSum = capped.reduce((s, w) => (w < maxSingle ? s + w : s), 0) || 1;
        for (let i = 0; i < colCount; i++) {
          if (capped[i] < maxSingle) {
            capped[i] += (capped[i] / recSum) * surplus;
          }
        }
      }
      return capped;
    }
  }

  return widths;
}

/**
 * Splits a very wide table horizontally into column bands (repeating col 0 as row identifier
 * when appropriate) so even a 20-column spreadsheet stays 100% readable in PDF.
 */
function splitTableIntoBands(
  rows: string[][],
  colCount: number,
  contentW: number,
  fontSizePts: number,
  cellPadPts: number,
  wideTableMode: 'auto' | 'fit' | 'split',
  richCells?: Record<string, TableCellSegment[]>
): Array<{
  rows: string[][];
  colWidths: number[];
  bandLabel?: string;
  richCells?: Record<string, TableCellSegment[]>;
}> {
  if (wideTableMode === 'fit' || colCount <= 6) {
    return [
      {
        rows,
        colWidths: computeTableColumnWidths(rows, contentW, colCount, fontSizePts, cellPadPts),
        richCells,
      },
    ];
  }

  // Measure whether all columns fit comfortably without dropping below ~46pt avg
  const singleWidths = computeTableColumnWidths(rows, contentW, colCount, fontSizePts, cellPadPts);
  const narrowCount = singleWidths.filter((w) => w < 38).length;

  if (wideTableMode === 'auto' && colCount <= 10 && narrowCount <= 2) {
    return [{ rows, colWidths: singleWidths, richCells }];
  }

  // Compute desired comfortable widths per column (unconstrained by page width)
  const charW = fontSizePts * 0.52;
  const sampleRows = rows.slice(0, 120);
  const desired = Array.from({ length: colCount }, (_, c) => {
    const header = (sampleRows[0]?.[c] ?? '').trim();
    let maxLen = Math.min(header.length, 28);
    for (let r = 1; r < sampleRows.length; r++) {
      const len = (sampleRows[r]?.[c] ?? '').trim().length;
      if (len > maxLen) maxLen = len;
    }
    const cappedChars = Math.min(44, Math.max(6, maxLen));
    return Math.min(260, Math.max(48, cappedChars * charW + cellPadPts * 2 + 6));
  });

  const maxDataWidth = desired.slice(1).reduce((s, w) => s + w, 0) + desired[0];
  if (wideTableMode === 'auto' && maxDataWidth <= contentW * 1.38) {
    return [{ rows, colWidths: singleWidths, richCells }];
  }

  // Group into horizontal bands keeping column 0 pinned as identifier when reasonable
  const pinFirst = desired[0] <= contentW * 0.28;
  const bands: number[][] = [];
  let current: number[] = pinFirst ? [0] : [];
  let used = pinFirst ? desired[0] : 0;

  for (let c = pinFirst ? 1 : 0; c < colCount; c++) {
    const w = desired[c];
    const minCols = pinFirst ? 2 : 1;
    if (current.length >= minCols && used + w > contentW * 1.05) {
      bands.push(current);
      current = pinFirst ? [0, c] : [c];
      used = (pinFirst ? desired[0] : 0) + w;
    } else {
      current.push(c);
      used += w;
    }
  }
  if (current.length > (pinFirst ? 1 : 0)) {
    bands.push(current);
  }
  if (bands.length <= 1) {
    return [{ rows, colWidths: singleWidths, richCells }];
  }

  return bands.map((colIndices, idx) => {
    const bandRows = rows.map((r) => colIndices.map((ci) => r[ci] ?? ''));
    const bandWidths = computeTableColumnWidths(
      bandRows,
      contentW,
      colIndices.length,
      fontSizePts,
      cellPadPts
    );
    let bandRich: Record<string, TableCellSegment[]> | undefined;
    if (richCells) {
      const colLookup = new Map(colIndices.map((origC, newC) => [origC, newC]));
      for (const [k, segs] of Object.entries(richCells)) {
        const [rs, cs] = k.split(',').map(Number);
        const mappedC = colLookup.get(cs);
        if (mappedC !== undefined) {
          if (!bandRich) bandRich = {};
          bandRich[`${rs},${mappedC}`] = segs;
        }
      }
    }
    const startCol = colIndices[pinFirst && colIndices.length > 1 ? 1 : 0] + 1;
    const endCol = colIndices[colIndices.length - 1] + 1;
    return {
      rows: bandRows,
      colWidths: bandWidths,
      richCells: bandRich,
      bandLabel: `Columns ${startCol}-${endCol} of ${colCount} (Part ${idx + 1} of ${bands.length})`,
    };
  });
}

function getColumnAlignments(rows: string[][], colCount: number): Array<'left' | 'right'> {
  return Array.from({ length: colCount }, (_, c) => {
    let checked = 0;
    let numeric = 0;
    for (let r = 1; r < Math.min(rows.length, 60); r++) {
      const val = (rows[r]?.[c] ?? '').trim();
      if (!val) continue;
      checked++;
      if (isNumericText(val)) numeric++;
    }
    return checked >= 2 && numeric / checked >= 0.7 ? 'right' : 'left';
  });
}

function formatOrderedMarker(index: number, listType: string): string {
  const n = Math.max(1, index);
  if (listType === 'a' || listType === 'A') {
    const base = listType === 'A' ? 65 : 97;
    const letter = n <= 26 ? String.fromCharCode(base + n - 1) : String(n);
    return `${letter}) `;
  }
  if (listType === 'i' || listType === 'I') {
    const romans = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
    const r = romans[n - 1] ?? String(n);
    return `${listType === 'I' ? r.toUpperCase() : r}) `;
  }
  return `${n}. `;
}

/**
 * Returns ONLY the direct <tr> rows belonging to `tableEl` (inspecting direct
 * thead / tbody / tfoot sections) without descending into nested <table> elements.
 */
function getDirectTableRows(tableEl: HTMLTableElement): HTMLTableRowElement[] {
  const directRows: HTMLTableRowElement[] = [];
  Array.from(tableEl.children).forEach((child) => {
    const tag = child.tagName.toLowerCase();
    if (tag === 'tr') {
      directRows.push(child as HTMLTableRowElement);
    } else if (tag === 'thead' || tag === 'tbody' || tag === 'tfoot') {
      Array.from(child.children).forEach((sub) => {
        if (sub.tagName.toLowerCase() === 'tr') {
          directRows.push(sub as HTMLTableRowElement);
        }
      });
    }
  });
  return directRows;
}

/**
 * Extracts text from an HTML element while preserving <br>, block boundaries,
 * and list markers (<ol type="a"> / <ul>) cleanly.
 */
function extractElementText(el: HTMLElement, preserveNewlines = false): string {
  const parts: string[] = [];
  const walkText = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent || '');
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const elem = node as HTMLElement;
    const tag = elem.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'noscript') return;
    if (tag === 'br') {
      parts.push(preserveNewlines ? '\n' : ' ');
      return;
    }
    if (tag === 'table') {
      // Fallback text representation for deeply nested tables (2+ levels deep)
      const subRows = getDirectTableRows(elem as HTMLTableElement);
      if (subRows.length > 0 && parts.length > 0 && !parts[parts.length - 1].endsWith('\n')) {
        parts.push(preserveNewlines ? '\n' : ' ');
      }
      subRows.forEach((tr) => {
        const directCells = Array.from(tr.children).filter((ch) =>
          ['td', 'th'].includes(ch.tagName.toLowerCase())
        ) as HTMLElement[];
        const rowTxt = directCells
          .map((c) => extractElementText(c, false))
          .filter(Boolean)
          .join('  |  ');
        if (rowTxt) {
          parts.push(rowTxt);
          parts.push(preserveNewlines ? '\n' : ' ');
        }
      });
      return;
    }
    if (tag === 'ol' || tag === 'ul') {
      const ordered = tag === 'ol';
      const listType = elem.getAttribute('type') || '';
      let idx = 1;
      Array.from(elem.children).forEach((ch) => {
        if (ch.tagName.toLowerCase() !== 'li') return;
        if (parts.length > 0 && !parts[parts.length - 1].endsWith('\n')) {
          parts.push(preserveNewlines ? '\n' : ' ');
        }
        const marker = ordered ? formatOrderedMarker(idx++, listType) : '• ';
        parts.push(marker);
        Array.from(ch.childNodes).forEach(walkText);
        parts.push(preserveNewlines ? '\n' : ' ');
      });
      return;
    }
    const isBlock = ['p', 'div', 'li', 'tr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tag);
    if (isBlock && parts.length > 0 && !parts[parts.length - 1].endsWith('\n')) {
      parts.push(preserveNewlines ? '\n' : ' ');
    }
    Array.from(node.childNodes).forEach(walkText);
    if (isBlock) {
      parts.push(preserveNewlines ? '\n' : ' ');
    }
  };
  walkText(el);
  const raw = parts.join('');
  if (preserveNewlines) {
    return raw
      .split('\n')
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter((l, i, arr) => l.length > 0 || (i > 0 && i < arr.length - 1 && arr[i - 1].length > 0))
      .join('\n')
      .trim();
  }
  return raw.replace(/\s+/g, ' ').trim();
}

/**
 * Extracts ordered segments from a table cell that contains one or more nested <table>s
 * so we can render crisp bordered sub-tables right inside the parent cell (like Microsoft Word).
 */
function extractCellRichSegments(cell: HTMLElement): {
  segments: TableCellSegment[];
  flatText: string;
} {
  const segments: TableCellSegment[] = [];
  let textBuf: Node[] = [];

  const flushText = () => {
    if (textBuf.length === 0) return;
    const holder = cell.ownerDocument.createElement('div');
    textBuf.forEach((n) => holder.appendChild(n.cloneNode(true)));
    textBuf = [];
    const txt = extractElementText(holder, true);
    if (txt) {
      const prev = segments[segments.length - 1];
      if (prev && prev.type === 'text') {
        prev.text = `${prev.text}\n${txt}`;
      } else {
        segments.push({ type: 'text', text: txt });
      }
    }
  };

  const walkNode = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      if (tag === 'table') {
        flushText();
        const sub = parseHtmlTable(el as HTMLTableElement, false);
        if (sub.rows.length > 0) {
          segments.push({ type: 'subtable', rows: sub.rows });
        }
        return;
      }
      // Recurse into wrapper containers (div, p, etc.) only if they enclose a nested table
      if (el.querySelector('table')) {
        Array.from(el.childNodes).forEach(walkNode);
        return;
      }
    }
    textBuf.push(node);
  };

  Array.from(cell.childNodes).forEach(walkNode);
  flushText();

  const flatParts: string[] = [];
  for (const seg of segments) {
    if (seg.type === 'text') {
      flatParts.push(seg.text);
    } else {
      seg.rows.forEach((r) => {
        const joined = r.filter((c) => c.trim().length > 0).join('   |   ');
        if (joined) flatParts.push(joined);
      });
    }
  }
  return { segments, flatText: flatParts.join('\n').trim() };
}

/**
 * Parses an HTML <table> into a clean 2D matrix honoring colspan & rowspan,
 * NEVER leaking nested table rows into the outer table, and preserving nested
 * sub-tables in `richCells` for faithful Microsoft-Word-style PDF rendering.
 */
function parseHtmlTable(
  tableEl: HTMLTableElement,
  captureRich = true
): { rows: string[][]; richCells?: Record<string, TableCellSegment[]> } {
  const trs = getDirectTableRows(tableEl);
  const grid: string[][] = [];
  const rawRich = new Map<string, TableCellSegment[]>();
  const spanMap = new Map<string, string>(); // "r,c" -> text occupied by rowspan/colspan

  trs.forEach((tr, rIdx) => {
    const row: string[] = [];
    const cells = Array.from(tr.children).filter(
      (ch) => ch.tagName.toLowerCase() === 'td' || ch.tagName.toLowerCase() === 'th'
    ) as HTMLTableCellElement[];

    let cIdx = 0;
    const fillOccupied = () => {
      while (spanMap.has(`${rIdx},${cIdx}`)) {
        row[cIdx] = spanMap.get(`${rIdx},${cIdx}`) || '';
        spanMap.delete(`${rIdx},${cIdx}`);
        cIdx++;
      }
    };

    for (const cell of cells) {
      fillOccupied();
      const hasNestedTable = captureRich && cell.querySelector('table') !== null;
      let text: string;
      if (hasNestedTable) {
        const rich = extractCellRichSegments(cell);
        text = rich.flatText;
        if (rich.segments.some((s) => s.type === 'subtable')) {
          rawRich.set(`${grid.length},${cIdx}`, rich.segments);
        }
      } else {
        text = extractElementText(cell, true);
      }
      const colSpan = Math.max(1, Math.min(20, parseInt(cell.getAttribute('colspan') || '1', 10) || 1));
      const rowSpan = Math.max(1, Math.min(20, parseInt(cell.getAttribute('rowspan') || '1', 10) || 1));

      row[cIdx] = text;
      for (let cs = 1; cs < colSpan; cs++) {
        row[cIdx + cs] = '';
      }
      if (rowSpan > 1) {
        for (let rs = 1; rs < rowSpan; rs++) {
          for (let cs = 0; cs < colSpan; cs++) {
            spanMap.set(`${rIdx + rs},${cIdx + cs}`, '');
          }
        }
      }
      cIdx += colSpan;
    }
    fillOccupied();

    if (row.some((c) => c.length > 0)) {
      grid.push(row);
    }
  });

  if (grid.length === 0) return { rows: [] };

  // Drop empty rows & empty phantom columns while tracking exact index remapping for richCells
  const maxCols = Math.max(...grid.map((r) => r.length), 0);
  const activeCols: number[] = [];
  for (let c = 0; c < maxCols; c++) {
    if (grid.some((r) => (r[c] ?? '').trim().length > 0)) {
      activeCols.push(c);
    }
  }
  if (activeCols.length === 0) return { rows: [] };

  const colRemap = new Map<number, number>(activeCols.map((orig, idx) => [orig, idx]));
  const normalizedRows = grid.map((r) =>
    activeCols.map((c) =>
      (r[c] ?? '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\u00A0/g, ' ')
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n')
        .map((l) => l.trim())
        .join('\n')
        .trim()
    )
  );

  let richCells: Record<string, TableCellSegment[]> | undefined;
  if (rawRich.size > 0) {
    richCells = {};
    for (const [key, segs] of rawRich.entries()) {
      const [origR, origC] = key.split(',').map(Number);
      const newC = colRemap.get(origC);
      if (newC !== undefined) {
        richCells[`${origR},${newC}`] = segs;
      }
    }
    if (Object.keys(richCells).length === 0) richCells = undefined;
  }

  return { rows: normalizedRows, richCells };
}

/**
 * Converts HTML (from Mammoth DOCX, user HTML, or Markdown) into structured DocBlocks
 * using browser DOMParser (safe — does not execute scripts or touch live DOM).
 */
export function htmlToDocBlocks(html: string): DocBlock[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: DocBlock[] = [];

  const walkList = (listEl: HTMLElement, depth = 0) => {
    const ordered = listEl.tagName.toLowerCase() === 'ol';
    let idx = 1;
    Array.from(listEl.children).forEach((child) => {
      if (child.tagName.toLowerCase() !== 'li') return;
      const li = child as HTMLElement;
      // Extract nested lists separately so items aren't concatenated into one giant line
      const nestedLists: HTMLElement[] = [];
      const ownTextParts: string[] = [];
      Array.from(li.childNodes).forEach((n) => {
        if (
          n.nodeType === Node.ELEMENT_NODE &&
          ['ul', 'ol'].includes((n as HTMLElement).tagName.toLowerCase())
        ) {
          nestedLists.push(n as HTMLElement);
        } else if (n.nodeType === Node.ELEMENT_NODE && (n as HTMLElement).tagName.toLowerCase() === 'br') {
          ownTextParts.push(' ');
        } else {
          ownTextParts.push(n.textContent || '');
        }
      });
      const text = ownTextParts.join('').replace(/\s+/g, ' ').trim();
      const prefixIndent = depth > 0 ? '  '.repeat(depth) : '';
      if (text) {
        blocks.push({
          type: 'list-item',
          text: `${prefixIndent}${text}`,
          ordered,
          index: idx++,
        });
      }
      nestedLists.forEach((nl) => walkList(nl, depth + 1));
    });
  };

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
      const text = extractElementText(el, false);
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
      const parsedTable = parseHtmlTable(el as HTMLTableElement, true);
      if (parsedTable.rows.length > 0) {
        blocks.push({
          type: 'table',
          rows: parsedTable.rows,
          richCells: parsedTable.richCells,
        });
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      walkList(el, 0);
      return;
    }

    if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
      const imgs = el.querySelectorAll('img');
      imgs.forEach((img) => {
        const src = img.getAttribute('src') || '';
        if (src.startsWith('data:image/')) {
          blocks.push({ type: 'image', dataUrl: src, alt: img.getAttribute('alt') || undefined });
        }
      });
      const text = extractElementText(el, tag === 'pre' || el.querySelector('br') !== null);
      if (text) {
        const onlyBold =
          el.children.length === 1 && ['strong', 'b'].includes(el.children[0].tagName.toLowerCase());
        const onlyItalic =
          el.children.length === 1 && ['em', 'i'].includes(el.children[0].tagName.toLowerCase());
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
  const lines = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const blocks: DocBlock[] = [];
  let tableBuffer: string[][] = [];
  let paraBuffer: string[] = [];

  const stripInlineMd = (s: string) =>
    s
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');

  const flushPara = () => {
    if (paraBuffer.length > 0) {
      const joined = paraBuffer.join(' ').trim();
      if (joined) blocks.push({ type: 'paragraph', text: joined });
      paraBuffer = [];
    }
  };

  const flushTable = () => {
    if (tableBuffer.length > 0) {
      const cleaned = cleanTableRows(tableBuffer);
      if (cleaned.length > 0) {
        blocks.push({ type: 'table', rows: cleaned });
      }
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

    // Markdown table row: | col1 | col2 |
    if (line.startsWith('|') && line.endsWith('|') && line.length > 2) {
      flushPara();
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      // Skip separator rows like | --- | :---: | ---: |
      if (cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c))) {
        continue;
      }
      tableBuffer.push(cells.map(stripInlineMd));
      continue;
    } else {
      flushTable();
    }

    if (/^---+$/.test(line) || /^\*\*\*+$/.test(line)) {
      flushPara();
      blocks.push({ type: 'divider' });
      continue;
    }

    const hMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      flushPara();
      const level = Math.min(3, hMatch[1].length) as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        text: stripInlineMd(hMatch[2]),
      });
      continue;
    }

    const ulMatch = line.match(/^[-*+•]\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      blocks.push({
        type: 'list-item',
        ordered: false,
        text: stripInlineMd(ulMatch[1]),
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
        text: stripInlineMd(olMatch[2]),
      });
      continue;
    }

    paraBuffer.push(stripInlineMd(line));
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

  const bytes = new Uint8Array(buf);
  const metadataRe = /Root Entry|WordDocument|SummaryInformation|Microsoft|Times New Roman|Calibri|Cambria|Normal\.dot|1Table|0Table|CompObj/i;

  // Extract UTF-16LE runs (used by modern Word 97-2003 text storage)
  const utf16Chunks: string[] = [];
  let uCur = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = bytes[i] | (bytes[i + 1] << 8);
    if ((code >= 32 && code <= 126) || code === 10 || code === 13 || code === 9 || (code >= 0x00A0 && code <= 0x024F) || (code >= 0x0900 && code <= 0x097F)) {
      uCur += String.fromCharCode(code === 13 ? 10 : code);
    } else {
      const t = uCur.trim();
      if (t.length >= 14 && /[a-zA-Z\u0900-\u097F]{3,}/.test(t) && !metadataRe.test(t)) {
        utf16Chunks.push(t);
      }
      uCur = '';
    }
  }
  if (uCur.trim().length >= 14 && !metadataRe.test(uCur)) utf16Chunks.push(uCur.trim());

  // Fallback ASCII runs
  const asciiChunks: string[] = [];
  let current = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if ((b >= 32 && b <= 126) || b === 10 || b === 13 || b === 9) {
      current += String.fromCharCode(b === 13 ? 10 : b);
    } else {
      const t = current.trim();
      if (t.length >= 12 && /[a-zA-Z]{3,}/.test(t) && !metadataRe.test(t)) {
        asciiChunks.push(t);
      }
      current = '';
    }
  }
  if (current.trim().length >= 12 && !metadataRe.test(current)) asciiChunks.push(current.trim());

  const bestChunks =
    utf16Chunks.join('').length > asciiChunks.join('').length * 0.5 && utf16Chunks.length > 0
      ? utf16Chunks
      : asciiChunks;

  const combined = bestChunks.join('\n\n').trim();
  if (!combined) {
    throw new Error(
      'This legacy binary .doc file uses a proprietary Word 97-2003 stream. Please re-save it as .docx in Word/Google Docs for full formatting fidelity.'
    );
  }
  return markdownToDocBlocks(combined);
}

function wrapVectorLine(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safeMax = Math.max(8, maxWidth);
  const clean = sanitizeWinAnsi(text);
  if (!clean) return [];
  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      if (lines.length > 0) lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= safeMax) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (font.widthOfTextAtSize(word, fontSize) > safeMax) {
          let slice = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(slice + ch, fontSize) > safeMax && slice) {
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
  }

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
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
    if (!blob) return null;
    return { kind: 'jpg', bytes: new Uint8Array(await blob.arrayBuffer()) };
  } catch {
    return null;
  }
}

/**
 * High-DPI Canvas-to-PDF fallback renderer that supports FULL Unicode
 * (Hindi/Devanagari, emojis, Rupee ₹, Arabic, CJK) with crisp multi-page layout,
 * proportional table columns, wide-table horizontal banding, row splitting, and repeated headers.
 */
async function buildUnicodeCanvasPdf(
  blocks: DocBlock[],
  pageW: number,
  pageH: number,
  margin: number,
  baseFontSize: number,
  showPageNumbers: boolean,
  showTableGridlines: boolean,
  zebraRows: boolean,
  wideTableMode: 'auto' | 'fit' | 'split',
  repeatTableHeader: boolean,
  title?: string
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
    const safeMax = Math.max(8, maxW);
    const lines: string[] = [];
    const paras = text.replace(/\r\n/g, '\n').split('\n');

    for (const para of paras) {
      const trimmed = para.trim();
      if (!trimmed) {
        if (lines.length > 0) lines.push('');
        continue;
      }
      const words = trimmed.split(/\s+/).filter(Boolean);
      let current = '';
      for (const w of words) {
        const test = current ? `${current} ${w}` : w;
        if (ctx.measureText(test).width <= safeMax) {
          current = test;
        } else {
          if (current) lines.push(current);
          if (ctx.measureText(w).width > safeMax) {
            let slice = '';
            for (const ch of Array.from(w)) {
              if (ctx.measureText(slice + ch).width > safeMax && slice) {
                lines.push(slice);
                slice = ch;
              } else {
                slice += ch;
              }
            }
            current = slice;
          } else {
            current = w;
          }
        }
      }
      if (current) lines.push(current);
    }
    return lines;
  };

  const FONT_STACK = '"Plus Jakarta Sans", system-ui, -apple-system, "Noto Sans Devanagari", "Noto Sans", sans-serif';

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
      const size =
        (block.level === 1
          ? baseFontSize * 1.72
          : block.level === 2
            ? baseFontSize * 1.35
            : baseFontSize * 1.15) * dpiScale;
      const lineH = size * 1.32;
      ctx.font = `700 ${size}px ${FONT_STACK}`;
      const lines = wrapCanvasText(block.text, contentW);
      ensureSpace(lines.length * lineH + 14 * dpiScale);
      y += (block.level === 1 ? 8 : 5) * dpiScale;
      ctx.fillStyle = '#0F172A';
      for (const line of lines) {
        if (line) ctx.fillText(line, m, y + size * 0.88);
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
      ctx.font = `${style} ${weight} ${size}px ${FONT_STACK}`;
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
        if (line) ctx.fillText(line, m + indent, y + size * 0.88);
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
      const cleaned = block.richCells ? block.rows : cleanTableRows(block.rows);
      if (cleaned.length === 0) continue;
      const rawColCount = Math.max(...cleaned.map((r) => r.length), 1);
      const cellPadPts = rawColCount > 10 ? 3.5 : 5;
      const tSizePts = Math.max(
        6.5,
        Math.min(baseFontSize - 0.5, rawColCount > 12 ? 6.8 : rawColCount > 8 ? 7.6 : rawColCount > 5 ? 8.4 : 9.2)
      );
      const bands = splitTableIntoBands(
        cleaned,
        rawColCount,
        contentW / dpiScale,
        tSizePts,
        cellPadPts,
        wideTableMode,
        block.richCells
      );

      bands.forEach((band, bandIdx) => {
        if (bandIdx > 0) {
          ctx = createPage();
          y = m;
        }
        const bColCount = band.colWidths.length;
        const colWidthsPx = band.colWidths.map((w) => w * dpiScale);
        const cellPad = cellPadPts * dpiScale;
        const tSize = tSizePts * dpiScale;
        const lineH = tSize * 1.38;
        const aligns = getColumnAlignments(band.rows, bColCount);

        if (band.bandLabel) {
          ctx.font = `600 ${8.5 * dpiScale}px ${FONT_STACK}`;
          ctx.fillStyle = '#475569';
          ensureSpace(16 * dpiScale);
          ctx.fillText(band.bandLabel, m, y + 8 * dpiScale);
          y += 14 * dpiScale;
        }

        const drawBandRowSlice = (
          wrappedCells: string[][],
          startLine: number,
          endLine: number,
          isHeader: boolean,
          zebra: boolean
        ) => {
          const sliceLines = Math.max(1, endLine - startLine);
          const rowH = sliceLines * lineH + cellPad * 2;
          ctx.font = `${isHeader ? '700' : '400'} ${tSize}px ${FONT_STACK}`;

          if (isHeader) {
            ctx.fillStyle = '#EFF6FF';
            ctx.fillRect(m, y, contentW, rowH);
          } else if (zebra) {
            ctx.fillStyle = '#F8FAFC';
            ctx.fillRect(m, y, contentW, rowH);
          }

          if (showTableGridlines) {
            ctx.strokeStyle = '#64748B';
            ctx.lineWidth = 0.65 * dpiScale;
            ctx.strokeRect(m, y, contentW, rowH);
          }

          ctx.fillStyle = isHeader ? '#1E3A8A' : '#1E293B';
          let cx = m;
          for (let cIdx = 0; cIdx < bColCount; cIdx++) {
            const cwCell = colWidthsPx[cIdx];
            if (showTableGridlines && cIdx > 0) {
              ctx.beginPath();
              ctx.moveTo(cx, y);
              ctx.lineTo(cx, y + rowH);
              ctx.stroke();
            }
            const cellLines = wrappedCells[cIdx];
            for (let li = startLine; li < endLine; li++) {
              const line = cellLines[li];
              if (!line) continue;
              const ly = y + cellPad + tSize * 0.88 + (li - startLine) * lineH;
              if (!isHeader && aligns[cIdx] === 'right') {
                const lw = ctx.measureText(line).width;
                ctx.fillText(line, cx + cwCell - cellPad - lw, ly);
              } else {
                ctx.fillText(line, cx + cellPad, ly);
              }
            }
            cx += cwCell;
          }
          y += rowH;
        };

        const measureCanvasRichCell = (segs: TableCellSegment[], innerW: number) => {
          const subPadX = 3.5 * dpiScale;
          const subPadY = 2.5 * dpiScale;
          const subSize = Math.max(6.2 * dpiScale, tSize * 0.94);
          const subLineH = subSize * 1.32;
          const segGap = 3.5 * dpiScale;
          ctx.font = `400 ${tSize}px ${FONT_STACK}`;

          const measured: Array<
            | { kind: 'text'; lines: string[]; h: number }
            | {
                kind: 'subtable';
                subColWs: number[];
                rowLayouts: Array<{ cells: string[][]; rowH: number }>;
                h: number;
              }
          > = [];
          let totalH = 0;

          segs.forEach((seg, sIdx) => {
            if (sIdx > 0) totalH += segGap;
            if (seg.type === 'text') {
              ctx.font = `400 ${tSize}px ${FONT_STACK}`;
              const lines = wrapCanvasText(seg.text, innerW);
              const h = lines.length * lineH;
              measured.push({ kind: 'text', lines, h });
              totalH += h;
            } else if (seg.type === 'subtable' && seg.rows.length > 0) {
              const subCols = Math.max(...seg.rows.map((r) => r.length), 1);
              const subColWs = computeTableColumnWidths(
                seg.rows,
                innerW / dpiScale,
                subCols,
                subSize / dpiScale,
                subPadX / dpiScale
              ).map((w) => w * dpiScale);
              ctx.font = `400 ${subSize}px ${FONT_STACK}`;
              const rowLayouts = seg.rows.map((sr) => {
                const cells = Array.from({ length: subCols }, (_, sc) =>
                  wrapCanvasText(sr[sc] ?? '', Math.max(8, subColWs[sc] - subPadX * 2))
                );
                const maxL = Math.max(1, ...cells.map((l) => l.length));
                return { cells, rowH: maxL * subLineH + subPadY * 2 };
              });
              const h = rowLayouts.reduce((acc, rl) => acc + rl.rowH, 0);
              measured.push({ kind: 'subtable', subColWs, rowLayouts, h });
              totalH += h;
            }
          });
          return { measured, totalH, subPadX, subPadY, subSize, subLineH, segGap };
        };

        const headerWrapped = (() => {
          ctx.font = `700 ${tSize}px ${FONT_STACK}`;
          return Array.from({ length: bColCount }, (_, cIdx) =>
            wrapCanvasText(band.rows[0]?.[cIdx] ?? '', Math.max(8, colWidthsPx[cIdx] - cellPad * 2))
          );
        })();
        const headerMaxLines = Math.max(1, ...headerWrapped.map((l) => l.length));
        const headerHeight = headerMaxLines * lineH + cellPad * 2;

        for (let rIdx = 0; rIdx < band.rows.length; rIdx++) {
          const row = band.rows[rIdx];
          const isHeader = rIdx === 0;
          const zebra = zebraRows && rIdx > 0 && rIdx % 2 === 0;
          const rowHasRich =
            !isHeader &&
            band.richCells !== undefined &&
            Array.from({ length: bColCount }, (_, cIdx) => band.richCells?.[`${rIdx},${cIdx}`]).some(Boolean);

          if (rowHasRich && band.richCells) {
            ctx.font = `400 ${tSize}px ${FONT_STACK}`;
            const cellMeasurements = Array.from({ length: bColCount }, (_, cIdx) => {
              const innerW = Math.max(12, colWidthsPx[cIdx] - cellPad * 2);
              const segs = band.richCells?.[`${rIdx},${cIdx}`];
              if (segs) {
                return { rich: measureCanvasRichCell(segs, innerW), plain: null as string[] | null };
              }
              const lines = wrapCanvasText(row[cIdx] ?? '', innerW);
              return { rich: null, plain: lines };
            });
            const innerH = Math.max(
              lineH,
              ...cellMeasurements.map((cm) => (cm.rich ? cm.rich.totalH : (cm.plain?.length ?? 1) * lineH))
            );
            const rowH = innerH + cellPad * 2;
            const maxBodyH = bottomLimit - m - (repeatTableHeader ? headerHeight : 0);
            if (y + rowH > bottomLimit && y > m + 10 && rowH <= maxBodyH) {
              ctx = createPage();
              y = m;
              if (repeatTableHeader && band.rows.length > 1) {
                drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
              }
            } else if (y + rowH > bottomLimit && y > m + 10) {
              ctx = createPage();
              y = m;
              if (repeatTableHeader && band.rows.length > 1) {
                drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
              }
            }

            if (zebra) {
              ctx.fillStyle = '#F8FAFC';
              ctx.fillRect(m, y, contentW, rowH);
            }
            if (showTableGridlines) {
              ctx.strokeStyle = '#64748B';
              ctx.lineWidth = 0.65 * dpiScale;
              ctx.strokeRect(m, y, contentW, rowH);
            }

            let cx = m;
            for (let cIdx = 0; cIdx < bColCount; cIdx++) {
              const cwCell = colWidthsPx[cIdx];
              if (showTableGridlines && cIdx > 0) {
                ctx.strokeStyle = '#64748B';
                ctx.lineWidth = 0.65 * dpiScale;
                ctx.beginPath();
                ctx.moveTo(cx, y);
                ctx.lineTo(cx, y + rowH);
                ctx.stroke();
              }
              const cm = cellMeasurements[cIdx];
              if (cm.rich) {
                let cy = y + cellPad;
                cm.rich.measured.forEach((mSeg, sIdx) => {
                  if (sIdx > 0) cy += cm.rich!.segGap;
                  if (mSeg.kind === 'text') {
                    ctx.font = `400 ${tSize}px ${FONT_STACK}`;
                    ctx.fillStyle = '#1E293B';
                    mSeg.lines.forEach((line) => {
                      if (line) ctx.fillText(line, cx + cellPad, cy + tSize * 0.88);
                      cy += lineH;
                    });
                  } else {
                    let sy = cy;
                    const subTotalW = mSeg.subColWs.reduce((s, w) => s + w, 0);
                    mSeg.rowLayouts.forEach((rl) => {
                      ctx.strokeStyle = '#64748B';
                      ctx.lineWidth = 0.55 * dpiScale;
                      ctx.strokeRect(cx + cellPad, sy, subTotalW, rl.rowH);
                      ctx.font = `400 ${cm.rich!.subSize}px ${FONT_STACK}`;
                      ctx.fillStyle = '#1E293B';
                      let sx = cx + cellPad;
                      mSeg.subColWs.forEach((sw, sc) => {
                        if (sc > 0) {
                          ctx.beginPath();
                          ctx.moveTo(sx, sy);
                          ctx.lineTo(sx, sy + rl.rowH);
                          ctx.stroke();
                        }
                        rl.cells[sc].forEach((line, li) => {
                          if (line) {
                            ctx.fillText(
                              line,
                              sx + cm.rich!.subPadX,
                              sy + cm.rich!.subPadY + cm.rich!.subSize * 0.88 + li * cm.rich!.subLineH
                            );
                          }
                        });
                        sx += sw;
                      });
                      sy += rl.rowH;
                    });
                    cy += mSeg.h;
                  }
                });
              } else if (cm.plain) {
                ctx.font = `400 ${tSize}px ${FONT_STACK}`;
                ctx.fillStyle = '#1E293B';
                cm.plain.forEach((line, li) => {
                  if (!line) return;
                  const ly = y + cellPad + tSize * 0.88 + li * lineH;
                  if (aligns[cIdx] === 'right') {
                    const lw = ctx.measureText(line).width;
                    ctx.fillText(line, cx + cwCell - cellPad - lw, ly);
                  } else {
                    ctx.fillText(line, cx + cellPad, ly);
                  }
                });
              }
              cx += cwCell;
            }
            y += rowH;
            continue;
          }

          ctx.font = `${isHeader ? '700' : '400'} ${tSize}px ${FONT_STACK}`;
          const wrapped = isHeader
            ? headerWrapped
            : Array.from({ length: bColCount }, (_, cIdx) =>
                wrapCanvasText(row[cIdx] ?? '', Math.max(8, colWidthsPx[cIdx] - cellPad * 2))
              );
          const totalLines = Math.max(1, ...wrapped.map((l) => l.length));
          const rowH = totalLines * lineH + cellPad * 2;

          // If normal row fits on current page, draw directly
          if (y + rowH <= bottomLimit) {
            drawBandRowSlice(wrapped, 0, totalLines, isHeader, zebra);
            continue;
          }

          // If it fits on a fresh page, break page and optionally repeat header
          const maxBodyH = bottomLimit - m - (repeatTableHeader && !isHeader ? headerHeight : 0);
          if (rowH <= maxBodyH && y > m + 10) {
            ctx = createPage();
            y = m;
            if (repeatTableHeader && !isHeader && band.rows.length > 1) {
              drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
            }
            drawBandRowSlice(wrapped, 0, totalLines, isHeader, zebra);
            continue;
          }

          // Giant row taller than a single page: slice cleanly across pages (zero clipping!)
          let lineCursor = 0;
          while (lineCursor < totalLines) {
            const availH = bottomLimit - y;
            const fitLines = Math.floor((availH - cellPad * 2) / lineH);
            if (fitLines < 1 && y > m + 10) {
              ctx = createPage();
              y = m;
              if (repeatTableHeader && !isHeader && band.rows.length > 1) {
                drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
              }
              continue;
            }
            const take = Math.max(1, Math.min(totalLines - lineCursor, fitLines || 1));
            drawBandRowSlice(wrapped, lineCursor, lineCursor + take, isHeader, zebra);
            lineCursor += take;
            if (lineCursor < totalLines) {
              ctx = createPage();
              y = m;
              if (repeatTableHeader && !isHeader && band.rows.length > 1) {
                drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
              }
            }
          }
        }
        y += 10 * dpiScale;
      });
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
  if (title) pdfDoc.setTitle(sanitizeWinAnsi(title));
  pdfDoc.setCreator('Toolixoo');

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
 * Builds a clean, publication-grade multi-page PDF from structured DocBlocks.
 * - Automatically strips phantom empty spreadsheet columns
 * - Uses content-aware proportional column widths (never squishes long Question columns into 2-char slivers)
 * - Supports horizontal column banding for very wide spreadsheets
 * - Splits giant multi-line rows cleanly across page breaks with zero clipping
 * - Repeats table header rows across page breaks
 * - Automatically switches to crisp high-DPI Unicode rendering for Hindi/Devanagari/CJK/Emoji/₹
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
    wideTableMode = 'auto',
    repeatTableHeader = true,
  } = options;

  const base = PAGE_DIMS[pageSize] ?? PAGE_DIMS.a4;
  const pageW = orientation === 'landscape' ? base.h : base.w;
  const pageH = orientation === 'landscape' ? base.w : base.h;
  const margin = MARGIN_PTS[margins] ?? MARGIN_PTS.normal;

  const needUnicode =
    renderMode === 'unicode-canvas' || (renderMode === 'auto' && hasNonLatinUnicode(blocks));
  if (needUnicode) {
    const bytes = await buildUnicodeCanvasPdf(
      blocks,
      pageW,
      pageH,
      margin,
      fontSize,
      showPageNumbers,
      showTableGridlines,
      zebraRows,
      wideTableMode,
      repeatTableHeader,
      title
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
      const size =
        block.level === 1 ? fontSize * 1.68 : block.level === 2 ? fontSize * 1.32 : fontSize * 1.15;
      const lineH = size * 1.32;
      const lines = wrapVectorLine(block.text, fontBold, size, contentW);
      ensureSpace(lines.length * lineH + 12);
      y -= block.level === 1 ? 8 : 5;
      for (const line of lines) {
        if (line) {
          page.drawText(line, {
            x: margin,
            y: y - size * 0.88,
            size,
            font: fontBold,
            color: rgb(0.06, 0.09, 0.16),
          });
        }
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
        if (line) {
          page.drawText(line, {
            x: margin + indent,
            y: y - fontSize * 0.88,
            size: fontSize,
            font,
            color: rgb(0.12, 0.16, 0.23),
          });
        }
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
      const cleaned = block.richCells ? block.rows : cleanTableRows(block.rows);
      if (cleaned.length === 0) continue;

      const rawColCount = Math.max(...cleaned.map((r) => r.length), 1);
      const cellPad = rawColCount > 10 ? 3.5 : 5;
      const tSize = Math.max(
        6.5,
        Math.min(fontSize - 0.5, rawColCount > 12 ? 6.8 : rawColCount > 8 ? 7.6 : rawColCount > 5 ? 8.4 : 9.2)
      );

      const bands = splitTableIntoBands(
        cleaned,
        rawColCount,
        contentW,
        tSize,
        cellPad,
        wideTableMode,
        block.richCells
      );

      bands.forEach((band, bandIdx) => {
        if (bandIdx > 0) {
          newPage();
        }

        const bColCount = band.colWidths.length;
        const colWidths = band.colWidths;
        const lineH = tSize * 1.38;
        const aligns = getColumnAlignments(band.rows, bColCount);

        if (band.bandLabel) {
          ensureSpace(16);
          page.drawText(sanitizeWinAnsi(band.bandLabel), {
            x: margin,
            y: y - 9,
            size: 8.5,
            font: fontBold,
            color: rgb(0.28, 0.33, 0.41),
          });
          y -= 14;
        }

        const drawBandRowSlice = (
          wrapped: string[][],
          startLine: number,
          endLine: number,
          isHeader: boolean,
          zebra: boolean
        ) => {
          const sliceLines = Math.max(1, endLine - startLine);
          const rowH = sliceLines * lineH + cellPad * 2;
          const font = isHeader ? fontBold : fontRegular;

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
              borderColor: rgb(0.45, 0.51, 0.59),
              borderWidth: 0.55,
            });
          }

          let cx = margin;
          for (let cIdx = 0; cIdx < bColCount; cIdx++) {
            const cw = colWidths[cIdx];
            if (showTableGridlines && cIdx > 0) {
              page.drawLine({
                start: { x: cx, y },
                end: { x: cx, y: y - rowH },
                thickness: 0.55,
                color: rgb(0.45, 0.51, 0.59),
              });
            }
            const cellLines = wrapped[cIdx];
            for (let li = startLine; li < endLine; li++) {
              const line = cellLines[li];
              if (!line) continue;
              const ly = y - cellPad - tSize * 0.88 - (li - startLine) * lineH;
              if (!isHeader && aligns[cIdx] === 'right') {
                const lw = font.widthOfTextAtSize(line, tSize);
                page.drawText(line, {
                  x: cx + cw - cellPad - lw,
                  y: ly,
                  size: tSize,
                  font,
                  color: rgb(0.12, 0.16, 0.23),
                });
              } else {
                page.drawText(line, {
                  x: cx + cellPad,
                  y: ly,
                  size: tSize,
                  font,
                  color: isHeader ? rgb(0.11, 0.23, 0.54) : rgb(0.12, 0.16, 0.23),
                });
              }
            }
            cx += cw;
          }

          y -= rowH;
        };

        const measureVectorRichCell = (segs: TableCellSegment[], innerW: number) => {
          const subPadX = 3.5;
          const subPadY = 2.5;
          const subSize = Math.max(6.2, tSize * 0.94);
          const subLineH = subSize * 1.32;
          const segGap = 3.5;

          const measured: Array<
            | { kind: 'text'; lines: string[]; h: number }
            | {
                kind: 'subtable';
                subColWs: number[];
                rowLayouts: Array<{ cells: string[][]; rowH: number }>;
                h: number;
              }
          > = [];
          let totalH = 0;

          segs.forEach((seg, sIdx) => {
            if (sIdx > 0) totalH += segGap;
            if (seg.type === 'text') {
              const lines = wrapVectorLine(seg.text, fontRegular, tSize, innerW);
              const h = lines.length * lineH;
              measured.push({ kind: 'text', lines, h });
              totalH += h;
            } else if (seg.type === 'subtable' && seg.rows.length > 0) {
              const subCols = Math.max(...seg.rows.map((r) => r.length), 1);
              const subColWs = computeTableColumnWidths(seg.rows, innerW, subCols, subSize, subPadX);
              const rowLayouts = seg.rows.map((sr) => {
                const cells = Array.from({ length: subCols }, (_, sc) =>
                  wrapVectorLine(sr[sc] ?? '', fontRegular, subSize, Math.max(8, subColWs[sc] - subPadX * 2))
                );
                const maxL = Math.max(1, ...cells.map((l) => l.length));
                return { cells, rowH: maxL * subLineH + subPadY * 2 };
              });
              const h = rowLayouts.reduce((acc, rl) => acc + rl.rowH, 0);
              measured.push({ kind: 'subtable', subColWs, rowLayouts, h });
              totalH += h;
            }
          });
          return { measured, totalH, subPadX, subPadY, subSize, subLineH, segGap };
        };

        const headerWrapped = Array.from({ length: bColCount }, (_, cIdx) =>
          wrapVectorLine(
            band.rows[0]?.[cIdx] ?? '',
            fontBold,
            tSize,
            Math.max(8, colWidths[cIdx] - cellPad * 2)
          )
        );
        const headerMaxLines = Math.max(1, ...headerWrapped.map((l) => l.length));
        const headerHeight = headerMaxLines * lineH + cellPad * 2;

        band.rows.forEach((row, rIdx) => {
          const isHeader = rIdx === 0;
          const zebra = zebraRows && rIdx > 0 && rIdx % 2 === 0;
          const font = isHeader ? fontBold : fontRegular;
          const rowHasRich =
            !isHeader &&
            band.richCells !== undefined &&
            Array.from({ length: bColCount }, (_, cIdx) => band.richCells?.[`${rIdx},${cIdx}`]).some(Boolean);

          if (rowHasRich && band.richCells) {
            const cellMeasurements = Array.from({ length: bColCount }, (_, cIdx) => {
              const innerW = Math.max(12, colWidths[cIdx] - cellPad * 2);
              const segs = band.richCells?.[`${rIdx},${cIdx}`];
              if (segs) {
                return { rich: measureVectorRichCell(segs, innerW), plain: null as string[] | null };
              }
              return {
                rich: null,
                plain: wrapVectorLine(row[cIdx] ?? '', fontRegular, tSize, innerW),
              };
            });
            const innerH = Math.max(
              lineH,
              ...cellMeasurements.map((cm) => (cm.rich ? cm.rich.totalH : (cm.plain?.length ?? 1) * lineH))
            );
            const rowH = innerH + cellPad * 2;
            if (y - rowH < bottomLimit && y < pageH - margin - 5) {
              newPage();
              if (repeatTableHeader && band.rows.length > 1) {
                drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
              }
            }

            if (zebra) {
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
                borderColor: rgb(0.45, 0.51, 0.59),
                borderWidth: 0.55,
              });
            }

            let cx = margin;
            for (let cIdx = 0; cIdx < bColCount; cIdx++) {
              const cw = colWidths[cIdx];
              if (showTableGridlines && cIdx > 0) {
                page.drawLine({
                  start: { x: cx, y },
                  end: { x: cx, y: y - rowH },
                  thickness: 0.55,
                  color: rgb(0.45, 0.51, 0.59),
                });
              }
              const cm = cellMeasurements[cIdx];
              if (cm.rich) {
                let cy = y - cellPad;
                cm.rich.measured.forEach((mSeg, sIdx) => {
                  if (sIdx > 0) cy -= cm.rich!.segGap;
                  if (mSeg.kind === 'text') {
                    mSeg.lines.forEach((line) => {
                      if (line) {
                        page.drawText(line, {
                          x: cx + cellPad,
                          y: cy - tSize * 0.88,
                          size: tSize,
                          font: fontRegular,
                          color: rgb(0.12, 0.16, 0.23),
                        });
                      }
                      cy -= lineH;
                    });
                  } else {
                    let sy = cy;
                    const subTotalW = mSeg.subColWs.reduce((s, w) => s + w, 0);
                    mSeg.rowLayouts.forEach((rl) => {
                      page.drawRectangle({
                        x: cx + cellPad,
                        y: sy - rl.rowH,
                        width: subTotalW,
                        height: rl.rowH,
                        borderColor: rgb(0.42, 0.48, 0.56),
                        borderWidth: 0.45,
                      });
                      let sx = cx + cellPad;
                      mSeg.subColWs.forEach((sw, sc) => {
                        if (sc > 0) {
                          page.drawLine({
                            start: { x: sx, y: sy },
                            end: { x: sx, y: sy - rl.rowH },
                            thickness: 0.45,
                            color: rgb(0.42, 0.48, 0.56),
                          });
                        }
                        rl.cells[sc].forEach((line, li) => {
                          if (line) {
                            page.drawText(line, {
                              x: sx + cm.rich!.subPadX,
                              y: sy - cm.rich!.subPadY - cm.rich!.subSize * 0.88 - li * cm.rich!.subLineH,
                              size: cm.rich!.subSize,
                              font: fontRegular,
                              color: rgb(0.12, 0.16, 0.23),
                            });
                          }
                        });
                        sx += sw;
                      });
                      sy -= rl.rowH;
                    });
                    cy -= mSeg.h;
                  }
                });
              } else if (cm.plain) {
                cm.plain.forEach((line, li) => {
                  if (!line) return;
                  const ly = y - cellPad - tSize * 0.88 - li * lineH;
                  if (aligns[cIdx] === 'right') {
                    const lw = fontRegular.widthOfTextAtSize(line, tSize);
                    page.drawText(line, {
                      x: cx + cw - cellPad - lw,
                      y: ly,
                      size: tSize,
                      font: fontRegular,
                      color: rgb(0.12, 0.16, 0.23),
                    });
                  } else {
                    page.drawText(line, {
                      x: cx + cellPad,
                      y: ly,
                      size: tSize,
                      font: fontRegular,
                      color: rgb(0.12, 0.16, 0.23),
                    });
                  }
                });
              }
              cx += cw;
            }
            y -= rowH;
            return;
          }
          const wrapped = isHeader
            ? headerWrapped
            : Array.from({ length: bColCount }, (_, cIdx) =>
                wrapVectorLine(row[cIdx] ?? '', font, tSize, Math.max(8, colWidths[cIdx] - cellPad * 2))
              );
          const totalLines = Math.max(1, ...wrapped.map((l) => l.length));
          const rowH = totalLines * lineH + cellPad * 2;

          // Fits right here
          if (y - rowH >= bottomLimit) {
            drawBandRowSlice(wrapped, 0, totalLines, isHeader, zebra);
            return;
          }

          // Fits on a fresh page
          const maxBodyH = pageH - margin - bottomLimit - (repeatTableHeader && !isHeader ? headerHeight : 0);
          if (rowH <= maxBodyH && y < pageH - margin - 5) {
            newPage();
            if (repeatTableHeader && !isHeader && band.rows.length > 1) {
              drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
            }
            drawBandRowSlice(wrapped, 0, totalLines, isHeader, zebra);
            return;
          }

          // Giant row exceeding 1 page height: split cleanly across pages without losing a single line
          let lineCursor = 0;
          while (lineCursor < totalLines) {
            const availH = y - bottomLimit;
            const fitLines = Math.floor((availH - cellPad * 2) / lineH);
            if (fitLines < 1 && y < pageH - margin - 5) {
              newPage();
              if (repeatTableHeader && !isHeader && band.rows.length > 1) {
                drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
              }
              continue;
            }
            const take = Math.max(1, Math.min(totalLines - lineCursor, fitLines || 1));
            drawBandRowSlice(wrapped, lineCursor, lineCursor + take, isHeader, zebra);
            lineCursor += take;
            if (lineCursor < totalLines) {
              newPage();
              if (repeatTableHeader && !isHeader && band.rows.length > 1) {
                drawBandRowSlice(headerWrapped, 0, headerMaxLines, true, false);
              }
            }
          }
        });

        y -= 10;
      });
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
