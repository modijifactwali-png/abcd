import { useEffect, useState } from 'react';
import {
  Download,
  RotateCcw,
  AlertCircle,
  ShieldCheck,
  Copy,
  Image as ImageIcon,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  copyTextToClipboard,
  downloadBlob,
  formatBytes,
  loadImageElement,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { consumeToolHandoff } from '../../lib/toolHandoff';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 1. IMAGE METADATA VIEWER (with real JPEG EXIF binary parser + strip export)
 * ============================================================================ */

interface MetadataEntry {
  label: string;
  value: string;
  group: 'File' | 'Image' | 'EXIF';
}

const EXIF_TAGS: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'Date / Time Modified',
  0x013b: 'Artist',
  0x8298: 'Copyright',
  0x9003: 'Date Taken (Original)',
  0x829a: 'Exposure Time',
  0x829d: 'F-Number (Aperture)',
  0x8827: 'ISO Speed',
  0x920a: 'Focal Length',
};

function readExifString(view: DataView, offset: number, count: number): string {
  let out = '';
  const end = Math.min(view.byteLength, offset + count);
  for (let i = offset; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    if (code >= 32 && code <= 126) out += String.fromCharCode(code);
  }
  return out.trim();
}

function parseJpegExif(buffer: ArrayBuffer): MetadataEntry[] {
  const view = new DataView(buffer);
  const results: MetadataEntry[] = [];
  if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
    return results;
  }

  let offset = 2;
  while (offset + 4 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    const marker = view.getUint8(offset + 1);
    if (marker === 0xd9 || marker === 0xda) break;
    const segmentLength = view.getUint16(offset + 2, false);
    if (segmentLength < 2) break;

    if (marker === 0xe1 && offset + 10 < view.byteLength) {
      const header = readExifString(view, offset + 4, 6);
      if (header === 'Exif') {
        const tiffStart = offset + 10;
        const littleEndian = view.getUint16(tiffStart, false) === 0x4949;
        const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
        const readIfd = (ifdPos: number) => {
          if (ifdPos + 2 > view.byteLength) return;
          const entries = view.getUint16(ifdPos, littleEndian);
          for (let i = 0; i < entries; i++) {
            const entryPos = ifdPos + 2 + i * 12;
            if (entryPos + 12 > view.byteLength) break;
            const tag = view.getUint16(entryPos, littleEndian);
            const type = view.getUint16(entryPos + 2, littleEndian);
            const count = view.getUint32(entryPos + 4, littleEndian);
            const valOffset = entryPos + 8;

            if (tag === 0x8769) {
              const subOffset = view.getUint32(valOffset, littleEndian);
              readIfd(tiffStart + subOffset);
              continue;
            }
            if (tag === 0x8825) {
              results.push({
                label: 'GPS EXIF Block',
                value: 'Present (strip metadata before sharing publicly)',
                group: 'EXIF',
              });
              continue;
            }

            const label = EXIF_TAGS[tag];
            if (!label) continue;

            let formatted = '';
            if (type === 2) {
              const strOff =
                count > 4 ? tiffStart + view.getUint32(valOffset, littleEndian) : valOffset;
              formatted = readExifString(view, strOff, count);
            } else if (type === 3) {
              formatted = String(view.getUint16(valOffset, littleEndian));
            } else if (type === 4) {
              formatted = String(view.getUint32(valOffset, littleEndian));
            } else if (type === 5) {
              const ratOff = tiffStart + view.getUint32(valOffset, littleEndian);
              if (ratOff + 8 <= view.byteLength) {
                const num = view.getUint32(ratOff, littleEndian);
                const den = view.getUint32(ratOff + 4, littleEndian);
                if (den !== 0) {
                  if (tag === 0x829a && num < den) {
                    formatted = `1/${Math.round(den / num)} s`;
                  } else if (tag === 0x829d) {
                    formatted = `f/${(num / den).toFixed(1)}`;
                  } else if (tag === 0x920a) {
                    formatted = `${(num / den).toFixed(1)} mm`;
                  } else {
                    formatted = (num / den).toFixed(2);
                  }
                }
              }
            }

            if (formatted) {
              results.push({ label, value: formatted, group: 'EXIF' });
            }
          }
        };

        readIfd(tiffStart + firstIfdOffset);
        break;
      }
    }
    offset += 2 + segmentLength;
  }

  return results;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function ImageMetadataViewerTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [entries, setEntries] = useState<MetadataEntry[]>([]);
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);

    if (!ACCEPTED_IMAGE_TYPES.includes(picked.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      setError('Unsupported format. Please upload a JPG, JPEG, PNG, or WebP image.');
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setError(`Image exceeds 25 MB limit (${formatBytes(picked.size)}).`);
      return;
    }

    try {
      const { img, objectUrl } = await loadImageElement(picked);
      const buf = await picked.arrayBuffer();
      const exif = parseJpegExif(buf);
      const divisor = gcd(img.naturalWidth, img.naturalHeight) || 1;
      const mp = ((img.naturalWidth * img.naturalHeight) / 1_000_000).toFixed(2);

      const list: MetadataEntry[] = [
        { label: 'File Name', value: picked.name, group: 'File' },
        { label: 'MIME Type', value: picked.type || 'Unknown', group: 'File' },
        { label: 'File Size', value: `${formatBytes(picked.size)} (${picked.size.toLocaleString()} bytes)`, group: 'File' },
        { label: 'Last Modified', value: new Date(picked.lastModified).toLocaleString(), group: 'File' },
        { label: 'Dimensions', value: `${img.naturalWidth} × ${img.naturalHeight} px`, group: 'Image' },
        { label: 'Aspect Ratio', value: `${img.naturalWidth / divisor}:${img.naturalHeight / divisor} (${(img.naturalWidth / img.naturalHeight).toFixed(2)})`, group: 'Image' },
        { label: 'Megapixels', value: `${mp} MP`, group: 'Image' },
        { label: 'Orientation', value: img.naturalWidth >= img.naturalHeight ? 'Landscape / Square' : 'Portrait', group: 'Image' },
        ...exif,
      ];

      setFile(picked);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return objectUrl;
      });
      setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
      setEntries(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read image metadata.');
    }
  };

  const handleStripAndDownload = async () => {
    if (!file || !previewUrl || !dimensions) return;
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.src = previewUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = dimensions.w;
    canvas.height = dimensions.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    const mime = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, mime === 'image/png' ? undefined : 0.94)
    );
    if (!blob) return;
    const outName = `${sanitizeBaseName(file.name)}-clean.${ext}`;
    downloadBlob(blob, outName);
    showToast(`Downloaded metadata-free copy (${outName})`);
  };

  const handleCopyJson = async () => {
    const obj = Object.fromEntries(entries.map((e) => [e.label, e.value]));
    const ok = await copyTextToClipboard(JSON.stringify(obj, null, 2));
    if (ok) showToast('Metadata copied as JSON');
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setEntries([]);
    setDimensions(null);
    setError(null);
  };

  const exifCount = entries.filter((e) => e.group === 'EXIF').length;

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
          accept="image/jpeg,image/png,image/webp"
          label="Drop a JPG, PNG, or WebP image to inspect its metadata & EXIF tags"
          hint="Reads dimensions, file details, and embedded JPEG EXIF tags locally"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-12">
            <div className="md:col-span-4 space-y-3">
              <div className="checkerboard-bg flex h-56 items-center justify-center overflow-hidden rounded-xl border border-slate-200 p-3">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt={file.name}
                    className="max-h-full max-w-full object-contain rounded"
                  />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <button type="button" onClick={handleStripAndDownload} className="btn-primary w-full text-xs py-2.5">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Download Clean (EXIF Stripped)
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={handleCopyJson} className="btn-secondary text-xs py-2">
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy JSON
                  </button>
                  <button type="button" onClick={handleReset} className="btn-secondary text-xs py-2">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[#64748B]">
                      <th className="px-4 py-2.5 font-semibold">Property</th>
                      <th className="px-4 py-2.5 font-semibold">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entries.map((entry, idx) => (
                      <tr key={`${entry.label}-${idx}`}>
                        <td className="px-4 py-2.5 font-medium text-[#475569] whitespace-nowrap">
                          {entry.label}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#0F172A] break-all">
                          {entry.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {exifCount === 0 && (
                <p className="text-xs text-[#64748B]">
                  No embedded JPEG EXIF camera or GPS tags were detected in this image file.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. IMAGE WATERMARK TOOL
 * ============================================================================ */

type WatermarkPos = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center' | 'tiled';

export function ImageWatermarkTool() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [imgObj, setImgObj] = useState<HTMLImageElement | null>(null);
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [text, setText] = useState('© Toolixoo');
  const [fontSize, setFontSize] = useState(36);
  const [opacity, setOpacity] = useState(45);
  const [color, setColor] = useState('#FFFFFF');
  const [rotation, setRotation] = useState(-25);
  const [position, setPosition] = useState<WatermarkPos>('bottom-right');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (srcUrl) URL.revokeObjectURL(srcUrl);
    };
  }, [srcUrl]);

  useEffect(() => {
    const handoff = consumeToolHandoff('/image-watermark-tool/');
    if (handoff) {
      void handleFiles([handoff.file]);
      showToast(`Loaded image from ${handoff.fromTool}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    if (!ACCEPTED_IMAGE_TYPES.includes(picked.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      setError('Unsupported format. Upload JPG, PNG, or WebP.');
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setError('Image exceeds 25 MB maximum.');
      return;
    }
    try {
      const { img, objectUrl } = await loadImageElement(picked);
      setFile(picked);
      setImgObj(img);
      setSrcUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return objectUrl;
      });
      setFontSize(Math.max(18, Math.min(96, Math.round(img.naturalWidth * 0.045))));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const renderCanvas = (): HTMLCanvasElement | null => {
    if (!imgObj) return null;
    const canvas = document.createElement('canvas');
    canvas.width = imgObj.naturalWidth;
    canvas.height = imgObj.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(imgObj, 0, 0);

    const wmText = text.trim();
    if (!wmText) return canvas;

    ctx.save();
    ctx.globalAlpha = opacity / 100;
    ctx.fillStyle = color;
    ctx.font = `700 ${fontSize}px Manrope, Plus Jakarta Sans, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 4;

    const pad = Math.max(24, Math.round(fontSize * 0.8));

    if (position === 'tiled') {
      const metrics = ctx.measureText(wmText);
      const stepX = Math.max(180, metrics.width + fontSize * 2.5);
      const stepY = Math.max(120, fontSize * 3.2);
      const rad = (rotation * Math.PI) / 180;
      ctx.textAlign = 'center';
      for (let y = -canvas.height; y < canvas.height * 2; y += stepY) {
        for (let x = -canvas.width; x < canvas.width * 2; x += stepX) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rad);
          ctx.fillText(wmText, 0, 0);
          ctx.restore();
        }
      }
    } else if (position === 'center') {
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.textAlign = 'center';
      ctx.fillText(wmText, 0, 0);
    } else {
      const isRight = position.endsWith('right');
      const isBottom = position.startsWith('bottom');
      ctx.textAlign = isRight ? 'right' : 'left';
      const x = isRight ? canvas.width - pad : pad;
      const y = isBottom ? canvas.height - pad : pad;
      ctx.fillText(wmText, x, y);
    }

    ctx.restore();
    return canvas;
  };

  useEffect(() => {
    const canvas = renderCanvas();
    if (!canvas) {
      setPreviewUrl(null);
      return;
    }
    setPreviewUrl(canvas.toDataURL('image/png'));
  }, [imgObj, text, fontSize, opacity, color, rotation, position]);

  const handleDownload = async () => {
    if (!file) return;
    const canvas = renderCanvas();
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    );
    if (!blob) return;
    const filename = `${sanitizeBaseName(file.name)}-watermarked.png`;
    downloadBlob(blob, filename);
    showToast(`Downloaded ${filename}`);
  };

  const handleReset = () => {
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    setFile(null);
    setImgObj(null);
    setSrcUrl(null);
    setPreviewUrl(null);
    setError(null);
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
          accept="image/jpeg,image/png,image/webp"
          label="Drop an image here to add a custom text watermark"
          hint="Supports single corner, center, or diagonal tiled watermarks · 100% browser-based"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="wm-text" className="block text-xs font-semibold text-[#0F172A]">
                Watermark Text
              </label>
              <input
                id="wm-text"
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="input-field mt-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="wm-pos" className="block text-xs font-semibold text-[#0F172A]">
                Placement
              </label>
              <select
                id="wm-pos"
                value={position}
                onChange={(e) => setPosition(e.target.value as WatermarkPos)}
                className="input-field mt-1.5 text-sm"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
                <option value="center">Center</option>
                <option value="tiled">Tiled Pattern</option>
              </select>
            </div>

            <div>
              <label htmlFor="wm-color" className="block text-xs font-semibold text-[#0F172A]">
                Text Color
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  id="wm-color"
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
                <span className="font-mono text-xs text-[#475569]">{color.toUpperCase()}</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="wm-size" className="font-semibold text-[#0F172A]">Font Size</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{fontSize}px</span>
              </div>
              <input
                id="wm-size"
                type="range"
                min={12}
                max={160}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="wm-opacity" className="font-semibold text-[#0F172A]">Opacity</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{opacity}%</span>
              </div>
              <input
                id="wm-opacity"
                type="range"
                min={10}
                max={100}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="wm-rot" className="font-semibold text-[#0F172A]">
                  Angle (Center / Tiled)
                </label>
                <span className="font-mono text-[#2563EB] tabular-nums">{rotation}°</span>
              </div>
              <input
                id="wm-rot"
                type="range"
                min={-90}
                max={90}
                value={rotation}
                disabled={position !== 'center' && position !== 'tiled'}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#2563EB] disabled:opacity-40"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                <ImageIcon className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                Live Watermark Preview
              </span>
              <span className="font-mono text-[#64748B] tabular-nums">
                {imgObj?.naturalWidth} × {imgObj?.naturalHeight}px
              </span>
            </div>
            <div className="checkerboard-bg flex max-h-[420px] items-center justify-center p-4">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Watermarked image preview"
                  className="max-h-[380px] max-w-full object-contain rounded shadow-xs"
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={handleReset} className="btn-secondary text-xs">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Image
            </button>
            <button type="button" onClick={handleDownload} className="btn-primary px-5 py-2.5">
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Watermarked PNG
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


