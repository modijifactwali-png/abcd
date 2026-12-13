import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Grid,
  Layers,
  Loader2,
  Maximize2,
  Trash2,
} from 'lucide-react';
import JSZip from 'jszip';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, MAX_IMAGE_BYTES, sanitizeBaseName } from '../../lib/fileUtils';

function loadImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

/* =========================================================================
   16. PHOTO COLLAGE MAKER
   ========================================================================= */
type CollageLayoutId = '2x1' | '1x2' | '2x2' | '3x1' | '1+2' | '3x2';

interface CollageCell {
  x: number;
  y: number;
  w: number;
  h: number;
}

const COLLAGE_LAYOUTS: Record<CollageLayoutId, { label: string; cells: CollageCell[] }> = {
  '2x1': {
    label: '2 Side-by-Side',
    cells: [
      { x: 0, y: 0, w: 0.5, h: 1 },
      { x: 0.5, y: 0, w: 0.5, h: 1 },
    ],
  },
  '1x2': {
    label: '2 Stacked',
    cells: [
      { x: 0, y: 0, w: 1, h: 0.5 },
      { x: 0, y: 0.5, w: 1, h: 0.5 },
    ],
  },
  '2x2': {
    label: '2×2 Grid',
    cells: [
      { x: 0, y: 0, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0, w: 0.5, h: 0.5 },
      { x: 0, y: 0.5, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    ],
  },
  '3x1': {
    label: '3 Columns',
    cells: [
      { x: 0, y: 0, w: 1 / 3, h: 1 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 1 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 1 },
    ],
  },
  '1+2': {
    label: 'Hero + 2',
    cells: [
      { x: 0, y: 0, w: 0.6, h: 1 },
      { x: 0.6, y: 0, w: 0.4, h: 0.5 },
      { x: 0.6, y: 0.5, w: 0.4, h: 0.5 },
    ],
  },
  '3x2': {
    label: '3×2 Grid (6)',
    cells: [
      { x: 0, y: 0, w: 1 / 3, h: 0.5 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 0.5 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 0.5 },
      { x: 0, y: 0.5, w: 1 / 3, h: 0.5 },
      { x: 1 / 3, y: 0.5, w: 1 / 3, h: 0.5 },
      { x: 2 / 3, y: 0.5, w: 1 / 3, h: 0.5 },
    ],
  },
};

export function PhotoCollageMakerTool() {
  const [photos, setPhotos] = useState<{ id: string; file: File; url: string }[]>([]);
  const [layout, setLayout] = useState<CollageLayoutId>('2x2');
  const [aspect, setAspect] = useState<'1:1' | '4:3' | '16:9' | '4:5'>('1:1');
  const [gap, setGap] = useState(16);
  const [radius, setRadius] = useState(16);
  const [bgColor, setBgColor] = useState('#ffffff');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dims =
    aspect === '1:1'
      ? { w: 1600, h: 1600 }
      : aspect === '4:3'
        ? { w: 1600, h: 1200 }
        : aspect === '16:9'
          ? { w: 1920, h: 1080 }
          : { w: 1280, h: 1600 };

  const handleAddFiles = (files: File[]) => {
    const added = files.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${f.name}`,
      file: f,
      url: URL.createObjectURL(f),
    }));
    setPhotos((prev) => [...prev, ...added].slice(0, 6));
  };

  useEffect(() => {
    let active = true;
    const draw = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = dims.w;
      canvas.height = dims.h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, dims.w, dims.h);

      const cells = COLLAGE_LAYOUTS[layout].cells;
      const imgs = await Promise.all(
        photos.slice(0, cells.length).map((p) => loadImageFromUrl(p.url).catch(() => null))
      );
      if (!active) return;

      cells.forEach((cell, idx) => {
        const x = cell.x * dims.w + gap;
        const y = cell.y * dims.h + gap;
        const w = cell.w * dims.w - gap * 2;
        const h = cell.h * dims.h - gap * 2;
        if (w <= 0 || h <= 0) return;

        ctx.save();
        ctx.beginPath();
        const r = Math.min(radius, w / 2, h / 2);
        ctx.roundRect(x, y, w, h, r);
        ctx.clip();

        const img = imgs[idx];
        if (img) {
          // Cover crop
          const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
          const sw = w / scale;
          const sh = h / scale;
          const sx = (img.naturalWidth - sw) / 2;
          const sy = (img.naturalHeight - sh) / 2;
          ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
        } else {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#64748b';
          ctx.font = '600 32px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Photo ${idx + 1}`, x + w / 2, y + h / 2 + 10);
        }
        ctx.restore();
      });
    };
    draw();
    return () => {
      active = false;
    };
  }, [photos, layout, aspect, gap, radius, bgColor, dims.w, dims.h]);

  const exportCollage = (type: 'image/png' | 'image/jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (blob) {
          downloadBlob(blob, `toolixoo-collage-${layout}.${type === 'image/png' ? 'png' : 'jpg'}`);
        }
      },
      type,
      0.94
    );
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept="image/jpeg,image/png,image/webp"
        multiple
        maxSizeBytes={MAX_IMAGE_BYTES}
        onFiles={handleAddFiles}
        title="Upload 2 to 6 photos for your collage"
        subtitle="Pick a grid layout, tweak spacing & corners, and export HD PNG or JPG locally"
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <Grid className="h-3.5 w-3.5" /> Collage Layout
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(COLLAGE_LAYOUTS) as CollageLayoutId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayout(id)}
                  className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                    layout === id
                      ? 'bg-blue-600 text-white'
                      : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {COLLAGE_LAYOUTS[id].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">Aspect Ratio</p>
            <div className="flex flex-wrap gap-1.5">
              {(['1:1', '4:3', '16:9', '4:5'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAspect(a)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    aspect === a
                      ? 'bg-blue-600 text-white'
                      : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
              <span>Spacing</span>
              <span>{gap}px</span>
            </label>
            <input
              type="range"
              min={0}
              max={64}
              value={gap}
              onChange={(e) => setGap(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
              <span>Corner Radius</span>
              <span>{radius}px</span>
            </label>
            <input
              type="range"
              min={0}
              max={80}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">Background Color</label>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="h-8 w-12 cursor-pointer rounded border border-[var(--border)]"
            />
          </div>

          {photos.length > 0 && (
            <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">Loaded Photos ({photos.length}/6)</p>
              <div className="grid grid-cols-3 gap-1.5">
                {photos.map((p) => (
                  <div key={p.id} className="group relative overflow-hidden rounded-lg border border-[var(--border)]">
                    <img src={p.url} alt="" className="h-14 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(p.url);
                        setPhotos((prev) => prev.filter((x) => x.id !== p.id));
                      }}
                      className="absolute right-1 top-1 rounded bg-black/70 p-0.5 text-white opacity-90 hover:bg-red-600"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => exportCollage('image/png')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" /> PNG
            </button>
            <button
              type="button"
              onClick={() => exportCollage('image/jpeg')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" /> JPG
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 lg:col-span-2">
          <canvas ref={canvasRef} className="max-h-[480px] max-w-full rounded-xl shadow-sm" />
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   17. BULK IMAGE RESIZER
   ========================================================================= */
interface ResizedOutput {
  name: string;
  origSize: number;
  newSize: number;
  dims: string;
  blob: Blob;
  url: string;
}

export function BulkImageResizerTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<'maxWidth' | 'percent' | 'exact'>('maxWidth');
  const [targetW, setTargetW] = useState(1200);
  const [targetH, setTargetH] = useState(800);
  const [percent, setPercent] = useState(50);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(88);
  const [processing, setProcessing] = useState(false);
  const [outputs, setOutputs] = useState<ResizedOutput[]>([]);

  useEffect(() => {
    return () => outputs.forEach((o) => URL.revokeObjectURL(o.url));
  }, [outputs]);

  const resizeBatch = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    outputs.forEach((o) => URL.revokeObjectURL(o.url));
    const done: ResizedOutput[] = [];
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';

    for (const f of files) {
      const srcUrl = URL.createObjectURL(f);
      try {
        const img = await loadImageFromUrl(srcUrl);
        let nw = img.naturalWidth;
        let nh = img.naturalHeight;

        if (mode === 'maxWidth') {
          if (nw > targetW) {
            const ratio = targetW / nw;
            nw = targetW;
            nh = Math.max(1, Math.round(nh * ratio));
          }
        } else if (mode === 'percent') {
          nw = Math.max(1, Math.round((nw * percent) / 100));
          nh = Math.max(1, Math.round((nh * percent) / 100));
        } else {
          nw = Math.max(1, targetW);
          nh = Math.max(1, targetH);
        }

        const canvas = document.createElement('canvas');
        canvas.width = nw;
        canvas.height = nh;
        const ctx = canvas.getContext('2d')!;
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, nw, nh);
        }
        ctx.drawImage(img, 0, 0, nw, nh);
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, format, quality / 100));
        if (blob) {
          done.push({
            name: `${sanitizeBaseName(f.name)}-${nw}x${nh}.${ext}`,
            origSize: f.size,
            newSize: blob.size,
            dims: `${nw}×${nh}`,
            blob,
            url: URL.createObjectURL(blob),
          });
        }
      } finally {
        URL.revokeObjectURL(srcUrl);
      }
    }
    setOutputs(done);
    setProcessing(false);
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    outputs.forEach((o) => zip.file(o.name, o.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, 'toolixoo-bulk-resized-images.zip');
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept="image/jpeg,image/png,image/webp"
        multiple
        maxSizeBytes={MAX_IMAGE_BYTES}
        onFiles={(fs) => setFiles((prev) => [...prev, ...fs].slice(0, 40))}
        title="Upload multiple images to resize in one batch"
        subtitle="Resize up to 40 JPG, PNG, or WebP photos locally and download all as a ZIP"
      />

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Resize Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as typeof mode)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="maxWidth">Max Width (Keep Aspect)</option>
                <option value="percent">Scale by Percentage (%)</option>
                <option value="exact">Exact Width × Height</option>
              </select>
            </div>

            {mode === 'percent' ? (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Scale ({percent}%)
                </label>
                <input
                  type="range"
                  min={10}
                  max={200}
                  value={percent}
                  onChange={(e) => setPercent(Number(e.target.value))}
                  className="mt-2 w-full accent-blue-600"
                />
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Width (px)</label>
                  <input
                    type="number"
                    min={16}
                    max={8000}
                    value={targetW}
                    onChange={(e) => setTargetW(Number(e.target.value) || 1200)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs"
                  />
                </div>
                {mode === 'exact' && (
                  <div className="flex-1">
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Height (px)</label>
                    <input
                      type="number"
                      min={16}
                      max={8000}
                      value={targetH}
                      onChange={(e) => setTargetH(Number(e.target.value) || 800)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Format & Quality ({quality}%)
              </label>
              <div className="flex gap-2">
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as typeof format)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs"
                >
                  <option value="image/jpeg">JPG</option>
                  <option value="image/webp">WebP</option>
                  <option value="image/png">PNG</option>
                </select>
                <input
                  type="number"
                  min={30}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Math.max(30, Math.min(100, Number(e.target.value) || 85)))}
                  className="w-16 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setOutputs([]);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={resizeBatch}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Maximize2 className="h-3.5 w-3.5" />}
                Resize ({files.length})
              </button>
            </div>
          </div>

          {outputs.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {outputs.length} images resized
                </p>
                <button
                  type="button"
                  onClick={downloadZip}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" /> Download All as ZIP
                </button>
              </div>
              <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
                {outputs.map((o, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="flex min-w-0 items-center gap-3">
                      <img src={o.url} alt="" className="h-10 w-10 rounded object-cover" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--text-primary)]">{o.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {o.dims} • {formatBytes(o.origSize)} → {formatBytes(o.newSize)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(o.blob, o.name)}
                      className="rounded-lg border border-[var(--border)] px-3 py-1 font-semibold text-blue-600 hover:bg-blue-500/10"
                    >
                      Save
                    </button>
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

/* =========================================================================
   18. IMAGE TO SVG VECTOR CONVERTER
   ========================================================================= */
function quantizeChannel(v: number, levels: number): number {
  const step = 255 / Math.max(1, levels - 1);
  return Math.round(Math.round(v / step) * step);
}

function rgbHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function ImageToSvgConverterTool() {
  const [file, setFile] = useState<File | null>(null);
  const [srcUrl, setSrcUrl] = useState('');
  const [detail, setDetail] = useState(96); // max grid dimension
  const [colorLevels, setColorLevels] = useState(4); // levels per channel
  const [skipWhiteBg, setSkipWhiteBg] = useState(false);
  const [svgOutput, setSvgOutput] = useState('');
  const [svgPreviewUrl, setSvgPreviewUrl] = useState('');
  const [pathCount, setPathCount] = useState(0);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (srcUrl) URL.revokeObjectURL(srcUrl);
      if (svgPreviewUrl) URL.revokeObjectURL(svgPreviewUrl);
    };
  }, [srcUrl, svgPreviewUrl]);

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    setFile(f);
    setSrcUrl(URL.createObjectURL(f));
  };

  useEffect(() => {
    if (!srcUrl) return;
    let active = true;
    const vectorize = async () => {
      setProcessing(true);
      try {
        const img = await loadImageFromUrl(srcUrl);
        const scale = Math.min(1, detail / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(8, Math.round(img.naturalWidth * scale));
        const h = Math.max(8, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        // Group horizontal runs by quantized hex color into compact SVG <path> layers
        const colorPaths = new Map<string, string[]>();

        for (let y = 0; y < h; y++) {
          let runColor = '';
          let runStart = 0;

          const flushRun = (endX: number) => {
            if (!runColor || endX <= runStart) return;
            const list = colorPaths.get(runColor) ?? [];
            const rw = endX - runStart;
            list.push(`M${runStart} ${y}h${rw}v1h-${rw}z`);
            colorPaths.set(runColor, list);
          };

          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const a = data[idx + 3];
            if (a < 110) {
              flushRun(x);
              runColor = '';
              continue;
            }
            const r = quantizeChannel(data[idx], colorLevels);
            const g = quantizeChannel(data[idx + 1], colorLevels);
            const b = quantizeChannel(data[idx + 2], colorLevels);
            if (skipWhiteBg && r >= 240 && g >= 240 && b >= 240) {
              flushRun(x);
              runColor = '';
              continue;
            }
            const hex = rgbHex(r, g, b);
            if (hex !== runColor) {
              flushRun(x);
              runColor = hex;
              runStart = x;
            }
          }
          flushRun(w);
        }

        const pathTags: string[] = [];
        for (const [hex, segs] of colorPaths.entries()) {
          pathTags.push(`  <path fill="${hex}" d="${segs.join('')}"/>`);
        }

        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">\n${pathTags.join(
          '\n'
        )}\n</svg>`;

        if (!active) return;
        setSvgOutput(svg);
        setPathCount(pathTags.length);
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        setSvgPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      } finally {
        if (active) setProcessing(false);
      }
    };
    const timer = setTimeout(vectorize, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [srcUrl, detail, colorLevels, skipWhiteBg]);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-xl border border-blue-500/25 bg-blue-500/10 p-3.5 text-xs text-[var(--text-secondary)]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <p>
          <strong>Best for logos, icons, and flat illustrations.</strong> Complex photographs with continuous gradients
          will vectorize as stylized posterized layers rather than photorealistic artwork.
        </p>
      </div>

      {!file ? (
        <FileDropzone
          accept="image/png,image/jpeg,image/webp"
          maxSizeBytes={MAX_IMAGE_BYTES}
          onFiles={handleFile}
          title="Upload a logo, icon, or graphic to trace into SVG"
          subtitle="Adjust color layers & vector detail with real-time side-by-side preview"
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Vector Detail</span>
                <span>{detail}px</span>
              </label>
              <input
                type="range"
                min={32}
                max={160}
                step={8}
                value={detail}
                onChange={(e) => setDetail(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Color Depth</span>
                <span>{colorLevels} levels</span>
              </label>
              <input
                type="range"
                min={2}
                max={7}
                value={colorLevels}
                onChange={(e) => setColorLevels(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
            <div className="flex items-center">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={skipWhiteBg}
                  onChange={(e) => setSkipWhiteBg(e.target.checked)}
                  className="accent-blue-600"
                />
                Remove white background
              </label>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setSrcUrl('');
                  setSvgOutput('');
                }}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
              >
                Reset
              </button>
              <button
                type="button"
                disabled={!svgOutput || processing}
                onClick={() =>
                  downloadBlob(
                    new Blob([svgOutput], { type: 'image/svg+xml;charset=utf-8' }),
                    `${sanitizeBaseName(file.name)}.svg`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" /> Save .SVG
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <p className="mb-2 text-xs font-semibold text-[var(--text-muted)]">Original Raster ({formatBytes(file.size)})</p>
              <div className="flex h-64 items-center justify-center rounded-xl bg-[var(--surface-muted)] p-3">
                <img src={srcUrl} alt="Original" className="max-h-full max-w-full object-contain" />
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Layers className="h-3.5 w-3.5 text-blue-500" /> Traced SVG ({pathCount} color paths)
                </span>
                <span>{formatBytes(new Blob([svgOutput]).size)}</span>
              </div>
              <div className="flex h-64 items-center justify-center rounded-xl bg-[var(--surface-muted)] p-3">
                {processing ? (
                  <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                ) : (
                  svgPreviewUrl && <img src={svgPreviewUrl} alt="Vectorized SVG" className="max-h-full max-w-full object-contain" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
