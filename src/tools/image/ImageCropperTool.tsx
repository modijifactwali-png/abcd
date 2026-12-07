import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crop,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  downloadBlob,
  formatBytes,
  loadImageElement,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type AspectOption = 'free' | '1:1' | '16:9' | '4:3' | '3:4';

interface CropRect {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  w: number; // 0..1 normalized
  h: number; // 0..1 normalized
}

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

const ASPECT_RATIOS: Array<{ id: AspectOption; label: string; ratio: number | null }> = [
  { id: 'free', label: 'Freeform', ratio: null },
  { id: '1:1', label: 'Square (1:1)', ratio: 1 },
  { id: '16:9', label: 'Landscape (16:9)', ratio: 16 / 9 },
  { id: '4:3', label: 'Classic (4:3)', ratio: 4 / 3 },
  { id: '3:4', label: 'Portrait (3:4)', ratio: 3 / 4 },
];

export function ImageCropperTool() {
  const { showToast } = useToast();
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);

  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [aspect, setAspect] = useState<AspectOption>('free');
  const [outputMime, setOutputMime] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');

  const [transformedUrl, setTransformedUrl] = useState<string | null>(null);
  const [transformedSize, setTransformedSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });

  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Build transformed working image whenever source, rotation, or flips change
  useEffect(() => {
    if (!sourceImg) {
      setTransformedUrl(null);
      setTransformedSize({ w: 0, h: 0 });
      return;
    }

    const rotated = rotation === 90 || rotation === 270;
    const w = rotated ? sourceImg.naturalHeight : sourceImg.naturalWidth;
    const h = rotated ? sourceImg.naturalWidth : sourceImg.naturalHeight;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(sourceImg, -sourceImg.naturalWidth / 2, -sourceImg.naturalHeight / 2);
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/png');
    setTransformedUrl(dataUrl);
    setTransformedSize({ w, h });
    setPreviewBlob(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [sourceImg, rotation, flipH, flipV]);

  const applyAspectToCrop = useCallback(
    (nextAspect: AspectOption, w: number, h: number) => {
      const def = ASPECT_RATIOS.find((a) => a.id === nextAspect);
      if (!def?.ratio || w === 0 || h === 0) return;

      const imgRatio = w / h;
      const targetRatio = def.ratio;
      // Normalized box: (cropW * w) / (cropH * h) = targetRatio => cropW / cropH = targetRatio / imgRatio
      const normRatio = targetRatio / imgRatio;
      let cw = 0.78;
      let ch = cw / normRatio;
      if (ch > 0.78) {
        ch = 0.78;
        cw = ch * normRatio;
      }
      setCrop({
        x: (1 - cw) / 2,
        y: (1 - ch) / 2,
        w: cw,
        h: ch,
      });
    },
    []
  );

  const handleAspectSelect = (next: AspectOption) => {
    setAspect(next);
    if (next !== 'free') {
      applyAspectToCrop(next, transformedSize.w, transformedSize.h);
    }
  };

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      setError('Unsupported format. Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`File exceeds 25 MB maximum (${formatBytes(file.size)}).`);
      return;
    }

    try {
      const { img, objectUrl } = await loadImageElement(file);
      setSourceFile(file);
      setSourceImg(img);
      setSourceUrl(objectUrl);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setAspect('free');
      setCrop({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const startDrag = (mode: DragMode) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    const box = containerRef.current;
    if (!drag || !box) return;

    const rect = box.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (e.clientX - drag.startX) / rect.width;
    const dy = (e.clientY - drag.startY) / rect.height;
    const sc = drag.startCrop;
    const minFrac = 0.08;
    const def = ASPECT_RATIOS.find((a) => a.id === aspect);
    const normRatio =
      def?.ratio && transformedSize.w > 0 && transformedSize.h > 0
        ? def.ratio / (transformedSize.w / transformedSize.h)
        : null;

    if (drag.mode === 'move') {
      const nx = Math.min(1 - sc.w, Math.max(0, sc.x + dx));
      const ny = Math.min(1 - sc.h, Math.max(0, sc.y + dy));
      setCrop({ ...sc, x: nx, y: ny });
      return;
    }

    let x = sc.x;
    let y = sc.y;
    let w = sc.w;
    let h = sc.h;

    if (drag.mode === 'se') {
      w = Math.min(1 - sc.x, Math.max(minFrac, sc.w + dx));
      h = normRatio ? w / normRatio : Math.min(1 - sc.y, Math.max(minFrac, sc.h + dy));
      if (sc.y + h > 1) {
        h = 1 - sc.y;
        if (normRatio) w = h * normRatio;
      }
    } else if (drag.mode === 'sw') {
      const right = sc.x + sc.w;
      w = Math.min(right, Math.max(minFrac, sc.w - dx));
      x = right - w;
      h = normRatio ? w / normRatio : Math.min(1 - sc.y, Math.max(minFrac, sc.h + dy));
      if (sc.y + h > 1) {
        h = 1 - sc.y;
        if (normRatio) {
          w = h * normRatio;
          x = right - w;
        }
      }
    } else if (drag.mode === 'ne') {
      const bottom = sc.y + sc.h;
      w = Math.min(1 - sc.x, Math.max(minFrac, sc.w + dx));
      h = normRatio ? w / normRatio : Math.min(bottom, Math.max(minFrac, sc.h - dy));
      if (bottom - h < 0) {
        h = bottom;
        if (normRatio) w = h * normRatio;
      }
      y = bottom - h;
    } else if (drag.mode === 'nw') {
      const right = sc.x + sc.w;
      const bottom = sc.y + sc.h;
      w = Math.min(right, Math.max(minFrac, sc.w - dx));
      h = normRatio ? w / normRatio : Math.min(bottom, Math.max(minFrac, sc.h - dy));
      if (bottom - h < 0) {
        h = bottom;
        if (normRatio) w = h * normRatio;
      }
      x = right - w;
      y = bottom - h;
    }

    setCrop({
      x: Math.max(0, x),
      y: Math.max(0, y),
      w: Math.max(minFrac, Math.min(1 - x, w)),
      h: Math.max(minFrac, Math.min(1 - y, h)),
    });
  };

  const endDrag = () => {
    dragStateRef.current = null;
  };

  const generateCroppedBlob = async (): Promise<Blob | null> => {
    if (!transformedUrl || transformedSize.w === 0) return null;
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load workspace canvas.'));
      img.src = transformedUrl;
    });

    const px = Math.round(crop.x * transformedSize.w);
    const py = Math.round(crop.y * transformedSize.h);
    const pw = Math.max(16, Math.round(crop.w * transformedSize.w));
    const ph = Math.max(16, Math.round(crop.h * transformedSize.h));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = pw;
    outCanvas.height = ph;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    if (outputMime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, pw, ph);
    }
    ctx.drawImage(img, px, py, pw, ph, 0, 0, pw, ph);

    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to generate cropped image.'))),
        outputMime,
        outputMime === 'image/png' ? undefined : 0.92
      );
    });
    return blob;
  };

  const handlePreviewCrop = async () => {
    try {
      setError(null);
      const blob = await generateCroppedBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      setPreviewBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      showToast('Crop preview updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cropping failed.');
    }
  };

  const handleDownload = async () => {
    if (!sourceFile) return;
    try {
      const blob = previewBlob ?? (await generateCroppedBlob());
      if (!blob) return;
      const ext = outputMime === 'image/jpeg' ? 'jpg' : outputMime === 'image/webp' ? 'webp' : 'png';
      const filename = `${sanitizeBaseName(sourceFile.name)}-cropped.${ext}`;
      downloadBlob(blob, filename);
      showToast(`Downloaded ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const handleReset = () => {
    setSourceFile(null);
    setSourceImg(null);
    setSourceUrl(null);
    setTransformedUrl(null);
    setPreviewBlob(null);
    setPreviewUrl(null);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setAspect('free');
    setError(null);
  };

  const cropPxW = Math.round(crop.w * transformedSize.w);
  const cropPxH = Math.round(crop.h * transformedSize.h);

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!transformedUrl ? (
        <FileDropzone
          accept="image/jpeg,image/png,image/webp"
          label="Drop a JPG, PNG, or WebP image to crop, rotate, or flip"
          hint="Maximum 25 MB · Interactive handles with aspect ratio presets"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          {/* Toolbar */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {ASPECT_RATIOS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleAspectSelect(opt.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      aspect === opt.id
                        ? 'bg-[#2563EB] text-white'
                        : 'border border-slate-200 bg-white text-[#475569] hover:border-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 270) % 360)}
                  aria-label="Rotate 90 degrees left"
                  title="Rotate left 90°"
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Left</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  aria-label="Rotate 90 degrees right"
                  title="Rotate right 90°"
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Right</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((f) => !f)}
                  aria-pressed={flipH}
                  title="Flip horizontal"
                  className={`btn-secondary px-2.5 py-1.5 text-xs ${flipH ? 'border-[#2563EB] text-[#2563EB]' : ''}`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Flip H</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((f) => !f)}
                  aria-pressed={flipV}
                  title="Flip vertical"
                  className={`btn-secondary px-2.5 py-1.5 text-xs ${flipV ? 'border-[#2563EB] text-[#2563EB]' : ''}`}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Flip V</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Crop Canvas */}
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-900/95 p-4 sm:p-6">
            <div
              ref={containerRef}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="relative inline-block max-h-[440px] select-none touch-none overflow-hidden"
            >
              <img
                src={transformedUrl}
                alt="Interactive crop workspace"
                draggable={false}
                className="block max-h-[440px] max-w-full object-contain pointer-events-none"
              />

              {/* Darkened outer mask using box-shadow */}
              <div
                onPointerDown={startDrag('move')}
                style={{
                  left: `${crop.x * 100}%`,
                  top: `${crop.y * 100}%`,
                  width: `${crop.w * 100}%`,
                  height: `${crop.h * 100}%`,
                  boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)',
                }}
                className="absolute cursor-move border-2 border-white"
              >
                {/* Rule-of-thirds grid lines */}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  <div className="border-r border-b border-white/30" />
                  <div className="border-r border-b border-white/30" />
                  <div className="border-b border-white/30" />
                  <div className="border-r border-b border-white/30" />
                  <div className="border-r border-b border-white/30" />
                  <div className="border-b border-white/30" />
                  <div className="border-r border-white/30" />
                  <div className="border-r border-white/30" />
                  <div />
                </div>

                {/* Corner handles */}
                {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                  const posClass =
                    corner === 'nw'
                      ? '-top-2 -left-2 cursor-nwse-resize'
                      : corner === 'ne'
                      ? '-top-2 -right-2 cursor-nesw-resize'
                      : corner === 'sw'
                      ? '-bottom-2 -left-2 cursor-nesw-resize'
                      : '-bottom-2 -right-2 cursor-nwse-resize';
                  return (
                    <div
                      key={corner}
                      onPointerDown={startDrag(corner)}
                      className={`absolute h-4 w-4 rounded-sm border-2 border-[#2563EB] bg-white shadow ${posClass}`}
                    />
                  );
                })}
              </div>
            </div>

            <p className="mt-3 font-mono text-xs text-slate-300 tabular-nums">
              Selection: {cropPxW} × {cropPxH}px (from {transformedSize.w} × {transformedSize.h}px)
            </p>
          </div>

          {/* Export controls & optional preview */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
            <div className="flex items-center gap-3">
              <label htmlFor="crop-format" className="text-xs font-semibold text-[#0F172A]">
                Format
              </label>
              <select
                id="crop-format"
                value={outputMime}
                onChange={(e) => {
                  setOutputMime(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp');
                  setPreviewBlob(null);
                }}
                className="input-field py-1.5 text-xs w-28"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={handlePreviewCrop} className="btn-secondary">
                <Crop className="h-4 w-4" aria-hidden="true" />
                Preview Crop
              </button>
              <button type="button" onClick={handleDownload} className="btn-primary px-5">
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Cropped Image
              </button>
            </div>
          </div>

          {previewUrl && previewBlob && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">Cropped Preview</span>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {cropPxW} × {cropPxH}px · {formatBytes(previewBlob.size)}
                </span>
              </div>
              <div className="checkerboard-bg flex max-h-72 items-center justify-center p-4">
                <img
                  src={previewUrl}
                  alt="Cropped result preview"
                  className="max-h-64 max-w-full object-contain rounded shadow-xs"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
