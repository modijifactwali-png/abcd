import { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import {
  Download,
  RotateCcw,
  AlertCircle,
  Loader2,
  Lock,
  Unlock,
  Stamp,
  Hash,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import {
  MAX_PDF_BYTES,
  copyTextToClipboard,
  downloadBlob,
  formatBytes,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { md5Bytes, bytesToHex, rc4 } from '../../lib/cryptoHash';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { triggerPdfConvertRedirect } from '../../lib/pdfConvertRedirect';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * Standard PDF 1.4 RC4-128 Encryption Writer (RFC / ISO 32000-1 R=3)
 * Works directly on uncompressed pdf-lib save({ useObjectStreams: false }) output
 * ============================================================================ */

const PDF_PADDING = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

function padPassword(pwd: string): Uint8Array {
  const raw = new TextEncoder().encode(pwd);
  const out = new Uint8Array(32);
  const len = Math.min(32, raw.length);
  out.set(raw.subarray(0, len), 0);
  if (len < 32) {
    out.set(PDF_PADDING.subarray(0, 32 - len), len);
  }
  return out;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function encryptPdfRc4_128(
  plainPdf: Uint8Array,
  userPassword: string,
  ownerPassword: string,
  permissions = -4 // allow printing/copying by default while requiring user password to open
): Uint8Array {
  const idBytes = new Uint8Array(16);
  window.crypto.getRandomValues(idBytes);

  // 1. Compute /O (Algorithm 3.3, R=3)
  let ownerHash = md5Bytes(padPassword(ownerPassword || userPassword));
  for (let i = 0; i < 50; i++) ownerHash = md5Bytes(ownerHash);
  const ownerKey = ownerHash.subarray(0, 16);
  let O = rc4(ownerKey, padPassword(userPassword));
  for (let i = 1; i <= 19; i++) {
    const k = ownerKey.map((b) => b ^ i);
    O = rc4(k, O);
  }

  // 2. Compute file encryption key (Algorithm 3.2, R=3)
  const pBytes = new Uint8Array(4);
  new DataView(pBytes.buffer).setInt32(0, permissions, true);
  let keyHash = md5Bytes(concatBytes(padPassword(userPassword), O, pBytes, idBytes));
  for (let i = 0; i < 50; i++) keyHash = md5Bytes(keyHash.subarray(0, 16));
  const encKey = keyHash.subarray(0, 16);

  // 3. Compute /U (Algorithm 3.5, R=3)
  const uDigest = md5Bytes(concatBytes(PDF_PADDING, idBytes));
  let U16 = rc4(encKey, uDigest);
  for (let i = 1; i <= 19; i++) {
    const k = encKey.map((b) => b ^ i);
    U16 = rc4(k, U16);
  }
  const U = concatBytes(U16, new Uint8Array(16));

  // Helper to derive per-object RC4 key
  const objKey = (objNum: number, genNum: number): Uint8Array => {
    const suffix = new Uint8Array([
      objNum & 0xff,
      (objNum >> 8) & 0xff,
      (objNum >> 16) & 0xff,
      genNum & 0xff,
      (genNum >> 8) & 0xff,
    ]);
    return md5Bytes(concatBytes(encKey, suffix));
  };

  // Parse standard uncompressed PDF indirect objects via latin1 string view (1-to-1 byte mapping)
  const latin = Array.from(plainPdf, (b) => String.fromCharCode(b)).join('');
  const xrefPos = latin.lastIndexOf('xref');
  const trailerPos = latin.lastIndexOf('trailer');
  if (xrefPos === -1 || trailerPos === -1) {
    throw new Error('Unexpected PDF structure.');
  }

  const trailerChunk = latin.slice(trailerPos);
  const rootMatch = /\/Root\s+(\d+\s+\d+\s+R)/.exec(trailerChunk);
  const infoMatch = /\/Info\s+(\d+\s+\d+\s+R)/.exec(trailerChunk);
  if (!rootMatch) throw new Error('Could not locate PDF Root catalog.');

  // Extract all indirect objects
  const objRegex = /(\d+)\s+(\d+)\s+obj\b([\s\S]*?)endobj/g;
  const objects: Array<{ num: number; gen: number; bodyBytes: Uint8Array }> = [];
  let maxObjNum = 0;

  let m: RegExpExecArray | null;
  while ((m = objRegex.exec(latin.slice(0, xrefPos))) !== null) {
    const num = Number(m[1]);
    const gen = Number(m[2]);
    if (num > maxObjNum) maxObjNum = num;
    const rawBody = m[3];
    const key = objKey(num, gen);

    // Check if object contains a stream
    const streamIdx = rawBody.indexOf('stream');
    const endStreamIdx = rawBody.lastIndexOf('endstream');

    if (streamIdx !== -1 && endStreamIdx > streamIdx) {
      let streamDataStart = streamIdx + 6;
      if (rawBody[streamDataStart] === '\r' && rawBody[streamDataStart + 1] === '\n') {
        streamDataStart += 2;
      } else if (rawBody[streamDataStart] === '\n') {
        streamDataStart += 1;
      }
      let streamDataEnd = endStreamIdx;
      if (rawBody[streamDataEnd - 1] === '\n') streamDataEnd--;
      if (rawBody[streamDataEnd - 1] === '\r') streamDataEnd--;

      const dictPart = rawBody.slice(0, streamIdx);
      const streamStr = rawBody.slice(streamDataStart, streamDataEnd);
      const streamBytes = new Uint8Array(streamStr.length);
      for (let i = 0; i < streamStr.length; i++) streamBytes[i] = streamStr.charCodeAt(i);
      const encStream = rc4(key, streamBytes);

      const prefixStr = `${dictPart}stream\n`;
      const suffixStr = `\nendstream\n`;
      const preBytes = new Uint8Array(prefixStr.length);
      for (let i = 0; i < prefixStr.length; i++) preBytes[i] = prefixStr.charCodeAt(i);
      const sufBytes = new Uint8Array(suffixStr.length);
      for (let i = 0; i < suffixStr.length; i++) sufBytes[i] = suffixStr.charCodeAt(i);

      objects.push({ num, gen, bodyBytes: concatBytes(preBytes, encStream, sufBytes) });
    } else {
      // Encrypt literal (...) and hex <...> strings inside non-stream dicts
      const encryptedBody = rawBody.replace(
        /\((?:\\.|[^\\)])*\)|<([0-9A-Fa-f\s]+)>/g,
        (token, hexInside) => {
          if (token.startsWith('<') && !token.startsWith('<<')) {
            const clean = String(hexInside).replace(/\s+/g, '');
            if (clean.length === 0) return token;
            const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
            const rawB = new Uint8Array(padded.length / 2);
            for (let i = 0; i < rawB.length; i++) {
              rawB[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
            }
            return `<${bytesToHex(rc4(key, rawB)).toUpperCase()}>`;
          }
          if (token.startsWith('(')) {
            const inner = token.slice(1, -1);
            const rawBytes: number[] = [];
            for (let i = 0; i < inner.length; i++) {
              if (inner[i] === '\\' && i + 1 < inner.length) {
                i++;
                const ch = inner[i];
                if (ch === 'n') rawBytes.push(10);
                else if (ch === 'r') rawBytes.push(13);
                else if (ch === 't') rawBytes.push(9);
                else rawBytes.push(ch.charCodeAt(0));
              } else {
                rawBytes.push(inner.charCodeAt(i) & 0xff);
              }
            }
            return `<${bytesToHex(rc4(key, new Uint8Array(rawBytes))).toUpperCase()}>`;
          }
          return token;
        }
      );

      const b = new Uint8Array(encryptedBody.length);
      for (let i = 0; i < encryptedBody.length; i++) b[i] = encryptedBody.charCodeAt(i) & 0xff;
      objects.push({ num, gen, bodyBytes: b });
    }
  }

  // Append /Encrypt dictionary object
  const encryptObjNum = maxObjNum + 1;
  const encryptDictStr = `\n<< /Filter /Standard /V 2 /R 3 /Length 128 /P ${permissions} /O <${bytesToHex(
    O
  ).toUpperCase()}> /U <${bytesToHex(U).toUpperCase()}> >>\n`;
  const encryptBytes = new TextEncoder().encode(encryptDictStr);
  objects.push({ num: encryptObjNum, gen: 0, bodyBytes: encryptBytes });

  // Rebuild clean PDF with exact byte offsets
  const headerBytes = new TextEncoder().encode('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
  const parts: Uint8Array[] = [headerBytes];
  let cursor = headerBytes.length;

  const totalSize = encryptObjNum + 1;
  const offsets: number[] = new Array(totalSize).fill(0);

  for (const obj of objects) {
    offsets[obj.num] = cursor;
    const startTag = new TextEncoder().encode(`${obj.num} ${obj.gen} obj`);
    const endTag = new TextEncoder().encode('endobj\n');
    parts.push(startTag, obj.bodyBytes, endTag);
    cursor += startTag.length + obj.bodyBytes.length + endTag.length;
  }

  const startXref = cursor;
  let xrefStr = `xref\n0 ${totalSize}\n0000000000 65535 f \n`;
  for (let i = 1; i < totalSize; i++) {
    if (offsets[i] > 0) {
      xrefStr += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    } else {
      xrefStr += `0000000000 65535 f \n`;
    }
  }
  const idHex = bytesToHex(idBytes).toUpperCase();
  const infoEntry = infoMatch ? ` /Info ${infoMatch[1]}` : '';
  const trailerStr = `trailer\n<< /Size ${totalSize} /Root ${rootMatch[1]}${infoEntry} /Encrypt ${encryptObjNum} 0 R /ID [<${idHex}> <${idHex}>] >>\nstartxref\n${startXref}\n%%EOF\n`;

  parts.push(new TextEncoder().encode(xrefStr + trailerStr));
  return concatBytes(...parts);
}

/* ============================================================================
 * 1. PDF PASSWORD PROTECTION
 * ============================================================================ */

export function PdfPasswordProtectionTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [userPassword, setUserPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [processing, setProcessing] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-password-protection/');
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
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError('File exceeds 50 MB limit.');
      return;
    }
    try {
      const buf = await picked.arrayBuffer();
      await PDFDocument.load(buf);
      setFile(picked);
      setBytes(buf);
    } catch {
      setError('Could not read this PDF. It may already be encrypted or corrupted.');
    }
  };

  const handleProtect = async () => {
    if (convertBusyRef.current || processing || !file || !bytes) return;
    if (userPassword.length < 4) {
      setError('Enter an open password of at least 4 characters.');
      return;
    }
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-password-protection', (msg) => showToast(msg, 'info'));
    setError(null);
    setProcessing(true);
    try {
      const doc = await PDFDocument.load(bytes);
      const plainBytes = await doc.save({ useObjectStreams: false });
      const encrypted = encryptPdfRc4_128(
        plainBytes,
        userPassword,
        ownerPassword || userPassword
      );
      const blob = new Blob([encrypted.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-protected.pdf`;
      downloadBlob(blob, outName);
      showToast(`Protected PDF downloaded (${outName})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF encryption failed.');
    } finally {
      convertBusyRef.current = false;
      setProcessing(false);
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
          label="Drop an unencrypted PDF file to protect with a password"
          hint="Encrypts locally using 128-bit RC4 standard PDF security · Zero server upload"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="font-semibold text-[#0F172A]">
              {file.name} ({formatBytes(file.size)})
            </span>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setBytes(null);
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Change PDF
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pdf-open-pwd" className="block text-xs font-semibold text-[#0F172A]">
                Document Open Password (Required)
              </label>
              <input
                id="pdf-open-pwd"
                type="password"
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                placeholder="At least 4 characters"
                className="input-field mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="pdf-owner-pwd" className="block text-xs font-semibold text-[#0F172A]">
                Owner Password (Optional)
              </label>
              <input
                id="pdf-owner-pwd"
                type="password"
                value={ownerPassword}
                onChange={(e) => setOwnerPassword(e.target.value)}
                placeholder="Defaults to open password"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleProtect}
              disabled={processing}
              className="btn-primary px-5 py-2.5"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {processing ? 'Encrypting PDF...' : 'Protect & Download PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. PDF UNLOCKER (authorized files only — requires valid user password)
 * ============================================================================ */

export function PdfUnlockerTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [password, setPassword] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [processing, setProcessing] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file.');
      return;
    }
    const buf = new Uint8Array(await picked.arrayBuffer());
    setFile(picked);
    setBytes(buf);
  };

  const handleUnlock = async () => {
    if (convertBusyRef.current || processing || !file || !bytes) return;
    if (!authorized) {
      setError('Please confirm that you own or are authorized to modify this PDF document.');
      return;
    }
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-unlocker', (msg) => showToast(msg, 'info'));
    setError(null);
    setProcessing(true);
    try {
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(), password });
      const pdfDoc = await loadingTask.promise;
      const outDoc = await PDFDocument.create();

      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const origVp = page.getViewport({ scale: 1 });
        const renderVp = page.getViewport({ scale: 1.75 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(renderVp.width);
        canvas.height = Math.round(renderVp.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;

        const imgBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Failed to render unlocked page.'))),
            'image/jpeg',
            0.92
          );
        });
        const embedded = await outDoc.embedJpg(new Uint8Array(await imgBlob.arrayBuffer()));
        const outPage = outDoc.addPage([origVp.width, origVp.height]);
        outPage.drawImage(embedded, { x: 0, y: 0, width: origVp.width, height: origVp.height });
      }

      await loadingTask.destroy();
      const outBytes = await outDoc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-unlocked.pdf`;
      downloadBlob(blob, outName);
      showToast(`Unlocked PDF saved (${outName})`);
    } catch {
      setError('Incorrect password or unsupported encryption algorithm. Verify your authorized password and try again.');
    } finally {
      convertBusyRef.current = false;
      setProcessing(false);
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
          label="Drop a password-protected PDF that you are authorized to unlock"
          hint="Requires the valid document password · Runs locally in your browser"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="font-semibold text-[#0F172A]">
              {file.name} ({formatBytes(file.size)})
            </span>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setBytes(null);
                setPassword('');
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Change PDF
            </button>
          </div>

          <div>
            <label htmlFor="pdf-unlock-pwd" className="block text-xs font-semibold text-[#0F172A]">
              Current PDF Password
            </label>
            <input
              id="pdf-unlock-pwd"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter the authorized password for this PDF"
              className="input-field mt-1.5"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[#2563EB]"
            />
            <span>
              I confirm that I own this PDF document or have explicit authorization from the rights holder to remove its password protection.
            </span>
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleUnlock}
              disabled={processing}
              className="btn-primary px-5 py-2.5"
            >
              {processing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Unlock className="h-4 w-4" aria-hidden="true" />
              )}
              {processing ? 'Unlocking PDF...' : 'Unlock & Download PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. PDF WATERMARK TOOL (WITH REAL-TIME LIVE PDF PAGE PREVIEW)
 * ============================================================================ */

type PdfWatermarkPos =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'tiled';

type PdfWatermarkScope = 'all' | 'first' | 'odd' | 'even';

const WATERMARK_POS_GRID: Array<{ id: PdfWatermarkPos; label: string; short: string }> = [
  { id: 'top-left', label: 'Top Left', short: 'TL' },
  { id: 'top-center', label: 'Top Center', short: 'TC' },
  { id: 'top-right', label: 'Top Right', short: 'TR' },
  { id: 'middle-left', label: 'Middle Left', short: 'ML' },
  { id: 'center', label: 'Center', short: 'C' },
  { id: 'middle-right', label: 'Middle Right', short: 'MR' },
  { id: 'bottom-left', label: 'Bottom Left', short: 'BL' },
  { id: 'bottom-center', label: 'Bottom Center', short: 'BC' },
  { id: 'bottom-right', label: 'Bottom Right', short: 'BR' },
];

const WATERMARK_COLOR_PRESETS = ['#2563EB', '#DC2626', '#0F172A', '#475569', '#059669', '#7C3AED'];

function shouldApplyToPage(pageIndex1Based: number, scope: PdfWatermarkScope): boolean {
  if (scope === 'all') return true;
  if (scope === 'first') return pageIndex1Based === 1;
  if (scope === 'odd') return pageIndex1Based % 2 === 1;
  return pageIndex1Based % 2 === 0;
}

function getWatermarkCentersPdf(
  width: number,
  height: number,
  pos: PdfWatermarkPos,
  fontSize: number,
  textLen: number
): Array<{ cx: number; cy: number }> {
  if (pos === 'tiled') {
    const estW = Math.max(120, textLen * fontSize * 0.62);
    const stepX = Math.max(170, estW + fontSize * 1.8);
    const stepY = Math.max(120, fontSize * 3.1);
    const pts: Array<{ cx: number; cy: number }> = [];
    for (let y = stepY * 0.45; y < height + stepY * 0.25; y += stepY) {
      for (let x = stepX * 0.35; x < width + stepX * 0.25; x += stepX) {
        pts.push({ cx: x, cy: y });
      }
    }
    return pts;
  }

  const padX = Math.max(54, Math.min(width * 0.2, width * 0.16));
  const padY = Math.max(48, Math.min(height * 0.14, height * 0.12));

  const cx = pos.endsWith('left')
    ? padX
    : pos.endsWith('right')
    ? width - padX
    : width / 2;

  const cy = pos.startsWith('top')
    ? height - padY
    : pos.startsWith('bottom')
    ? padY
    : height / 2;

  return [{ cx, cy }];
}

export function PdfWatermarkTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [previewPage, setPreviewPage] = useState(1);
  const [pageSize, setPageSize] = useState<{ width: number; height: number }>({
    width: 595,
    height: 842,
  });
  const [renderingPreview, setRenderingPreview] = useState(false);

  const [text, setText] = useState('CONFIDENTIAL');
  const [position, setPosition] = useState<PdfWatermarkPos>('center');
  const [scope, setScope] = useState<PdfWatermarkScope>('all');
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(28);
  const [angle, setAngle] = useState(45);
  const [colorHex, setColorHex] = useState('#2563EB');
  const [processing, setProcessing] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadingTaskRef = useRef<ReturnType<typeof pdfjsLib.getDocument> | null>(null);

  useEffect(() => {
    return () => {
      void loadingTaskRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-watermark-tool/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded PDF from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render the selected PDF page onto canvas once per page switch (watermark overlay updates live at 60fps via SVG)
  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    const renderPage = async () => {
      if (!pdfDoc || !previewCanvasRef.current) return;
      setRenderingPreview(true);
      try {
        const page = await pdfDoc.getPage(previewPage);
        if (cancelled) return;
        const baseVp = page.getViewport({ scale: 1 });
        setPageSize({ width: baseVp.width, height: baseVp.height });

        const targetMaxW = 680;
        const renderScale = Math.min(2, Math.max(1, targetMaxW / baseVp.width));
        const vp = page.getViewport({ scale: renderScale });

        const canvas = previewCanvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        renderTask = page.render({ canvasContext: ctx, viewport: vp, canvas });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders when user switches pages rapidly
      } finally {
        if (!cancelled) setRenderingPreview(false);
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // no-op
      }
    };
  }, [pdfDoc, previewPage]);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.');
      return;
    }
    if (picked.size > MAX_PDF_BYTES) {
      setError('PDF exceeds 50 MB limit.');
      return;
    }
    try {
      const buf = await picked.arrayBuffer();
      await PDFDocument.load(buf);
      void loadingTaskRef.current?.destroy();
      const task = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) });
      loadingTaskRef.current = task;
      const loadedPdf = await task.promise;
      setFile(picked);
      setBytes(buf);
      setPdfDoc(loadedPdf);
      setNumPages(loadedPdf.numPages);
      setPreviewPage(1);
    } catch {
      setError('Unable to read this PDF. It may be encrypted or damaged.');
    }
  };

  const handleReset = () => {
    void loadingTaskRef.current?.destroy();
    loadingTaskRef.current = null;
    setPdfDoc(null);
    setFile(null);
    setBytes(null);
    setNumPages(0);
    setPreviewPage(1);
    setError(null);
  };

  const handleApply = async () => {
    if (convertBusyRef.current || processing || !file || !bytes) return;
    const cleanText = text.trim();
    if (!cleanText) {
      setError('Enter watermark text first.');
      return;
    }
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-watermark', (msg) => showToast(msg, 'info'));
    setProcessing(true);
    setError(null);
    try {
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const r = parseInt(colorHex.slice(1, 3), 16) / 255;
      const g = parseInt(colorHex.slice(3, 5), 16) / 255;
      const b = parseInt(colorHex.slice(5, 7), 16) / 255;
      const rad = (angle * Math.PI) / 180;
      const textWidth = font.widthOfTextAtSize(cleanText, fontSize);
      const halfW = textWidth / 2;
      const halfH = fontSize * 0.36;

      const pages = doc.getPages();
      pages.forEach((page, idx) => {
        if (!shouldApplyToPage(idx + 1, scope)) return;
        const { width, height } = page.getSize();
        const centers = getWatermarkCentersPdf(width, height, position, fontSize, cleanText.length);
        for (const { cx, cy } of centers) {
          const x = cx - halfW * Math.cos(rad) + halfH * Math.sin(rad);
          const y = cy - halfW * Math.sin(rad) - halfH * Math.cos(rad);
          page.drawText(cleanText, {
            x,
            y,
            size: fontSize,
            font,
            color: rgb(r, g, b),
            opacity: opacity / 100,
            rotate: degrees(angle),
          });
        }
      });

      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-watermarked.pdf`;
      downloadBlob(blob, outName);
      showToast(`Watermarked PDF saved (${outName})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.');
    } finally {
      convertBusyRef.current = false;
      setProcessing(false);
    }
  };

  const cleanPreviewText = text.trim();
  const pageHasWatermark = shouldApplyToPage(previewPage, scope);
  const previewCenters = cleanPreviewText && pageHasWatermark
    ? getWatermarkCentersPdf(pageSize.width, pageSize.height, position, fontSize, cleanPreviewText.length)
    : [];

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
          label="Drop a PDF document to preview and stamp a watermark live"
          hint="Real-time PDF page preview · Customize position, tiled grid, opacity, angle, size, and color"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          {/* File Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="truncate font-semibold text-[#0F172A]">
              {file.name}{' '}
              <span className="font-normal text-[#64748B] tabular-nums">
                · {numPages} {numPages === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
              </span>
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change PDF
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* LIVE INTERACTIVE PDF PAGE PREVIEW */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A]">
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
                  Live PDF Preview
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                    disabled={previewPage <= 1}
                    aria-label="Previous preview page"
                    className="rounded-md border border-slate-200 bg-white p-1 text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[80px] text-center font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                    Page {previewPage} / {numPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewPage((p) => Math.min(numPages, p + 1))}
                    disabled={previewPage >= numPages}
                    aria-label="Next preview page"
                    className="rounded-md border border-slate-200 bg-white p-1 text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="relative flex min-h-[380px] items-center justify-center bg-slate-100/80 p-4 sm:p-6">
                <div className="relative inline-block max-w-full overflow-hidden rounded-md bg-white shadow-lg ring-1 ring-slate-900/10">
                  <canvas
                    ref={previewCanvasRef}
                    className="block max-h-[520px] w-auto max-w-full h-auto"
                  />

                  {/* Exact 1:1 PDF-point coordinate SVG watermark layer */}
                  {previewCenters.length > 0 && (
                    <svg
                      viewBox={`0 0 ${pageSize.width} ${pageSize.height}`}
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full select-none"
                      aria-hidden="true"
                    >
                      {previewCenters.map((pt, i) => {
                        const svgY = pageSize.height - pt.cy;
                        return (
                          <text
                            key={i}
                            x={pt.cx}
                            y={svgY}
                            fill={colorHex}
                            fillOpacity={opacity / 100}
                            fontSize={fontSize}
                            fontWeight={700}
                            fontFamily="Helvetica, Arial, sans-serif"
                            textAnchor="middle"
                            dominantBaseline="central"
                            transform={`rotate(${-angle} ${pt.cx} ${svgY})`}
                          >
                            {cleanPreviewText}
                          </text>
                        );
                      })}
                    </svg>
                  )}

                  {renderingPreview && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
                      <Loader2 className="h-6 w-6 animate-spin text-[#2563EB]" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2 text-[11px] text-[#64748B]">
                <span>
                  {pageHasWatermark
                    ? `Showing "${position === 'tiled' ? 'Tiled Grid' : position.replace('-', ' ')}" · ${fontSize}pt · ${opacity}% · ${angle}°`
                    : `Watermark skipped on Page ${previewPage} (${scope === 'first' ? 'First page only' : `${scope} pages only`})`}
                </span>
                <span className="font-mono tabular-nums">
                  {Math.round(pageSize.width)} × {Math.round(pageSize.height)} pt
                </span>
              </div>
            </div>

            {/* WATERMARK CONTROLS */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div>
                <label htmlFor="pdf-wm-text" className="block text-xs font-semibold text-[#0F172A]">
                  Watermark Text
                </label>
                <input
                  id="pdf-wm-text"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="CONFIDENTIAL / DRAFT / YOUR BRAND"
                  className="input-field mt-1.5 text-sm"
                />
              </div>

              {/* Placement Picker (3x3 Grid + Tiled) */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A]">Placement on Page</span>
                  <button
                    type="button"
                    onClick={() => setPosition('tiled')}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      position === 'tiled'
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-slate-300'
                    }`}
                  >
                    Repeat / Tiled
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-2">
                  {WATERMARK_POS_GRID.map((cell) => {
                    const active = position === cell.id;
                    return (
                      <button
                        key={cell.id}
                        type="button"
                        onClick={() => setPosition(cell.id)}
                        title={cell.label}
                        className={`flex flex-col items-center justify-center rounded-md border py-2 text-[11px] font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-xs'
                            : 'border-slate-200 bg-white text-[#475569] hover:border-[#2563EB]/50 hover:text-[#2563EB]'
                        }`}
                      >
                        <span>{cell.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Picker + Swatches */}
              <div>
                <label htmlFor="pdf-wm-color" className="block text-xs font-semibold text-[#0F172A]">
                  Watermark Color
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <input
                    id="pdf-wm-color"
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="h-9 w-11 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                  />
                  {WATERMARK_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColorHex(hex)}
                      aria-label={`Select color ${hex}`}
                      className={`h-7 w-7 rounded-md border-2 transition-transform hover:scale-105 cursor-pointer ${
                        colorHex.toUpperCase() === hex ? 'border-[#0F172A] scale-105' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <span className="ml-auto font-mono text-[11px] text-[#64748B]">
                    {colorHex.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Size Slider */}
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="pdf-wm-size" className="font-semibold text-[#0F172A]">Font Size</label>
                  <span className="font-mono font-semibold text-[#2563EB] tabular-nums">{fontSize}pt</span>
                </div>
                <input
                  id="pdf-wm-size"
                  type="range"
                  min={14}
                  max={96}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="mt-2 w-full accent-[#2563EB]"
                />
              </div>

              {/* Opacity Slider */}
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="pdf-wm-op" className="font-semibold text-[#0F172A]">Opacity</label>
                  <span className="font-mono font-semibold text-[#2563EB] tabular-nums">{opacity}%</span>
                </div>
                <input
                  id="pdf-wm-op"
                  type="range"
                  min={5}
                  max={90}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  className="mt-2 w-full accent-[#2563EB]"
                />
              </div>

              {/* Rotation Angle Slider + Quick Presets */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="pdf-wm-angle" className="font-semibold text-[#0F172A]">Rotation Angle</label>
                  <div className="flex items-center gap-1">
                    {[-45, 0, 45].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAngle(preset)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold cursor-pointer ${
                          angle === preset
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-100 text-[#475569] hover:bg-slate-200'
                        }`}
                      >
                        {preset}°
                      </button>
                    ))}
                    <span className="ml-1 font-mono font-semibold text-[#2563EB] tabular-nums w-9 text-right">
                      {angle}°
                    </span>
                  </div>
                </div>
                <input
                  id="pdf-wm-angle"
                  type="range"
                  min={-90}
                  max={90}
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  className="mt-2 w-full accent-[#2563EB]"
                />
              </div>

              {/* Apply to Pages Scope */}
              <div>
                <label htmlFor="pdf-wm-scope" className="block text-xs font-semibold text-[#0F172A]">
                  Apply To Pages
                </label>
                <select
                  id="pdf-wm-scope"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as PdfWatermarkScope)}
                  className="input-field mt-1.5 text-sm"
                >
                  <option value="all">All Pages ({numPages})</option>
                  <option value="first">First Page Only</option>
                  <option value="odd">Odd Pages (1, 3, 5...)</option>
                  <option value="even">Even Pages (2, 4, 6...)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleApply}
                disabled={processing}
                className="btn-primary w-full py-2.5"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Stamp className="h-4 w-4" aria-hidden="true" />
                )}
                {processing ? 'Applying Watermark...' : 'Apply Watermark & Download PDF'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. PDF PAGE NUMBERING (WITH REAL-TIME LIVE PDF PAGE PREVIEW)
 * ============================================================================ */

type NumberPos =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';
type NumberStyle = 'n' | 'page-n-of-t' | 'n-slash-t';

const PAGE_NUM_POS_OPTIONS: Array<{ id: NumberPos; label: string }> = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
];

export function PdfPageNumberingTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewPage, setPreviewPage] = useState(1);
  const [pageSize, setPageSize] = useState<{ width: number; height: number }>({
    width: 595,
    height: 842,
  });
  const [renderingPreview, setRenderingPreview] = useState(false);

  const [pos, setPos] = useState<NumberPos>('bottom-center');
  const [style, setStyle] = useState<NumberStyle>('page-n-of-t');
  const [startNum, setStartNum] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [marginPt, setMarginPt] = useState(28);
  const [processing, setProcessing] = useState(false);
  const convertBusyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadingTaskRef = useRef<ReturnType<typeof pdfjsLib.getDocument> | null>(null);

  useEffect(() => {
    return () => {
      void loadingTaskRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    const handoff = consumeToolHandoff('/pdf-page-numbering/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded PDF from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    const renderPage = async () => {
      if (!pdfDoc || !previewCanvasRef.current) return;
      setRenderingPreview(true);
      try {
        const page = await pdfDoc.getPage(previewPage);
        if (cancelled) return;
        const baseVp = page.getViewport({ scale: 1 });
        setPageSize({ width: baseVp.width, height: baseVp.height });

        const targetMaxW = 640;
        const renderScale = Math.min(2, Math.max(1, targetMaxW / baseVp.width));
        const vp = page.getViewport({ scale: renderScale });
        const canvas = previewCanvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        renderTask = page.render({ canvasContext: ctx, viewport: vp, canvas });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders
      } finally {
        if (!cancelled) setRenderingPreview(false);
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // no-op
      }
    };
  }, [pdfDoc, previewPage]);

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
      void loadingTaskRef.current?.destroy();
      const task = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) });
      loadingTaskRef.current = task;
      const loadedPdf = await task.promise;
      setFile(picked);
      setBytes(buf);
      setPdfDoc(loadedPdf);
      setPageCount(doc.getPageCount());
      setPreviewPage(1);
    } catch {
      setError('Could not load this PDF.');
    }
  };

  const formatPageLabel = (pageIndex0: number, total: number) => {
    const n = startNum + pageIndex0;
    const endN = startNum + total - 1;
    if (style === 'n') return String(n);
    if (style === 'n-slash-t') return `${n} / ${endN}`;
    return `Page ${n} of ${endN}`;
  };

  const handleAddNumbers = async () => {
    if (convertBusyRef.current || processing || !file || !bytes) return;
    convertBusyRef.current = true;
    triggerPdfConvertRedirect('pdf-page-numbering', (msg) => showToast(msg, 'info'));
    setProcessing(true);
    setError(null);
    try {
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((page, idx) => {
        const label = formatPageLabel(idx, total);
        const { width, height } = page.getSize();
        const textW = font.widthOfTextAtSize(label, fontSize);
        const x = pos.endsWith('left')
          ? marginPt
          : pos.endsWith('right')
          ? width - textW - marginPt
          : (width - textW) / 2;
        const y = pos.startsWith('top') ? height - marginPt : marginPt;

        page.drawText(label, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(0.15, 0.2, 0.28),
        });
      });

      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-numbered.pdf`;
      downloadBlob(blob, outName);
      showToast(`Numbered ${total} pages (${outName})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add page numbers.');
    } finally {
      convertBusyRef.current = false;
      setProcessing(false);
    }
  };

  const previewLabel = formatPageLabel(previewPage - 1, Math.max(1, pageCount));
  const svgTextAnchor = pos.endsWith('left')
    ? 'start'
    : pos.endsWith('right')
    ? 'end'
    : 'middle';
  const svgX = pos.endsWith('left')
    ? marginPt
    : pos.endsWith('right')
    ? pageSize.width - marginPt
    : pageSize.width / 2;
  const svgY = pos.startsWith('top') ? marginPt : pageSize.height - marginPt;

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
          label="Drop a PDF file to preview and add clean page numbers"
          hint="Live PDF page preview · Choose position, format (1, 1/N, Page 1 of N), margin, and starting number"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="truncate font-semibold text-[#0F172A]">
              {file.name}{' '}
              <span className="font-normal text-[#64748B] tabular-nums">
                ({pageCount} {pageCount === 1 ? 'page' : 'pages'})
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                void loadingTaskRef.current?.destroy();
                loadingTaskRef.current = null;
                setPdfDoc(null);
                setFile(null);
                setBytes(null);
                setPageCount(0);
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change PDF
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* LIVE PAGE NUMBERING PREVIEW */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A]">
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
                  Live Page Number Preview
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                    disabled={previewPage <= 1}
                    aria-label="Previous preview page"
                    className="rounded-md border border-slate-200 bg-white p-1 text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[80px] text-center font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                    Page {previewPage} / {pageCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewPage((p) => Math.min(pageCount, p + 1))}
                    disabled={previewPage >= pageCount}
                    aria-label="Next preview page"
                    className="rounded-md border border-slate-200 bg-white p-1 text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="relative flex min-h-[380px] items-center justify-center bg-slate-100/80 p-4 sm:p-6">
                <div className="relative inline-block max-w-full overflow-hidden rounded-md bg-white shadow-lg ring-1 ring-slate-900/10">
                  <canvas
                    ref={previewCanvasRef}
                    className="block max-h-[500px] w-auto max-w-full h-auto"
                  />

                  <svg
                    viewBox={`0 0 ${pageSize.width} ${pageSize.height}`}
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full select-none"
                    aria-hidden="true"
                  >
                    <text
                      x={svgX}
                      y={svgY}
                      fill="#263347"
                      fontSize={fontSize}
                      fontFamily="Helvetica, Arial, sans-serif"
                      textAnchor={svgTextAnchor}
                    >
                      {previewLabel}
                    </text>
                    {/* Subtle location highlight pill around active page number so it is easy to spot */}
                    <circle
                      cx={
                        pos.endsWith('left')
                          ? svgX - 6
                          : pos.endsWith('right')
                          ? svgX + 6
                          : svgX
                      }
                      cy={pos.startsWith('top') ? svgY + 8 : svgY - fontSize - 4}
                      r={2.5}
                      fill="#2563EB"
                      opacity={0.65}
                    />
                  </svg>

                  {renderingPreview && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
                      <Loader2 className="h-6 w-6 animate-spin text-[#2563EB]" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2 text-[11px] text-[#64748B]">
                <span>
                  Preview label: <strong className="font-mono text-[#0F172A]">&ldquo;{previewLabel}&rdquo;</strong>
                </span>
                <span className="capitalize">{pos.replace('-', ' ')} · {fontSize}pt</span>
              </div>
            </div>

            {/* CONTROLS */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div>
                <span className="block text-xs font-semibold text-[#0F172A]">Position on Page</span>
                <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-2">
                  {PAGE_NUM_POS_OPTIONS.map((opt) => {
                    const active = pos === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPos(opt.id)}
                        className={`rounded-md border py-2 text-[11px] font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-xs'
                            : 'border-slate-200 bg-white text-[#475569] hover:border-[#2563EB]/50 hover:text-[#2563EB]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="pn-style" className="block text-xs font-semibold text-[#0F172A]">Format</label>
                <select
                  id="pn-style"
                  value={style}
                  onChange={(e) => setStyle(e.target.value as NumberStyle)}
                  className="input-field mt-1.5 text-sm"
                >
                  <option value="page-n-of-t">Page {startNum} of {startNum + pageCount - 1}</option>
                  <option value="n-slash-t">{startNum} / {startNum + pageCount - 1}</option>
                  <option value="n">{startNum}, {startNum + 1}, {startNum + 2}...</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pn-start" className="block text-xs font-semibold text-[#0F172A]">Start Number</label>
                  <input
                    id="pn-start"
                    type="number"
                    min={1}
                    value={startNum}
                    onChange={(e) => setStartNum(Math.max(1, Number(e.target.value) || 1))}
                    className="input-field mt-1.5 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="pn-size" className="block text-xs font-semibold text-[#0F172A]">Font Size (pt)</label>
                  <input
                    id="pn-size"
                    type="number"
                    min={8}
                    max={28}
                    value={fontSize}
                    onChange={(e) => setFontSize(Math.min(28, Math.max(8, Number(e.target.value) || 11)))}
                    className="input-field mt-1.5 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="pn-margin" className="font-semibold text-[#0F172A]">Edge Margin</label>
                  <span className="font-mono font-semibold text-[#2563EB] tabular-nums">{marginPt}pt</span>
                </div>
                <input
                  id="pn-margin"
                  type="range"
                  min={14}
                  max={72}
                  value={marginPt}
                  onChange={(e) => setMarginPt(Number(e.target.value))}
                  className="mt-2 w-full accent-[#2563EB]"
                />
              </div>

              <button
                type="button"
                onClick={handleAddNumbers}
                disabled={processing}
                className="btn-primary w-full py-2.5"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Hash className="h-4 w-4" aria-hidden="true" />
                )}
                {processing ? 'Adding Page Numbers...' : 'Add Page Numbers & Download'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 5. PDF VIEWER
 * ============================================================================ */

export function PdfViewerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1.25);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data }).promise;
      setFile(picked);
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNum(1);
    } catch {
      setError('Could not render this PDF document.');
    }
  };

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (!pdfDoc || !canvasRef.current) return;
      const page = await pdfDoc.getPage(pageNum);
      if (cancelled) return;
      const viewport = page.getViewport({ scale: zoom });
      const canvas = canvasRef.current;
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    };
    render();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, zoom]);

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF document here to open and read privately"
          hint="Instant in-browser PDF.js viewer with zoom and page navigation"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                disabled={pageNum <= 1}
                aria-label="Previous page"
                className="btn-secondary p-2"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                Page {pageNum} / {numPages}
              </span>
              <button
                type="button"
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                disabled={pageNum >= numPages}
                aria-label="Next page"
                className="btn-secondary p-2"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                aria-label="Zoom out"
                className="btn-secondary p-2"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="font-mono text-xs font-semibold text-[#475569] tabular-nums w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                aria-label="Zoom in"
                className="btn-secondary p-2"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPdfDoc(null);
                }}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Close
              </button>
            </div>
          </div>

          <div className="flex justify-center overflow-auto rounded-xl border border-slate-200 bg-slate-200/70 p-4 max-h-[680px]">
            <canvas ref={canvasRef} className="shadow-md rounded bg-white" />
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 6. PDF TEXT EXTRACTOR
 * ============================================================================ */

export function PdfTextExtractorTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [extracted, setExtracted] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setExtracted('');
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }

    setExtracting(true);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const loadingTask = pdfjsLib.getDocument({ data });
      const pdfDoc = await loadingTask.promise;
      const chunks: string[] = [];

      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const content = await page.getTextContent();
        const pageLines = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        chunks.push(`--- Page ${p} ---\n${pageLines || '(No selectable text on this page)'}`);
      }

      await loadingTask.destroy();
      setFile(picked);
      setPageCount(pdfDoc.numPages);
      setExtracted(chunks.join('\n\n'));
      showToast(`Extracted text from ${pdfDoc.numPages} pages`);
    } catch {
      setError('Could not extract text from this PDF.');
    } finally {
      setExtracting(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!file ? (
        <FileDropzone
          accept="application/pdf,.pdf"
          disabled={extracting}
          label={extracting ? 'Extracting text...' : 'Drop a PDF file to extract all selectable text'}
          hint="Extracts page-by-page text locally via PDF.js · Copy or export as .txt"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A]">
              <FileText className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              {file.name} · {pageCount} pages · {extracted.length.toLocaleString()} characters
            </span>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setExtracted('');
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Change PDF
            </button>
          </div>

          <textarea
            rows={13}
            readOnly
            value={extracted}
            aria-label="Extracted PDF text"
            className="input-field min-h-[280px] resize-y bg-[#F8FAFC] font-mono text-xs leading-relaxed"
          />

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([extracted], { type: 'text/plain;charset=utf-8' });
                downloadBlob(blob, `${sanitizeBaseName(file.name)}.txt`);
                showToast('Downloaded TXT file');
              }}
              className="btn-secondary text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download .TXT
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextToClipboard(extracted);
                if (ok) showToast('Extracted text copied');
              }}
              className="btn-primary text-xs"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy All Text
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
