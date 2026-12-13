import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Grid,
  Loader2,
  RotateCcw,
  ZoomIn,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { NextStepChain } from '../../components/NextStepChain';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  downloadBlob,
  formatBytes,
  loadImageElement,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

export type ExamPhotoPresetId =
  | 'passport-in'
  | 'passport-us'
  | 'ssc-photo'
  | 'ssc-sign'
  | 'pan-photo'
  | 'pan-sign';

interface PhotoPresetSpec {
  id: ExamPhotoPresetId;
  label: string;
  shortSpec: string;
  widthPx: number;
  heightPx: number;
  maxKb: number;
  physicalMm: { w: number; h: number };
  defaultFit: 'cover' | 'contain';
  supportsPrintSheet: boolean;
}

export const EXAM_PHOTO_PRESETS: PhotoPresetSpec[] = [
  {
    id: 'passport-in',
    label: 'Indian Passport / Visa (35×45 mm)',
    shortSpec: '413×531px · 300 DPI · ≤100 KB',
    widthPx: 413,
    heightPx: 531,
    maxKb: 100,
    physicalMm: { w: 35, h: 45 },
    defaultFit: 'cover',
    supportsPrintSheet: true,
  },
  {
    id: 'passport-us',
    label: 'US / Visa Photo (2×2 in)',
    shortSpec: '600×600px · 300 DPI · ≤240 KB',
    widthPx: 600,
    heightPx: 600,
    maxKb: 240,
    physicalMm: { w: 51, h: 51 },
    defaultFit: 'cover',
    supportsPrintSheet: true,
  },
  {
    id: 'ssc-photo',
    label: 'SSC Photo (3.5×4.5 cm)',
    shortSpec: '276×354px · 200 DPI · 20–50 KB',
    widthPx: 276,
    heightPx: 354,
    maxKb: 48,
    physicalMm: { w: 35, h: 45 },
    defaultFit: 'cover',
    supportsPrintSheet: true,
  },
  {
    id: 'ssc-sign',
    label: 'SSC Signature (4×2 cm)',
    shortSpec: '315×157px · 200 DPI · 10–20 KB',
    widthPx: 315,
    heightPx: 157,
    maxKb: 19,
    physicalMm: { w: 40, h: 20 },
    defaultFit: 'contain',
    supportsPrintSheet: false,
  },
  {
    id: 'pan-photo',
    label: 'PAN Card Photo (NSDL/UTI)',
    shortSpec: '213×213px · 200 DPI · ≤50 KB',
    widthPx: 213,
    heightPx: 213,
    maxKb: 48,
    physicalMm: { w: 25, h: 35 },
    defaultFit: 'cover',
    supportsPrintSheet: true,
  },
  {
    id: 'pan-sign',
    label: 'PAN Card Signature (NSDL/UTI)',
    shortSpec: '400×200px · 200 DPI · ≤50 KB',
    widthPx: 400,
    heightPx: 200,
    maxKb: 48,
    physicalMm: { w: 45, h: 20 },
    defaultFit: 'contain',
    supportsPrintSheet: false,
  },
];

export interface PassportPhotoMakerToolProps {
  initialPresetId?: ExamPhotoPresetId;
  allowedPresetIds?: ExamPhotoPresetId[];
}

function renderFramedPhotoCanvas(
  img: HTMLImageElement,
  spec: PhotoPresetSpec,
  fitMode: 'cover' | 'contain',
  zoom: number,
  offsetX: number,
  offsetY: number,
  bgColor: string,
  addBorder: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = spec.widthPx;
  canvas.height = spec.heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const scaleX = canvas.width / img.naturalWidth;
  const scaleY = canvas.height / img.naturalHeight;
  const baseScale = fitMode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
  const drawScale = baseScale * zoom;
  const drawW = img.naturalWidth * drawScale;
  const drawH = img.naturalHeight * drawScale;

  const dx = (canvas.width - drawW) / 2 + (offsetX / 100) * (canvas.width * 0.45);
  const dy = (canvas.height - drawH) / 2 + (offsetY / 100) * (canvas.height * 0.45);

  ctx.drawImage(img, dx, dy, drawW, drawH);

  if (addBorder) {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = Math.max(2, Math.round(Math.min(canvas.width, canvas.height) * 0.01));
    ctx.strokeRect(
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      canvas.width - ctx.lineWidth,
      canvas.height - ctx.lineWidth
    );
  }

  return canvas;
}

async function encodeCanvasUnderKb(canvas: HTMLCanvasElement, maxKb: number): Promise<{ blob: Blob; quality: number }> {
  const maxBytes = Math.max(8, maxKb) * 1024;
  const toJpg = (q: number) =>
    new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode JPG'))),
        'image/jpeg',
        q
      );
    });

  const high = await toJpg(0.95);
  if (high.size <= maxBytes) return { blob: high, quality: 95 };

  let lo = 0.2;
  let hi = 0.94;
  let winner = await toJpg(lo);
  let winnerQ = 20;

  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    const probe = await toJpg(mid);
    if (probe.size <= maxBytes) {
      winner = probe;
      winnerQ = Math.round(mid * 100);
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return { blob: winner, quality: winnerQ };
}

export function PassportPhotoMakerTool({
  initialPresetId = 'passport-in',
  allowedPresetIds,
}: PassportPhotoMakerToolProps = {}) {
  const { showToast } = useToast();
  const visiblePresets = allowedPresetIds
    ? EXAM_PHOTO_PRESETS.filter((p) => allowedPresetIds.includes(p.id))
    : EXAM_PHOTO_PRESETS;

  const [presetId, setPresetId] = useState<ExamPhotoPresetId>(initialPresetId);
  const activeSpec =
    EXAM_PHOTO_PRESETS.find((p) => p.id === presetId) ?? EXAM_PHOTO_PRESETS[0];

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);

  const [fitMode, setFitMode] = useState<'cover' | 'contain'>(activeSpec.defaultFit);
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [addBorder, setAddBorder] = useState<boolean>(false);
  const [maxKb, setMaxKb] = useState<number>(activeSpec.maxKb);

  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [appliedQuality, setAppliedQuality] = useState<number>(92);
  const [processing, setProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPresetId(initialPresetId);
    const spec = EXAM_PHOTO_PRESETS.find((p) => p.id === initialPresetId);
    if (spec) {
      setFitMode(spec.defaultFit);
      setMaxKb(spec.maxKb);
    }
  }, [initialPresetId]);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const selectPreset = (nextId: ExamPhotoPresetId) => {
    const spec = EXAM_PHOTO_PRESETS.find((p) => p.id === nextId);
    if (!spec) return;
    setPresetId(nextId);
    setFitMode(spec.defaultFit);
    setMaxKb(spec.maxKb);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const regenerateOutput = useCallback(async () => {
    if (!sourceImg) return;
    setProcessing(true);
    setError(null);
    try {
      const canvas = renderFramedPhotoCanvas(
        sourceImg,
        activeSpec,
        fitMode,
        zoom,
        offsetX,
        offsetY,
        bgColor,
        addBorder
      );
      const { blob, quality } = await encodeCanvasUnderKb(canvas, maxKb);
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setAppliedQuality(quality);
      setOutputUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate resized photo.');
    } finally {
      setProcessing(false);
    }
  }, [sourceImg, activeSpec, fitMode, zoom, offsetX, offsetY, bgColor, addBorder, maxKb]);

  useEffect(() => {
    if (!sourceImg) return;
    const id = window.setTimeout(() => {
      void regenerateOutput();
    }, 100);
    return () => window.clearTimeout(id);
  }, [sourceImg, regenerateOutput]);

  const handleFiles = async (files: FileList | File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);

    if (!ACCEPTED_IMAGE_TYPES.includes(picked.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      setError('Unsupported file type. Please upload a JPG, PNG, or WebP photo.');
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setError(`Image exceeds 25 MB maximum (${formatBytes(picked.size)}).`);
      return;
    }

    try {
      const { img, objectUrl } = await loadImageElement(picked);
      setSourceFile(picked);
      setSourceImg(img);
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return objectUrl;
      });
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode image.');
    }
  };

  const handleDownloadSingle = () => {
    if (!outputBlob || !sourceFile) return;
    const filename = `${sanitizeBaseName(sourceFile.name)}-${activeSpec.id}.jpg`;
    downloadBlob(outputBlob, filename);
    showToast(`Downloaded ${filename} (${formatBytes(outputBlob.size)})`);
  };

  const handleDownloadPrintableSheet = async (sheetType: 'a4-12' | '4x6-6') => {
    if (!sourceImg || !sourceFile) return;
    try {
      const photoCanvas = renderFramedPhotoCanvas(
        sourceImg,
        activeSpec,
        fitMode,
        zoom,
        offsetX,
        offsetY,
        bgColor,
        true
      );
      const dpi = 300;
      const mmToPx = (mm: number) => Math.round((mm / 25.4) * dpi);

      // A4 = 210x297mm, 4x6 inch = 152.4x101.6mm (landscape)
      const sheetW = sheetType === 'a4-12' ? mmToPx(210) : mmToPx(152.4);
      const sheetH = sheetType === 'a4-12' ? mmToPx(297) : mmToPx(101.6);
      const photoW = mmToPx(activeSpec.physicalMm.w);
      const photoH = mmToPx(activeSpec.physicalMm.h);

      const sheet = document.createElement('canvas');
      sheet.width = sheetW;
      sheet.height = sheetH;
      const ctx = sheet.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sheetW, sheetH);

      const gap = mmToPx(5);
      const cols = sheetType === 'a4-12' ? Math.min(4, Math.floor((sheetW - gap) / (photoW + gap))) : Math.min(3, Math.floor((sheetW - gap) / (photoW + gap)));
      const rows = sheetType === 'a4-12' ? Math.min(5, Math.floor((sheetH - gap) / (photoH + gap))) : Math.min(2, Math.floor((sheetH - gap) / (photoH + gap)));

      const gridW = cols * photoW + (cols - 1) * gap;
      const gridH = rows * photoH + (rows - 1) * gap;
      const startX = Math.round((sheetW - gridW) / 2);
      const startY = Math.round((sheetH - gridH) / 2);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * (photoW + gap);
          const y = startY + r * (photoH + gap);
          ctx.drawImage(photoCanvas, x, y, photoW, photoH);
          ctx.strokeStyle = '#94A3B8';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, photoW, photoH);
        }
      }
      ctx.setLineDash([]);

      const blob = await new Promise<Blob>((resolve, reject) => {
        sheet.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to create print sheet'))),
          'image/jpeg',
          0.95
        );
      });
      const copies = cols * rows;
      const outName = `${sanitizeBaseName(sourceFile.name)}-${sheetType}-${copies}photos.jpg`;
      downloadBlob(blob, outName);
      showToast(`Downloaded printable sheet (${copies} copies @ 300 DPI)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create printable sheet.');
    }
  };

  const handleReset = () => {
    setSourceFile(null);
    setSourceImg(null);
    setOutputBlob(null);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Preset Selector */}
      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
        <p className="text-xs font-bold text-[#0F172A]">Select Official Photo / Signature Preset</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePresets.map((p) => {
            const active = p.id === presetId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p.id)}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-blue-50/80 ring-1 ring-[#2563EB]/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className={`text-xs font-bold ${active ? 'text-[#1D4ED8]' : 'text-[#0F172A]'}`}>
                  {p.label}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">{p.shortSpec}</p>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!sourceFile ? (
        <FileDropzone
          accept="image/jpeg,image/png,image/webp"
          label={`Drop your photo to auto-format for ${activeSpec.label}`}
          hint={`Exact ${activeSpec.widthPx} × ${activeSpec.heightPx}px output · Auto-compressed under ${maxKb} KB · 100% private in browser`}
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Live Preview */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  {processing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                  )}
                  Live Portal Output
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#2563EB] tabular-nums">
                  {activeSpec.widthPx}×{activeSpec.heightPx}px ·{' '}
                  {outputBlob ? formatBytes(outputBlob.size) : '...'}
                </span>
              </div>

              <div className="checkerboard-bg flex min-h-[280px] items-center justify-center p-6">
                {outputUrl ? (
                  <img
                    src={outputUrl}
                    alt={`${activeSpec.label} formatted output`}
                    className="max-h-64 max-w-full rounded shadow-md ring-1 ring-slate-900/10"
                  />
                ) : (
                  <Loader2 className="h-6 w-6 animate-spin text-[#2563EB]" aria-hidden="true" />
                )}
              </div>

              {outputBlob && (
                <div className="flex items-center justify-between border-t border-slate-100 bg-[#F8FAFC] px-4 py-2 text-[11px] text-[#475569]">
                  <span>JPG Quality: {appliedQuality}%</span>
                  <span
                    className={`font-semibold ${
                      outputBlob.size <= maxKb * 1024 ? 'text-[#16A34A]' : 'text-[#D97706]'
                    }`}
                  >
                    {outputBlob.size <= maxKb * 1024
                      ? `Under ${maxKb} KB limit ✓`
                      : `Slightly over ${maxKb} KB`}
                  </span>
                </div>
              )}
            </div>

            {/* Framing & Compression Controls */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F172A]">Framing, Background &amp; Size Limit</p>
                <button type="button" onClick={handleReset} className="btn-secondary py-1 px-2.5 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Change Image
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#0F172A]">Crop Mode</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-white p-1">
                    {(['cover', 'contain'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFitMode(m)}
                        className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer ${
                          fitMode === m
                            ? 'bg-[#2563EB] text-white'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {m === 'cover' ? 'Fill Frame (Photo)' : 'Fit Full (Sign)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="pp-max-kb" className="block text-xs font-semibold text-[#0F172A]">
                    Max File Size Limit (KB)
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="pp-max-kb"
                      type="number"
                      min={10}
                      max={500}
                      value={maxKb}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) setMaxKb(Math.max(10, Math.min(500, v)));
                      }}
                      className="input-field font-mono text-sm tabular-nums"
                    />
                    <span className="text-xs font-semibold text-[#64748B]">KB</span>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="pp-zoom" className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                      <ZoomIn className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      Zoom
                    </label>
                    <span className="font-mono text-[#2563EB] tabular-nums">{Math.round(zoom * 100)}%</span>
                  </div>
                  <input
                    id="pp-zoom"
                    type="range"
                    min={0.7}
                    max={2.2}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="mt-2 w-full accent-[#2563EB]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="pp-offx" className="font-semibold text-[#0F172A]">Shift Left / Right</label>
                    <span className="font-mono text-[#475569] tabular-nums">{offsetX}%</span>
                  </div>
                  <input
                    id="pp-offx"
                    type="range"
                    min={-100}
                    max={100}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="mt-2 w-full accent-[#2563EB]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="pp-offy" className="font-semibold text-[#0F172A]">Shift Up / Down</label>
                    <span className="font-mono text-[#475569] tabular-nums">{offsetY}%</span>
                  </div>
                  <input
                    id="pp-offy"
                    type="range"
                    min={-100}
                    max={100}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="mt-2 w-full accent-[#2563EB]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">Backdrop:</span>
                  {[
                    { hex: '#FFFFFF', label: 'White' },
                    { hex: '#EBF4FF', label: 'Light Blue' },
                    { hex: '#F1F5F9', label: 'Off-White' },
                  ].map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setBgColor(c.hex)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        bgColor === c.hex
                          ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8]'
                          : 'border-slate-200 bg-white text-[#475569]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-slate-300"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addBorder}
                    onChange={(e) => setAddBorder(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#2563EB]"
                  />
                  Thin border
                </label>
              </div>

              {/* Export Actions */}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  disabled={!outputBlob || processing}
                  className="btn-primary px-5 py-2.5 text-xs sm:text-sm"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Single Photo ({outputBlob ? formatBytes(outputBlob.size) : '...'})
                </button>

                {activeSpec.supportsPrintSheet && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDownloadPrintableSheet('a4-12')}
                      disabled={!outputBlob || processing}
                      className="btn-secondary px-3.5 py-2.5 text-xs"
                    >
                      <Grid className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      Download A4 Print Sheet
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPrintableSheet('4x6-6')}
                      disabled={!outputBlob || processing}
                      className="btn-secondary px-3.5 py-2.5 text-xs"
                    >
                      <Grid className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      4×6 Studio Sheet (6 Copies)
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {outputBlob && (
            <NextStepChain
              fromTool={activeSpec.label}
              getFile={() =>
                new File([outputBlob], `${sanitizeBaseName(sourceFile.name)}-${activeSpec.id}.jpg`, {
                  type: 'image/jpeg',
                })
              }
              targets={[
                { label: 'Convert to PDF', path: '/image-to-pdf/' },
                { label: 'Fine-Tune KB Size', path: '/image-compressor/' },
                { label: 'Add Date/Name Stamp', path: '/image-watermark-tool/' },
              ]}
            />
          )}
        </div>
      )}
    </div>
  );
}
