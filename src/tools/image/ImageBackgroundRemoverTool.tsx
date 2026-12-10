import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Brush,
  Columns2,
  Download,
  Eraser,
  Image as ImageIcon,
  Loader2,
  Pipette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_WORK_DIM = 2000;

type EngineMode = 'studio-ai' | 'color-key';
type AiModelQuality = 'isnet_quint8' | 'isnet_fp16';
type ToolMode = 'view' | 'compare' | 'wand' | 'erase' | 'restore';
type BackdropMode =
  | 'transparent'
  | 'white'
  | 'soft-gray'
  | 'dark'
  | 'blue'
  | 'grad-sunset'
  | 'grad-indigo'
  | 'custom'
  | 'photo';
type ExportFormat = 'image/png' | 'image/webp' | 'image/jpeg';

interface SourceImageState {
  file: File;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  pixels: Uint8ClampedArray;
  previewUrl: string;
}

interface SeedPoint {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
}

// Perceptual redmean color distance for studio/logo backdrop removal
function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  );
}

// Morphological alpha shrink / expand (eliminates 1-3px background color halos cleanly)
function morphAlpha(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  steps: number
): Uint8ClampedArray {
  if (steps === 0) return src;
  const erode = steps < 0;
  const iterations = Math.min(4, Math.abs(steps));
  let current = new Uint8ClampedArray(src);
  let next = new Uint8ClampedArray(src.length);

  for (let it = 0; it < iterations; it++) {
    for (let y = 0; y < height; y++) {
      const yUp = Math.max(0, y - 1) * width;
      const yMid = y * width;
      const yDn = Math.min(height - 1, y + 1) * width;
      for (let x = 0; x < width; x++) {
        const xL = Math.max(0, x - 1);
        const xR = Math.min(width - 1, x + 1);
        const c = current[yMid + x];
        const n1 = current[yUp + x];
        const n2 = current[yDn + x];
        const n3 = current[yMid + xL];
        const n4 = current[yMid + xR];
        if (erode) {
          next[yMid + x] = Math.min(c, n1, n2, n3, n4);
        } else {
          next[yMid + x] = Math.max(c, n1, n2, n3, n4);
        }
      }
    }
    const tmp = current;
    current = next;
    next = tmp;
  }
  return current;
}

// Smooth edge-only Gaussian feather pass
function featherAlphaEdges(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  passes: number
): Uint8ClampedArray {
  if (passes <= 0) return src;
  let current = new Uint8ClampedArray(src);
  let next = new Uint8ClampedArray(src.length);

  for (let p = 0; p < Math.min(5, passes); p++) {
    next.set(current);
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const idx = row + x;
        const c = current[idx];
        const l = current[idx - 1];
        const r = current[idx + 1];
        const u = current[idx - width];
        const d = current[idx + width];
        if (c !== l || c !== r || c !== u || c !== d) {
          const avg =
            (current[idx - width - 1] +
              u * 2 +
              current[idx - width + 1] +
              l * 2 +
              c * 4 +
              r * 2 +
              current[idx + width - 1] +
              d * 2 +
              current[idx + width + 1]) /
            16;
          next[idx] = Math.round(avg);
        }
      }
    }
    const tmp = current;
    current = next;
    next = tmp;
  }
  return current;
}

// Fast color-key flood fill mask (for logos, flat backgrounds, or offline fallback)
function computeColorKeyMask(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance: number,
  extraSeeds: SeedPoint[],
  globalColorMatch: boolean
): Uint8ClampedArray {
  const total = width * height;
  const alpha = new Uint8ClampedArray(total);
  alpha.fill(255);

  const threshold = 14 + tolerance * 2.15;
  const softBand = 24;

  const borderSamples: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(width / 16));
  const stepY = Math.max(1, Math.floor(height / 16));

  const addSample = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (pixels[idx + 3] < 20) return;
    const r = pixels[idx];
    const g = pixels[idx + 1];
    const b = pixels[idx + 2];
    for (const s of borderSamples) {
      if (colorDist(r, g, b, s[0], s[1], s[2]) < 26) return;
    }
    if (borderSamples.length < 18) borderSamples.push([r, g, b]);
  };

  for (let x = 0; x < width; x += stepX) {
    addSample(x, 0);
    addSample(x, height - 1);
  }
  for (let y = 0; y < height; y += stepY) {
    addSample(0, y);
    addSample(width - 1, y);
  }

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueueBorder = (x: number, y: number) => {
    const pos = y * width + x;
    if (visited[pos]) return;
    visited[pos] = 1;
    queue[tail++] = pos;
  };

  for (let x = 0; x < width; x++) {
    enqueueBorder(x, 0);
    enqueueBorder(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueBorder(0, y);
    enqueueBorder(width - 1, y);
  }

  const minDistToPalette = (r: number, g: number, b: number): number => {
    let best = 9999;
    for (let i = 0; i < borderSamples.length; i++) {
      const s = borderSamples[i];
      const d = colorDist(r, g, b, s[0], s[1], s[2]);
      if (d < best) best = d;
    }
    for (let i = 0; i < extraSeeds.length; i++) {
      const s = extraSeeds[i];
      const d = colorDist(r, g, b, s.r, s.g, s.b);
      if (d < best) best = d;
    }
    return best;
  };

  while (head < tail) {
    const pos = queue[head++];
    const p4 = pos * 4;
    if (pixels[p4 + 3] < 16) {
      alpha[pos] = 0;
    } else {
      const d = minDistToPalette(pixels[p4], pixels[p4 + 1], pixels[p4 + 2]);
      if (d <= threshold) {
        alpha[pos] = 0;
      } else if (d < threshold + softBand) {
        alpha[pos] = Math.min(alpha[pos], Math.round(((d - threshold) / softBand) * 255));
        continue;
      } else {
        continue;
      }
    }
    const x = pos % width;
    const y = (pos - x) / width;
    if (x > 0 && !visited[pos - 1]) {
      visited[pos - 1] = 1;
      queue[tail++] = pos - 1;
    }
    if (x + 1 < width && !visited[pos + 1]) {
      visited[pos + 1] = 1;
      queue[tail++] = pos + 1;
    }
    if (y > 0 && !visited[pos - width]) {
      visited[pos - width] = 1;
      queue[tail++] = pos - width;
    }
    if (y + 1 < height && !visited[pos + width]) {
      visited[pos + width] = 1;
      queue[tail++] = pos + width;
    }
  }

  if (globalColorMatch) {
    for (let pos = 0; pos < total; pos++) {
      if (alpha[pos] === 0) continue;
      const p4 = pos * 4;
      const d = minDistToPalette(pixels[p4], pixels[p4 + 1], pixels[p4 + 2]);
      if (d <= threshold) alpha[pos] = 0;
      else if (d < threshold + softBand) {
        alpha[pos] = Math.min(alpha[pos], Math.round(((d - threshold) / softBand) * 255));
      }
    }
  }

  return alpha;
}

// Apply user-clicked Magic Wand seeds to any alpha mask (works on top of Studio Neural Cutout too!)
function applyWandSeeds(
  baseAlpha: Uint8ClampedArray,
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  seeds: SeedPoint[],
  tolerance: number
): Uint8ClampedArray {
  if (seeds.length === 0) return baseAlpha;
  const alpha = new Uint8ClampedArray(baseAlpha);
  const total = width * height;
  const threshold = 16 + tolerance * 1.9;
  const softBand = 22;
  const queue = new Int32Array(total);

  for (const seed of seeds) {
    const sx = Math.max(0, Math.min(width - 1, Math.round(seed.x)));
    const sy = Math.max(0, Math.min(height - 1, Math.round(seed.y)));
    const visited = new Uint8Array(total);
    let head = 0;
    let tail = 0;
    const startPos = sy * width + sx;
    visited[startPos] = 1;
    queue[tail++] = startPos;

    while (head < tail) {
      const pos = queue[head++];
      const p4 = pos * 4;
      const d = colorDist(pixels[p4], pixels[p4 + 1], pixels[p4 + 2], seed.r, seed.g, seed.b);
      if (d <= threshold) {
        alpha[pos] = 0;
      } else if (d < threshold + softBand) {
        alpha[pos] = Math.min(alpha[pos], Math.round(((d - threshold) / softBand) * 255));
        continue;
      } else {
        continue;
      }
      const x = pos % width;
      const y = (pos - x) / width;
      if (x > 0 && !visited[pos - 1]) {
        visited[pos - 1] = 1;
        queue[tail++] = pos - 1;
      }
      if (x + 1 < width && !visited[pos + 1]) {
        visited[pos + 1] = 1;
        queue[tail++] = pos + 1;
      }
      if (y > 0 && !visited[pos - width]) {
        visited[pos - width] = 1;
        queue[tail++] = pos - width;
      }
      if (y + 1 < height && !visited[pos + width]) {
        visited[pos + width] = 1;
        queue[tail++] = pos + width;
      }
    }
  }
  return alpha;
}

export function ImageBackgroundRemoverTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<SourceImageState | null>(null);
  const [engineMode, setEngineMode] = useState<EngineMode>('studio-ai');
  const [aiQuality, setAiQuality] = useState<AiModelQuality>('isnet_quint8');
  const [aiRunning, setAiRunning] = useState<boolean>(false);
  const [aiProgress, setAiProgress] = useState<number>(0);
  const [aiStatusText, setAiStatusText] = useState<string>('');
  const [aiReady, setAiReady] = useState<boolean>(false);

  const [mode, setMode] = useState<ToolMode>('compare');
  const [comparePos, setComparePos] = useState<number>(50);
  const [edgeShift, setEdgeShift] = useState<number>(0); // -3 shrink .. +3 expand
  const [feather, setFeather] = useState<number>(1);
  const [tolerance, setTolerance] = useState<number>(28);
  const [globalMatch, setGlobalMatch] = useState<boolean>(false);
  const [brushSize, setBrushSize] = useState<number>(30);
  const [backdrop, setBackdrop] = useState<BackdropMode>('transparent');
  const [customColor, setCustomColor] = useState<string>('#F1F5F9');
  const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null);
  const [addShadow, setAddShadow] = useState<boolean>(false);
  const [autoCrop, setAutoCrop] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/png');
  const [seeds, setSeeds] = useState<SeedPoint[]>([]);
  const [manualEditsCount, setManualEditsCount] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(100);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 680, h: 480 });
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const aiAlphaRef = useRef<Uint8ClampedArray | null>(null);
  const activeMaskRef = useRef<Uint8ClampedArray | null>(null);
  // Manual brush mask: 0 = default, 1 = force erase (transparent), 2 = force restore (opaque)
  const manualMaskRef = useRef<Uint8Array | null>(null);
  const historyRef = useRef<Uint8Array[]>([]);
  const isPaintingRef = useRef<boolean>(false);
  const runCounterRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (source?.previewUrl) URL.revokeObjectURL(source.previewUrl);
    };
  }, [source?.previewUrl]);

  useEffect(() => {
    const el = stageBoxRef.current;
    if (!el || !source) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [source]);

  // Build final cutout canvas (reused by both preview & download)
  const buildCutoutCanvas = useCallback(
    (includeBackdrop: boolean, applyAutoCrop = false): HTMLCanvasElement | null => {
      if (!source || !activeMaskRef.current) return null;
      const { width, height, pixels } = source;
      const baseMask = activeMaskRef.current;
      const manual = manualMaskRef.current;

      const fgCanvas = document.createElement('canvas');
      fgCanvas.width = width;
      fgCanvas.height = height;
      const fgCtx = fgCanvas.getContext('2d');
      if (!fgCtx) return null;

      const out = fgCtx.createImageData(width, height);
      const outData = out.data;

      let minX = width;
      let minY = height;
      let maxX = 0;
      let maxY = 0;
      let hasOpaque = false;

      for (let i = 0; i < width * height; i++) {
        const p4 = i * 4;
        const m = manual ? manual[i] : 0;
        let a: number;
        if (m === 1) {
          a = 0;
        } else if (m === 2) {
          a = pixels[p4 + 3];
        } else {
          a = Math.round((baseMask[i] * pixels[p4 + 3]) / 255);
        }

        outData[p4] = pixels[p4];
        outData[p4 + 1] = pixels[p4 + 1];
        outData[p4 + 2] = pixels[p4 + 2];
        outData[p4 + 3] = a;

        if (applyAutoCrop && a > 12) {
          hasOpaque = true;
          const x = i % width;
          const y = (i - x) / width;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      fgCtx.putImageData(out, 0, 0);

      let cropX = 0;
      let cropY = 0;
      let outW = width;
      let outH = height;

      if (applyAutoCrop && hasOpaque) {
        const pad = Math.round(Math.max(width, height) * 0.02);
        cropX = Math.max(0, minX - pad);
        cropY = Math.max(0, minY - pad);
        outW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
        outH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);
      }

      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = outW;
      finalCanvas.height = outH;
      const ctx = finalCanvas.getContext('2d');
      if (!ctx) return null;

      if (includeBackdrop && backdrop !== 'transparent') {
        if (backdrop === 'photo' && customBgImg) {
          // Cover-fit custom background image
          const scale = Math.max(outW / customBgImg.width, outH / customBgImg.height);
          const drawW = customBgImg.width * scale;
          const drawH = customBgImg.height * scale;
          ctx.drawImage(customBgImg, (outW - drawW) / 2, (outH - drawH) / 2, drawW, drawH);
        } else if (backdrop === 'grad-sunset') {
          const g = ctx.createLinearGradient(0, 0, outW, outH);
          g.addColorStop(0, '#FDE68A');
          g.addColorStop(0.5, '#FCA5A5');
          g.addColorStop(1, '#C4B5FD');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, outW, outH);
        } else if (backdrop === 'grad-indigo') {
          const g = ctx.createLinearGradient(0, 0, outW, outH);
          g.addColorStop(0, '#1E3A8A');
          g.addColorStop(0.5, '#2563EB');
          g.addColorStop(1, '#38BDF8');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, outW, outH);
        } else {
          const bgHex =
            backdrop === 'white'
              ? '#FFFFFF'
              : backdrop === 'soft-gray'
              ? '#F1F5F9'
              : backdrop === 'dark'
              ? '#0F172A'
              : backdrop === 'blue'
              ? '#2563EB'
              : customColor;
          ctx.fillStyle = bgHex;
          ctx.fillRect(0, 0, outW, outH);
        }
      }

      if (addShadow && backdrop !== 'transparent') {
        ctx.save();
        ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
        ctx.shadowBlur = Math.max(12, Math.round(Math.max(outW, outH) * 0.025));
        ctx.shadowOffsetY = Math.max(6, Math.round(Math.max(outW, outH) * 0.012));
        ctx.drawImage(fgCanvas, cropX, cropY, outW, outH, 0, 0, outW, outH);
        ctx.restore();
      } else {
        ctx.drawImage(fgCanvas, cropX, cropY, outW, outH, 0, 0, outW, outH);
      }

      return finalCanvas;
    },
    [source, backdrop, customColor, customBgImg, addShadow]
  );

  const renderComposite = useCallback(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    if (canvas.width !== source.width || canvas.height !== source.height) {
      canvas.width = source.width;
      canvas.height = source.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cutout = buildCutoutCanvas(true, false);
    if (!cutout) return;

    ctx.clearRect(0, 0, source.width, source.height);
    ctx.drawImage(cutout, 0, 0);

    // Interactive Before/After split overlay directly on canvas
    if (mode === 'compare') {
      const splitX = Math.round((comparePos / 100) * source.width);
      const origCanvas = document.createElement('canvas');
      origCanvas.width = source.width;
      origCanvas.height = source.height;
      const origCtx = origCanvas.getContext('2d');
      if (origCtx) {
        const origImg = origCtx.createImageData(source.width, source.height);
        origImg.data.set(source.pixels);
        origCtx.putImageData(origImg, 0, 0);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, source.height);
        ctx.clip();
        ctx.drawImage(origCanvas, 0, 0);
        ctx.restore();

        // Crisp vertical divider line
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 6;
        ctx.fillRect(splitX - 1.5, 0, 3, source.height);
        ctx.restore();
      }
    }
  }, [source, buildCutoutCanvas, mode, comparePos]);

  // Run Studio Neural Cutout (@imgly/background-removal) locally in browser
  const runStudioSegmentation = useCallback(
    async (src: SourceImageState, quality: AiModelQuality) => {
      const runId = ++runCounterRef.current;
      setAiRunning(true);
      setAiProgress(8);
      setAiStatusText('Preparing local studio cutout engine...');
      setError(null);

      try {
        // Resize canvas blob if very large so segmentation stays crisp & fast
        const inputCanvas = document.createElement('canvas');
        inputCanvas.width = src.width;
        inputCanvas.height = src.height;
        const inCtx = inputCanvas.getContext('2d');
        if (!inCtx) throw new Error('Canvas context unavailable.');
        const imgData = inCtx.createImageData(src.width, src.height);
        imgData.data.set(src.pixels);
        inCtx.putImageData(imgData, 0, 0);

        const pngBlob = await new Promise<Blob>((resolve, reject) => {
          inputCanvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Failed to encode working image.'))),
            'image/png'
          );
        });

        const { removeBackground } = await import('@imgly/background-removal');
        if (runCounterRef.current !== runId) return;

        const cutoutBlob = await removeBackground(pngBlob, {
          model: quality,
          output: { format: 'image/png', quality: 1 },
          progress: (key: string, current: number, total: number) => {
            if (runCounterRef.current !== runId) return;
            const ratio = total > 0 ? Math.min(1, current / total) : 0;
            if (key.includes('fetch')) {
              setAiStatusText('Downloading local cutout model (cached after first use)...');
              setAiProgress(Math.max(10, Math.round(10 + ratio * 55)));
            } else {
              setAiStatusText('Segmenting subject & refining hair/product edges...');
              setAiProgress(Math.max(68, Math.round(65 + ratio * 33)));
            }
          },
        });

        if (runCounterRef.current !== runId) return;

        const outUrl = URL.createObjectURL(cutoutBlob);
        try {
          const outImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Failed to decode cutout mask.'));
            el.src = outUrl;
          });

          const maskCanvas = document.createElement('canvas');
          maskCanvas.width = src.width;
          maskCanvas.height = src.height;
          const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
          if (!mCtx) throw new Error('Mask canvas unavailable.');
          mCtx.drawImage(outImg, 0, 0, src.width, src.height);
          const maskPixels = mCtx.getImageData(0, 0, src.width, src.height).data;

          const alpha = new Uint8ClampedArray(src.width * src.height);
          for (let i = 0; i < alpha.length; i++) {
            alpha[i] = maskPixels[i * 4 + 3];
          }

          aiAlphaRef.current = alpha;
          setAiReady(true);
          setAiProgress(100);
          showToast('Studio cutout complete — refine edges or download PNG');
        } finally {
          URL.revokeObjectURL(outUrl);
        }
      } catch {
        if (runCounterRef.current !== runId) return;
        // Seamless automatic fallback to Fast Color Key engine if offline / WebGL restricted
        setEngineMode('color-key');
        setError(
          'Studio neural model could not be fetched (offline or restricted network). Switched automatically to instant Color Cutout + Magic Wand mode.'
        );
      } finally {
        if (runCounterRef.current === runId) {
          setAiRunning(false);
          setAiStatusText('');
        }
      }
    },
    [showToast]
  );

  // Recompute refined mask whenever engine mode, AI mask, edge polish, or wand seeds update
  useEffect(() => {
    if (!source) return;
    let base: Uint8ClampedArray;
    if (engineMode === 'studio-ai' && aiAlphaRef.current) {
      base = aiAlphaRef.current;
    } else {
      base = computeColorKeyMask(
        source.pixels,
        source.width,
        source.height,
        tolerance,
        seeds,
        globalMatch
      );
    }

    if (engineMode === 'studio-ai' && seeds.length > 0) {
      base = applyWandSeeds(base, source.pixels, source.width, source.height, seeds, tolerance);
    }

    let polished = morphAlpha(base, source.width, source.height, edgeShift);
    polished = featherAlphaEdges(polished, source.width, source.height, feather);
    activeMaskRef.current = polished;
    renderComposite();
  }, [source, engineMode, aiReady, tolerance, globalMatch, seeds, edgeShift, feather, renderComposite]);

  useEffect(() => {
    renderComposite();
  }, [renderComposite]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
      setError('Unsupported file type. Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`File is too large (${formatBytes(file.size)}). Maximum supported size is 25 MB.`);
      return;
    }

    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Unable to decode this image file.'));
        el.src = url;
      });

      const scale = Math.min(1, MAX_WORK_DIM / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D context unavailable.');
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);

      manualMaskRef.current = new Uint8Array(w * h);
      aiAlphaRef.current = null;
      historyRef.current = [];
      setManualEditsCount(0);
      setSeeds([]);
      setAiReady(false);
      setEdgeShift(0);
      setFeather(1);
      setMode('compare');
      setComparePos(50);
      setZoom(100);

      const nextSource: SourceImageState = {
        file,
        width: w,
        height: h,
        origWidth: img.naturalWidth,
        origHeight: img.naturalHeight,
        pixels: new Uint8ClampedArray(imgData.data),
        previewUrl: url,
      };

      setSource((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return nextSource;
      });

      if (engineMode === 'studio-ai') {
        void runStudioSegmentation(nextSource, aiQuality);
      }
    } catch (err) {
      URL.revokeObjectURL(url);
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleCustomBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setCustomBgImg(img);
      setBackdrop('photo');
      URL.revokeObjectURL(url);
      showToast('Custom background photo applied');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Could not load custom background image.');
    };
    img.src = url;
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * source.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * source.height);
    return {
      x: Math.max(0, Math.min(source.width - 1, x)),
      y: Math.max(0, Math.min(source.height - 1, y)),
    };
  };

  const applyBrushAt = (cx: number, cy: number, value: 1 | 2) => {
    if (!source || !manualMaskRef.current) return;
    const manual = manualMaskRef.current;
    const { width, height } = source;
    const r = Math.max(2, Math.round((brushSize * Math.max(width, height)) / 700));
    const r2 = r * r;
    const minY = Math.max(0, cy - r);
    const maxY = Math.min(height - 1, cy + r);
    const minX = Math.max(0, cx - r);
    const maxX = Math.min(width - 1, cx + r);

    for (let y = minY; y <= maxY; y++) {
      const dy = y - cy;
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) {
          manual[y * width + x] = value;
        }
      }
    }
    renderComposite();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!source || aiRunning) return;
    const pt = getCanvasCoords(e);
    if (!pt) return;

    if (mode === 'compare') {
      isPaintingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setComparePos(Math.max(2, Math.min(98, Math.round((pt.x / source.width) * 100))));
      return;
    }

    if (mode === 'wand') {
      const p4 = (pt.y * source.width + pt.x) * 4;
      const nextSeed: SeedPoint = {
        x: pt.x,
        y: pt.y,
        r: source.pixels[p4],
        g: source.pixels[p4 + 1],
        b: source.pixels[p4 + 2],
      };
      setSeeds((prev) => [...prev.slice(-11), nextSeed]);
      showToast('Removed clicked background region');
      return;
    }

    if (mode === 'erase' || mode === 'restore') {
      if (manualMaskRef.current) {
        historyRef.current = [...historyRef.current.slice(-14), new Uint8Array(manualMaskRef.current)];
      }
      isPaintingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      applyBrushAt(pt.x, pt.y, mode === 'erase' ? 1 : 2);
      setManualEditsCount((c) => c + 1);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPaintingRef.current || !source) return;
    const pt = getCanvasCoords(e);
    if (!pt) return;
    if (mode === 'compare') {
      setComparePos(Math.max(2, Math.min(98, Math.round((pt.x / source.width) * 100))));
    } else if (mode === 'erase' || mode === 'restore') {
      applyBrushAt(pt.x, pt.y, mode === 'erase' ? 1 : 2);
    }
  };

  const handlePointerUp = () => {
    isPaintingRef.current = false;
  };

  const handleUndo = () => {
    const prev = historyRef.current.pop();
    if (prev) {
      manualMaskRef.current = prev;
      setManualEditsCount(historyRef.current.length);
      renderComposite();
      showToast('Undid last brush stroke', 'info');
    } else if (seeds.length > 0) {
      setSeeds((s) => s.slice(0, -1));
      showToast('Removed last wand point', 'info');
    }
  };

  const handleDownload = () => {
    if (!source) return;
    const targetFormat =
      backdrop === 'transparent' && exportFormat === 'image/jpeg' ? 'image/png' : exportFormat;
    const ext =
      targetFormat === 'image/png' ? 'png' : targetFormat === 'image/webp' ? 'webp' : 'jpg';

    const outCanvas = buildCutoutCanvas(true, autoCrop);
    if (!outCanvas) {
      setError('Could not render export canvas.');
      return;
    }

    outCanvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('Could not export cutout image.');
          return;
        }
        const filename = `${sanitizeBaseName(source.file.name)}-no-bg.${ext}`;
        downloadBlob(blob, filename);
        showToast(`Downloaded ${filename} (${formatBytes(blob.size)})`);
      },
      targetFormat,
      targetFormat === 'image/png' ? undefined : 0.95
    );
  };

  const handleReset = () => {
    runCounterRef.current += 1;
    if (source?.previewUrl) URL.revokeObjectURL(source.previewUrl);
    setSource(null);
    setSeeds([]);
    manualMaskRef.current = null;
    aiAlphaRef.current = null;
    activeMaskRef.current = null;
    historyRef.current = [];
    setManualEditsCount(0);
    setAiRunning(false);
    setAiReady(false);
    setZoom(100);
    setError(null);
  };

  const clampZoom = (val: number) => Math.max(50, Math.min(250, Math.round(val)));

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 15 : -15;
    setZoom((z) => clampZoom(z + delta));
  };

  // Calculate 100%-fit CSS dimensions so zoom scales smoothly from 50% up to 250%
  const availW = Math.max(240, stageSize.w - 32);
  const availH = Math.max(240, stageSize.h - 32);
  const fitScale = source
    ? Math.min(availW / source.width, availH / source.height)
    : 1;
  const displayW = source ? Math.max(48, Math.round(source.width * fitScale * (zoom / 100))) : 0;
  const displayH = source ? Math.max(48, Math.round(source.height * fitScale * (zoom / 100))) : 0;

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

      {!source ? (
        <FileDropzone
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          label="Drop a portrait, product photo, or logo to remove its background"
          hint="Maximum 25 MB · Studio Neural Subject Cutout (handles hair & complex scenes) + Before/After Compare + Touch-up Brush · 100% browser-local"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#0F172A]">{source.file.name}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {source.width} × {source.height}px
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {formatBytes(source.file.size)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={manualEditsCount === 0 && seeds.length === 0}
                onClick={handleUndo}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                New Image
              </button>
            </div>
          </div>

          {aiRunning && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#0F172A]">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                  {aiStatusText || 'Running local studio background removal...'}
                </span>
                <span className="font-mono text-[#2563EB] tabular-nums">{aiProgress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-200"
                  style={{ width: `${aiProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Interactive Studio Canvas */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="font-semibold text-[#0F172A]">
                    {mode === 'compare'
                      ? 'Before / After Split — Drag across image to compare'
                      : mode === 'wand'
                      ? 'Magic Wand — Click background pocket to erase'
                      : mode === 'erase'
                      ? 'Erase Brush — Drag to remove extra areas'
                      : mode === 'restore'
                      ? 'Restore Brush — Drag to restore subject detail'
                      : 'Clean Cutout Preview'}
                  </span>
                  {mode === 'compare' && (
                    <span className="font-mono text-[11px] text-[#2563EB] tabular-nums">
                      ({comparePos}% / {100 - comparePos}%)
                    </span>
                  )}
                </div>

                {/* Zoom In / Zoom Out Controls (50% – 250%) */}
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => clampZoom(z - 15))}
                    disabled={zoom <= 50}
                    title="Zoom Out"
                    aria-label="Zoom out"
                    className="flex h-6 w-6 items-center justify-center rounded text-[#475569] hover:bg-slate-200/70 hover:text-[#0F172A] disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <input
                    type="range"
                    aria-label="Preview zoom level"
                    min={50}
                    max={250}
                    step={5}
                    value={zoom}
                    onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
                    className="w-20 sm:w-24 accent-[#2563EB] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom(100)}
                    title="Reset zoom to 100% Fit"
                    className="min-w-[42px] rounded px-1 py-0.5 text-center font-mono text-[11px] font-bold text-[#0F172A] tabular-nums hover:bg-slate-200/70 cursor-pointer transition-colors"
                  >
                    {zoom}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => clampZoom(z + 15))}
                    disabled={zoom >= 250}
                    title="Zoom In (up to 250%)"
                    aria-label="Zoom in"
                    className="flex h-6 w-6 items-center justify-center rounded text-[#475569] hover:bg-slate-200/70 hover:text-[#0F172A] disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => (z === 250 ? 100 : 250))}
                    title={zoom === 250 ? 'Reset to 100%' : 'Jump to 250% Max Zoom'}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                      zoom === 250
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-200/80 text-[#475569] hover:bg-slate-300/80'
                    }`}
                  >
                    250%
                  </button>
                </div>
              </div>

              <div
                ref={stageBoxRef}
                onWheel={handleStageWheel}
                className="checkerboard-bg relative flex h-[440px] sm:h-[520px] w-full overflow-auto p-4"
              >
                <div className="m-auto shrink-0">
                  <canvas
                    ref={canvasRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    style={{
                      width: `${displayW}px`,
                      height: `${displayH}px`,
                    }}
                    className={`block rounded shadow-sm touch-none ${
                      mode === 'compare'
                        ? 'cursor-ew-resize'
                        : mode === 'wand'
                        ? 'cursor-crosshair'
                        : mode === 'erase' || mode === 'restore'
                        ? 'cursor-cell'
                        : 'cursor-default'
                    }`}
                  />
                </div>
              </div>

              {mode === 'compare' && (
                <div className="flex items-center gap-3 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs">
                  <span className="font-semibold text-[#475569]">Before</span>
                  <input
                    type="range"
                    aria-label="Before and after comparison position"
                    min={0}
                    max={100}
                    value={comparePos}
                    onChange={(e) => setComparePos(Number(e.target.value))}
                    className="flex-1 accent-[#2563EB]"
                  />
                  <span className="font-semibold text-[#2563EB]">After</span>
                </div>
              )}
            </div>

            {/* Studio Control Panel */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
              {/* Engine Selector */}
              <div>
                <p className="text-xs font-semibold text-[#0F172A]">Cutout Engine</p>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    disabled={aiRunning}
                    onClick={() => {
                      setEngineMode('studio-ai');
                      if (source && !aiAlphaRef.current) {
                        void runStudioSegmentation(source, aiQuality);
                      }
                    }}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      engineMode === 'studio-ai'
                        ? 'bg-white text-[#2563EB] shadow-sm'
                        : 'text-[#475569]'
                    }`}
                  >
                    Studio Subject
                  </button>
                  <button
                    type="button"
                    disabled={aiRunning}
                    onClick={() => setEngineMode('color-key')}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      engineMode === 'color-key'
                        ? 'bg-white text-[#2563EB] shadow-sm'
                        : 'text-[#475569]'
                    }`}
                  >
                    Color / Logo
                  </button>
                </div>

                {engineMode === 'studio-ai' && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <select
                      aria-label="Cutout precision model"
                      value={aiQuality}
                      disabled={aiRunning}
                      onChange={(e) => {
                        const nextQ = e.target.value as AiModelQuality;
                        setAiQuality(nextQ);
                        if (source) void runStudioSegmentation(source, nextQ);
                      }}
                      className="input-field flex-1 text-xs"
                    >
                      <option value="isnet_quint8">Standard Studio (Fast)</option>
                      <option value="isnet_fp16">Ultra Precision HD (Fine Hair)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Interactive Tool Modes */}
              <div className="border-t border-slate-100 pt-3.5">
                <p className="text-xs font-semibold text-[#0F172A]">Inspect &amp; Touch-Up</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'compare', label: 'Split Compare', icon: Columns2 },
                      { id: 'view', label: 'Clean View', icon: Sparkles },
                      { id: 'wand', label: 'Magic Wand', icon: Pipette },
                      { id: 'erase', label: 'Erase Brush', icon: Eraser },
                      { id: 'restore', label: 'Restore Brush', icon: Brush },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = mode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setMode(item.id)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                            : 'border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-slate-300'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Precision Edge Controls */}
              <div className="space-y-3 border-t border-slate-100 pt-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>Edge &amp; Mask Polish</span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="bg-shift" className="text-[#475569]">
                      Edge Trim / Expand
                    </label>
                    <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                      {edgeShift > 0 ? `+${edgeShift}px` : `${edgeShift}px`}
                    </span>
                  </div>
                  <input
                    id="bg-shift"
                    type="range"
                    min={-3}
                    max={3}
                    step={1}
                    value={edgeShift}
                    onChange={(e) => setEdgeShift(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#2563EB]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="bg-feather" className="text-[#475569]">
                      Edge Smoothness
                    </label>
                    <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                      {feather}px
                    </span>
                  </div>
                  <input
                    id="bg-feather"
                    type="range"
                    min={0}
                    max={5}
                    step={1}
                    value={feather}
                    onChange={(e) => setFeather(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#2563EB]"
                  />
                </div>

                {(engineMode === 'color-key' || mode === 'wand') && (
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="bg-tol" className="text-[#475569]">
                        Color Sensitivity
                      </label>
                      <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                        {tolerance}%
                      </span>
                    </div>
                    <input
                      id="bg-tol"
                      type="range"
                      min={5}
                      max={85}
                      step={1}
                      value={tolerance}
                      onChange={(e) => setTolerance(Number(e.target.value))}
                      className="mt-1.5 w-full accent-[#2563EB]"
                    />
                  </div>
                )}

                {engineMode === 'color-key' && (
                  <label className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={globalMatch}
                      onChange={(e) => setGlobalMatch(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#2563EB]"
                    />
                    <span>Clear enclosed interior holes too</span>
                  </label>
                )}

                {(mode === 'erase' || mode === 'restore') && (
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="bg-brush" className="text-[#475569]">
                        Brush Size
                      </label>
                      <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                        {brushSize}px
                      </span>
                    </div>
                    <input
                      id="bg-brush"
                      type="range"
                      min={6}
                      max={90}
                      step={2}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="mt-1.5 w-full accent-[#2563EB]"
                    />
                  </div>
                )}
              </div>

              {/* Studio Backdrop Replacement */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
                <p className="text-xs font-semibold text-[#0F172A]">Backdrop Replacement</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'transparent', label: 'Transparent' },
                      { id: 'white', label: 'White' },
                      { id: 'soft-gray', label: 'Studio' },
                      { id: 'dark', label: 'Dark' },
                      { id: 'blue', label: 'Blue' },
                      { id: 'grad-sunset', label: 'Sunset' },
                      { id: 'grad-indigo', label: 'Indigo' },
                      { id: 'custom', label: 'Color' },
                    ] as const
                  ).map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setBackdrop(bg.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        backdrop === bg.id
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                          : 'border-slate-200 bg-[#F8FAFC] text-[#475569]'
                      }`}
                    >
                      {bg.label}
                    </button>
                  ))}
                  {backdrop === 'custom' && (
                    <input
                      type="color"
                      aria-label="Custom background color"
                      value={customColor}
                      onChange={(e) => setCustomColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                    />
                  )}
                </div>

                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#2563EB] hover:border-[#2563EB]">
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{customBgImg ? 'Change Custom Background Photo' : 'Upload Background Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleCustomBgUpload}
                    className="hidden"
                  />
                </label>

                <div className="space-y-1.5 pt-0.5">
                  {backdrop !== 'transparent' && (
                    <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addShadow}
                        onChange={(e) => setAddShadow(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#2563EB]"
                      />
                      <span>Add soft studio drop shadow</span>
                    </label>
                  )}
                  <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCrop}
                      onChange={(e) => setAutoCrop(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#2563EB]"
                    />
                    <span>Auto-crop tight to subject</span>
                  </label>
                </div>
              </div>

              {/* Export & Download */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
                <div>
                  <label htmlFor="bg-fmt" className="block text-xs font-semibold text-[#0F172A]">
                    Download Format
                  </label>
                  <select
                    id="bg-fmt"
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
                    className="input-field mt-1 text-xs"
                  >
                    <option value="image/png">PNG (Lossless Transparency)</option>
                    <option value="image/webp">WebP (Compact Transparency)</option>
                    <option value="image/jpeg" disabled={backdrop === 'transparent'}>
                      JPG (Requires solid/photo backdrop)
                    </option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={aiRunning}
                  onClick={handleDownload}
                  className="btn-primary w-full py-2.5"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Studio Cutout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
