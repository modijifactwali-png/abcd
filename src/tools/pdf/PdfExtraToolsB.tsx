import { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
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
import { useToast } from '../../lib/toast';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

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
  const [error, setError] = useState<string | null>(null);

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
    if (!file || !bytes) return;
    if (userPassword.length < 4) {
      setError('Enter an open password of at least 4 characters.');
      return;
    }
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
    if (!file || !bytes) return;
    if (!authorized) {
      setError('Please confirm that you own or are authorized to modify this PDF document.');
      return;
    }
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
 * 3. PDF WATERMARK TOOL
 * ============================================================================ */

export function PdfWatermarkTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(25);
  const [angle, setAngle] = useState(45);
  const [colorHex, setColorHex] = useState('#2563EB');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      await PDFDocument.load(buf);
      setFile(picked);
      setBytes(buf);
    } catch {
      setError('Unable to read this PDF.');
    }
  };

  const handleApply = async () => {
    if (!file || !bytes) return;
    if (!text.trim()) {
      setError('Enter watermark text first.');
      return;
    }
    setProcessing(true);
    setError(null);
    try {
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const r = parseInt(colorHex.slice(1, 3), 16) / 255;
      const g = parseInt(colorHex.slice(3, 5), 16) / 255;
      const b = parseInt(colorHex.slice(5, 7), 16) / 255;

      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text.trim(), fontSize);
        page.drawText(text.trim(), {
          x: Math.max(20, (width - textWidth * Math.cos((angle * Math.PI) / 180)) / 2),
          y: height / 2,
          size: fontSize,
          font,
          color: rgb(r, g, b),
          opacity: opacity / 100,
          rotate: degrees(angle),
        });
      }

      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const outName = `${sanitizeBaseName(file.name)}-watermarked.pdf`;
      downloadBlob(blob, outName);
      showToast(`Watermarked PDF saved (${outName})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.');
    } finally {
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
          label="Drop a PDF document to stamp a text watermark on every page"
          hint="Customizable text, opacity, angle, size, and color · Processed locally"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="font-semibold text-[#0F172A]">{file.name}</span>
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

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="pdf-wm-text" className="block text-xs font-semibold text-[#0F172A]">
                Watermark Text
              </label>
              <input
                id="pdf-wm-text"
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="input-field mt-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pdf-wm-color" className="block text-xs font-semibold text-[#0F172A]">
                Color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="pdf-wm-color"
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-10 w-12 rounded border border-slate-300 bg-white p-0.5"
                />
                <span className="font-mono text-xs text-[#475569]">{colorHex.toUpperCase()}</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="pdf-wm-size" className="font-semibold text-[#0F172A]">Size</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{fontSize}pt</span>
              </div>
              <input
                id="pdf-wm-size"
                type="range"
                min={14}
                max={96}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="mt-3 w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="pdf-wm-op" className="font-semibold text-[#0F172A]">Opacity</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{opacity}%</span>
              </div>
              <input
                id="pdf-wm-op"
                type="range"
                min={5}
                max={80}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="mt-3 w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="pdf-wm-angle" className="font-semibold text-[#0F172A]">Angle</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{angle}°</span>
              </div>
              <input
                id="pdf-wm-angle"
                type="range"
                min={-90}
                max={90}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="mt-3 w-full accent-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="button" onClick={handleApply} disabled={processing} className="btn-primary px-5 py-2.5">
              <Stamp className="h-4 w-4" aria-hidden="true" />
              {processing ? 'Applying Watermark...' : 'Apply Watermark & Download'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. PDF PAGE NUMBERING
 * ============================================================================ */

type NumberPos = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right';
type NumberStyle = 'n' | 'page-n-of-t' | 'n-slash-t';

export function PdfPageNumberingTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pos, setPos] = useState<NumberPos>('bottom-center');
  const [style, setStyle] = useState<NumberStyle>('page-n-of-t');
  const [startNum, setStartNum] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setFile(picked);
      setBytes(buf);
      setPageCount(doc.getPageCount());
    } catch {
      setError('Could not load this PDF.');
    }
  };

  const handleAddNumbers = async () => {
    if (!file || !bytes) return;
    setProcessing(true);
    setError(null);
    try {
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((page, idx) => {
        const n = startNum + idx;
        const label =
          style === 'n'
            ? String(n)
            : style === 'n-slash-t'
            ? `${n} / ${startNum + total - 1}`
            : `Page ${n} of ${startNum + total - 1}`;

        const { width, height } = page.getSize();
        const textW = font.widthOfTextAtSize(label, fontSize);
        const margin = 28;
        const x = pos.endsWith('left')
          ? margin
          : pos.endsWith('right')
          ? width - textW - margin
          : (width - textW) / 2;
        const y = pos.startsWith('top') ? height - margin : margin;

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
          label="Drop a PDF file to add clean page numbers"
          hint="Choose position, format (1, 1/N, Page 1 of N), and starting number"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <span className="font-semibold text-[#0F172A]">
              {file.name} ({pageCount} pages)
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

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="pn-pos" className="block text-xs font-semibold text-[#0F172A]">Position</label>
              <select
                id="pn-pos"
                value={pos}
                onChange={(e) => setPos(e.target.value as NumberPos)}
                className="input-field mt-1.5 text-sm"
              >
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-center">Top Center</option>
                <option value="top-right">Top Right</option>
              </select>
            </div>
            <div>
              <label htmlFor="pn-style" className="block text-xs font-semibold text-[#0F172A]">Format</label>
              <select
                id="pn-style"
                value={style}
                onChange={(e) => setStyle(e.target.value as NumberStyle)}
                className="input-field mt-1.5 text-sm"
              >
                <option value="page-n-of-t">Page 1 of {pageCount}</option>
                <option value="n-slash-t">1 / {pageCount}</option>
                <option value="n">1, 2, 3...</option>
              </select>
            </div>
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
                max={24}
                value={fontSize}
                onChange={(e) => setFontSize(Math.min(24, Math.max(8, Number(e.target.value) || 11)))}
                className="input-field mt-1.5 font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="button" onClick={handleAddNumbers} disabled={processing} className="btn-primary px-5 py-2.5">
              <Hash className="h-4 w-4" aria-hidden="true" />
              {processing ? 'Adding Page Numbers...' : 'Add Page Numbers & Download'}
            </button>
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
