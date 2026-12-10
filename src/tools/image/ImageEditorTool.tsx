import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SlidersHorizontal,
  Maximize2,
  Crop,
  PenTool,
  Type,
  Shapes,
  Smile,
  Frame,
  Scan,
  Layers,
  Wand2,
  Stamp,
  EyeOff,
  Undo2,
  Redo2,
  Eye,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Download,
  Upload,
  Trash2,
  Copy,
  Lock,
  Unlock,
  Check,
  Plus,
  Minus,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  ArrowLeftRight,
  Sparkles,
  Loader2,
  ArrowLeft,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  downloadBlob,
  formatBytes,
  sanitizeBaseName,
} from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import { useTheme } from '../../lib/theme';
import { useSEO } from '../../lib/seo';
import { Link, useRouter } from '../../lib/router';
import { TOOL_MAP } from '../../data/toolsCatalog';

function loadImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

/* ============================================================================
 * TYPES & CONSTANTS
 * ============================================================================ */

type EditorTab =
  | 'filter'
  | 'remove-bg'
  | 'resize'
  | 'crop'
  | 'draw'
  | 'text'
  | 'shapes'
  | 'stickers'
  | 'frame'
  | 'corners'
  | 'merge'
  | 'watermark'
  | 'blur';

interface FilterSettings {
  preset: string;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  hue: number;
  grayscale: number;
  sepia: number;
  blur: number;
  vignette: number;
  invert: number;
}

interface StrokePath {
  id: string;
  mode: 'pen' | 'highlighter' | 'line' | 'arrow';
  color: string;
  size: number;
  opacity: number;
  points: Array<{ x: number; y: number }>;
}

interface TextLayer {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  bgColor: string;
  hasBg: boolean;
  bold: boolean;
  italic: boolean;
  stroke: boolean;
  strokeColor: string;
  shadow: boolean;
  rotation: number;
  opacity: number;
}

type ShapeKind = 'rect' | 'rounded' | 'circle' | 'triangle' | 'star' | 'arrow' | 'line';

interface ShapeLayer {
  id: string;
  kind: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: boolean;
  fillColor: string;
  stroke: boolean;
  strokeColor: string;
  strokeWidth: number;
  rotation: number;
  opacity: number;
}

interface StickerLayer {
  id: string;
  kind: 'emoji' | 'badge';
  content: string;
  badgeColor?: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  opacity: number;
}

interface BlurBoxLayer {
  id: string;
  mode: 'pixelate' | 'blur' | 'solid';
  x: number;
  y: number;
  width: number;
  height: number;
  strength: number;
  color: string;
}

type FrameStyle =
  | 'none'
  | 'polaroid'
  | 'gallery'
  | 'minimal'
  | 'dark-studio'
  | 'double'
  | 'accent';

interface FrameSettings {
  style: FrameStyle;
  thickness: number;
  color: string;
  caption: string;
}

interface CornerSettings {
  radiusPct: number;
  bgFill: string;
}

type MergeMode = 'overlay' | 'side-by-side' | 'top-bottom';

interface MergeSettings {
  active: boolean;
  mode: MergeMode;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  radius: number;
  gap: number;
  bgColor: string;
  swapped: boolean;
}

interface WatermarkSettings {
  enabled: boolean;
  text: string;
  mode: 'tiled' | 'bottom-right' | 'center';
  color: string;
  opacity: number;
  size: number;
  angle: number;
}

type BgBackdrop = 'transparent' | 'white' | 'dark' | 'blue' | 'sunset' | 'custom';

interface BackdropSettings {
  mode: BgBackdrop;
  customColor: string;
}

interface TransformSettings {
  rotation: number;
  straighten: number;
  flipH: boolean;
  flipV: boolean;
}

interface EditorSnapshot {
  baseDataUrl: string;
  baseWidth: number;
  baseHeight: number;
  filters: FilterSettings;
  transforms: TransformSettings;
  strokes: StrokePath[];
  texts: TextLayer[];
  shapes: ShapeLayer[];
  stickers: StickerLayer[];
  blurBoxes: BlurBoxLayer[];
  frame: FrameSettings;
  corners: CornerSettings;
  merge: MergeSettings;
  watermark: WatermarkSettings;
  backdrop: BackdropSettings;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type SelectedItem =
  | { type: 'text'; id: string }
  | { type: 'shape'; id: string }
  | { type: 'sticker'; id: string }
  | { type: 'blur'; id: string }
  | { type: 'merge' }
  | null;

interface CanvasLayerBox {
  target: NonNullable<SelectedItem>;
  // Normalized 0..1 relative to the FULL rendered canvas (including frame)
  x: number;
  y: number;
  w: number;
  h: number;
}

const DEFAULT_FILTERS: FilterSettings = {
  preset: 'original',
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  hue: 0,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  vignette: 0,
  invert: 0,
};

const DEFAULT_TRANSFORMS: TransformSettings = {
  rotation: 0,
  straighten: 0,
  flipH: false,
  flipV: false,
};

const DEFAULT_FRAME: FrameSettings = {
  style: 'none',
  thickness: 28,
  color: '#FFFFFF',
  caption: '',
};

const DEFAULT_CORNERS: CornerSettings = {
  radiusPct: 0,
  bgFill: 'transparent',
};

const DEFAULT_MERGE: MergeSettings = {
  active: false,
  mode: 'overlay',
  x: 0.72,
  y: 0.72,
  scale: 0.34,
  opacity: 1,
  radius: 8,
  gap: 12,
  bgColor: '#FFFFFF',
  swapped: false,
};

const DEFAULT_WATERMARK: WatermarkSettings = {
  enabled: false,
  text: 'TOOLIXOO',
  mode: 'bottom-right',
  color: '#FFFFFF',
  opacity: 45,
  size: 32,
  angle: -25,
};

const DEFAULT_BACKDROP: BackdropSettings = {
  mode: 'transparent',
  customColor: '#2563EB',
};

const FILTER_PRESETS: Array<{ id: string; label: string; values: Partial<FilterSettings> }> = [
  { id: 'original', label: 'Original', values: {} },
  { id: 'vivid', label: 'Vivid', values: { brightness: 106, contrast: 116, saturation: 136 } },
  { id: 'sunset', label: 'Warm Sunset', values: { brightness: 104, contrast: 108, saturation: 118, warmth: 24, sepia: 14 } },
  { id: 'cool', label: 'Cool Tone', values: { brightness: 102, contrast: 110, saturation: 94, warmth: -22, hue: -6 } },
  { id: 'bw', label: 'Crisp B&W', values: { brightness: 104, contrast: 126, saturation: 0, grayscale: 100 } },
  { id: 'vintage', label: 'Vintage', values: { brightness: 103, contrast: 92, saturation: 82, sepia: 46, vignette: 28 } },
  { id: 'cinematic', label: 'Cinematic', values: { brightness: 96, contrast: 124, saturation: 88, warmth: -8, vignette: 35 } },
  { id: 'studio', label: 'Studio Bright', values: { brightness: 114, contrast: 108, saturation: 106 } },
  { id: 'dramatic', label: 'Dramatic', values: { brightness: 92, contrast: 140, saturation: 78, vignette: 45 } },
  { id: 'matte', label: 'Matte Fade', values: { brightness: 108, contrast: 84, saturation: 88, sepia: 12 } },
];

const COLOR_SWATCHES = [
  '#FFFFFF',
  '#0F172A',
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#06B6D4',
  '#2563EB',
  '#8B5CF6',
  '#EC4899',
];

const FONT_OPTIONS = [
  { label: 'Modern Sans', value: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { label: 'Bold Display', value: "Impact, 'Arial Black', sans-serif" },
  { label: 'Editorial Serif', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Mono Code', value: "'JetBrains Mono', monospace" },
  { label: 'Hand Script', value: "'Comic Sans MS', 'Brush Script MT', cursive" },
];

const BADGE_STICKERS = [
  { label: 'NEW', color: '#2563EB' },
  { label: 'SALE', color: '#DC2626' },
  { label: 'HOT', color: '#EA580C' },
  { label: 'PRO', color: '#7C3AED' },
  { label: 'FREE', color: '#16A34A' },
  { label: '100%', color: '#0F172A' },
  { label: 'VIP', color: '#D97706' },
  { label: 'TOP', color: '#0891B2' },
];

const EMOJI_STICKERS = [
  '🔥', '✨', '❤️', '😍', '🎉', '⭐', '💯', '🚀',
  '👑', '⚡', '📸', '✅', '😎', '💡', '💎', '🌈',
  '🎯', '📌', '🏷️', '💫', '👍', '🙌', '🎵', '🌸',
];

const STUDIO_TOOLS: Array<{ id: EditorTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'filter', label: 'Filter', icon: SlidersHorizontal },
  { id: 'remove-bg', label: 'Remove BG', icon: Wand2 },
  { id: 'resize', label: 'Resize', icon: Maximize2 },
  { id: 'crop', label: 'Crop', icon: Crop },
  { id: 'draw', label: 'Draw', icon: PenTool },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'shapes', label: 'Shapes', icon: Shapes },
  { id: 'stickers', label: 'Stickers', icon: Smile },
  { id: 'frame', label: 'Frame', icon: Frame },
  { id: 'corners', label: 'Corners', icon: Scan },
  { id: 'merge', label: 'Merge', icon: Layers },
  { id: 'watermark', label: 'Watermark', icon: Stamp },
  { id: 'blur', label: 'Blur Box', icon: EyeOff },
];

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  headLen: number
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

// Fast border color-key background removal (instant offline mode)
function runFastColorKeyCutout(img: HTMLImageElement, tolerance: number): string {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img.src;
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Sample 4 corners + edge midpoints
  const samples: Array<[number, number, number]> = [];
  const pts: Array<[number, number]> = [
    [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
    [Math.floor(w / 2), 0], [Math.floor(w / 2), h - 1],
    [0, Math.floor(h / 2)], [w - 1, Math.floor(h / 2)],
  ];
  for (const [sx, sy] of pts) {
    const i = (sy * w + sx) * 4;
    if (d[i + 3] > 20) samples.push([d[i], d[i + 1], d[i + 2]]);
  }

  const thr = 16 + tolerance * 2.2;
  const soft = 26;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const push = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    visited[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    push(0, y);
    push(w - 1, y);
  }

  const dist = (r: number, g: number, b: number) => {
    let best = 9999;
    for (const [sr, sg, sb] of samples) {
      const dr = r - sr;
      const dg = g - sg;
      const db = b - sb;
      const v = Math.sqrt(dr * dr * 2 + dg * dg * 4 + db * db * 3) * 0.58;
      if (v < best) best = v;
    }
    return best;
  };

  while (head < tail) {
    const p = queue[head++];
    const p4 = p * 4;
    const dd = dist(d[p4], d[p4 + 1], d[p4 + 2]);
    if (dd <= thr) {
      d[p4 + 3] = 0;
    } else if (dd < thr + soft) {
      d[p4 + 3] = Math.min(d[p4 + 3], Math.round(((dd - thr) / soft) * 255));
      continue;
    } else {
      continue;
    }
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) push(x - 1, y);
    if (x + 1 < w) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y + 1 < h) push(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
  return off.toDataURL('image/png');
}

/* ============================================================================
 * COMPOSITE RENDERER (Used for BOTH live preview & full-res export)
 * ============================================================================ */

interface RenderOptions {
  baseImg: HTMLImageElement;
  mergeImg: HTMLImageElement | null;
  filters: FilterSettings;
  transforms: TransformSettings;
  strokes: StrokePath[];
  activeStroke?: StrokePath | null;
  texts: TextLayer[];
  shapes: ShapeLayer[];
  stickers: StickerLayer[];
  blurBoxes: BlurBoxLayer[];
  frame: FrameSettings;
  corners: CornerSettings;
  merge: MergeSettings;
  watermark: WatermarkSettings;
  backdrop: BackdropSettings;
  compareOriginal?: boolean;
  maxDimension?: number;
}

function computeContentSize(
  baseImg: HTMLImageElement,
  mergeImg: HTMLImageElement | null,
  transforms: TransformSettings,
  merge: MergeSettings
): { width: number; height: number } {
  const swapped90 = Math.abs(transforms.rotation % 180) === 90;
  const bw = swapped90 ? baseImg.naturalHeight : baseImg.naturalWidth;
  const bh = swapped90 ? baseImg.naturalWidth : baseImg.naturalHeight;

  if (merge.active && mergeImg && merge.mode === 'side-by-side') {
    const mScale = bh / Math.max(1, mergeImg.naturalHeight);
    const mw = Math.round(mergeImg.naturalWidth * mScale);
    return { width: bw + mw + merge.gap, height: bh };
  }
  if (merge.active && mergeImg && merge.mode === 'top-bottom') {
    const mScale = bw / Math.max(1, mergeImg.naturalWidth);
    const mh = Math.round(mergeImg.naturalHeight * mScale);
    return { width: bw, height: bh + mh + merge.gap };
  }
  return { width: bw, height: bh };
}

function renderComposition(canvas: HTMLCanvasElement, opts: RenderOptions): {
  contentX: number;
  contentY: number;
  contentW: number;
  contentH: number;
  totalW: number;
  totalH: number;
  boxes: CanvasLayerBox[];
} {
  const {
    baseImg,
    mergeImg,
    filters,
    transforms,
    strokes,
    activeStroke,
    texts,
    shapes,
    stickers,
    blurBoxes,
    frame,
    corners,
    merge,
    watermark,
    backdrop,
    compareOriginal = false,
    maxDimension,
  } = opts;

  const naturalContent = compareOriginal
    ? { width: baseImg.naturalWidth, height: baseImg.naturalHeight }
    : computeContentSize(baseImg, mergeImg, transforms, merge);

  let scale = 1;
  if (maxDimension && Math.max(naturalContent.width, naturalContent.height) > maxDimension) {
    scale = maxDimension / Math.max(naturalContent.width, naturalContent.height);
  }

  const contentW = Math.max(1, Math.round(naturalContent.width * scale));
  const contentH = Math.max(1, Math.round(naturalContent.height * scale));
  const refUnit = Math.max(contentW, contentH) / 1000;

  let padTop = 0;
  let padRight = 0;
  let padBottom = 0;
  let padLeft = 0;

  if (!compareOriginal && frame.style !== 'none') {
    const t = Math.round(frame.thickness * refUnit);
    if (frame.style === 'polaroid') {
      padTop = t;
      padLeft = t;
      padRight = t;
      padBottom = Math.round(t * 3.1);
    } else if (frame.style === 'gallery') {
      const g = Math.round(t * 1.45);
      padTop = g;
      padRight = g;
      padBottom = g;
      padLeft = g;
    } else if (frame.style === 'minimal') {
      const m = Math.max(3, Math.round(t * 0.45));
      padTop = m;
      padRight = m;
      padBottom = m;
      padLeft = m;
    } else {
      padTop = t;
      padRight = t;
      padBottom = t;
      padLeft = t;
    }
  }

  const totalW = contentW + padLeft + padRight;
  const totalH = contentH + padTop + padBottom;
  const boxes: CanvasLayerBox[] = [];

  canvas.width = totalW;
  canvas.height = totalH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return { contentX: padLeft, contentY: padTop, contentW, contentH, totalW, totalH, boxes };
  ctx.clearRect(0, 0, totalW, totalH);

  if (compareOriginal) {
    ctx.drawImage(baseImg, 0, 0, totalW, totalH);
    return { contentX: 0, contentY: 0, contentW: totalW, contentH: totalH, totalW, totalH, boxes };
  }

  // Optional corner outer fill
  if (corners.bgFill !== 'transparent') {
    ctx.fillStyle = corners.bgFill;
    ctx.fillRect(0, 0, totalW, totalH);
  }

  // Frame outer area
  if (frame.style !== 'none') {
    if (frame.style === 'dark-studio') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, totalW, totalH);
    } else if (frame.style === 'accent') {
      const grad = ctx.createLinearGradient(0, 0, totalW, totalH);
      grad.addColorStop(0, frame.color === '#FFFFFF' ? '#2563EB' : frame.color);
      grad.addColorStop(1, '#7C3AED');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, totalW, totalH);
    } else {
      ctx.fillStyle = frame.color;
      ctx.fillRect(0, 0, totalW, totalH);
    }

    if (frame.style === 'double') {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = Math.max(2, Math.round(3 * refUnit));
      const inset = Math.round(padLeft * 0.42);
      ctx.strokeRect(inset, inset, totalW - inset * 2, totalH - inset * 2);
    } else if (frame.style === 'gallery') {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = Math.max(1, Math.round(2 * refUnit));
      ctx.strokeRect(padLeft - 2, padTop - 2, contentW + 4, contentH + 4);
    }
  }

  ctx.save();
  ctx.translate(padLeft, padTop);

  // Rounded corners clip
  const cornerRadiusPx = (corners.radiusPct / 100) * Math.min(contentW, contentH);
  if (cornerRadiusPx > 0) {
    drawRoundedRectPath(ctx, 0, 0, contentW, contentH, cornerRadiusPx);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(0, 0, contentW, contentH);
    ctx.clip();
  }

  // Optional Backdrop behind transparent/cutout photo
  if (backdrop.mode !== 'transparent') {
    if (backdrop.mode === 'white') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, contentW, contentH);
    } else if (backdrop.mode === 'dark') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, contentW, contentH);
    } else if (backdrop.mode === 'blue') {
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(0, 0, contentW, contentH);
    } else if (backdrop.mode === 'sunset') {
      const grad = ctx.createLinearGradient(0, 0, contentW, contentH);
      grad.addColorStop(0, '#F97316');
      grad.addColorStop(1, '#EC4899');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, contentW, contentH);
    } else if (backdrop.mode === 'custom') {
      ctx.fillStyle = backdrop.customColor;
      ctx.fillRect(0, 0, contentW, contentH);
    }
  }

  const cssFilter = [
    `brightness(${filters.brightness}%)`,
    `contrast(${filters.contrast}%)`,
    `saturate(${filters.saturation}%)`,
    `hue-rotate(${filters.hue}deg)`,
    `grayscale(${filters.grayscale}%)`,
    `sepia(${filters.sepia}%)`,
    filters.blur > 0 ? `blur(${(filters.blur * scale).toFixed(2)}px)` : '',
    filters.invert > 0 ? `invert(${filters.invert}%)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const drawTransformedBase = (dx: number, dy: number, dw: number, dh: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, dh);
    ctx.clip();
    ctx.filter = cssFilter || 'none';
    ctx.translate(dx + dw / 2, dy + dh / 2);
    const totalRad = ((transforms.rotation + transforms.straighten) * Math.PI) / 180;
    ctx.rotate(totalRad);
    ctx.scale(transforms.flipH ? -1 : 1, transforms.flipV ? -1 : 1);

    const straightenRad = Math.abs((transforms.straighten * Math.PI) / 180);
    const autoZoom =
      straightenRad > 0.001 ? Math.cos(straightenRad) + Math.sin(straightenRad) * Math.max(dw / dh, dh / dw) : 1;

    const swapped90 = Math.abs(transforms.rotation % 180) === 90;
    const drawW = (swapped90 ? dh : dw) * autoZoom;
    const drawH = (swapped90 ? dw : dh) * autoZoom;
    ctx.drawImage(baseImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  };

  if (merge.active && mergeImg && merge.mode === 'side-by-side') {
    ctx.fillStyle = merge.bgColor;
    ctx.fillRect(0, 0, contentW, contentH);
    const swapped90 = Math.abs(transforms.rotation % 180) === 90;
    const baseNatW = swapped90 ? baseImg.naturalHeight : baseImg.naturalWidth;
    const baseW = Math.round(baseNatW * scale);
    const gapPx = Math.round(merge.gap * scale);
    const secondW = Math.max(1, contentW - baseW - gapPx);
    if (!merge.swapped) {
      drawTransformedBase(0, 0, baseW, contentH);
      ctx.save();
      ctx.filter = cssFilter || 'none';
      ctx.drawImage(mergeImg, baseW + gapPx, 0, secondW, contentH);
      ctx.restore();
    } else {
      ctx.save();
      ctx.filter = cssFilter || 'none';
      ctx.drawImage(mergeImg, 0, 0, secondW, contentH);
      ctx.restore();
      drawTransformedBase(secondW + gapPx, 0, baseW, contentH);
    }
  } else if (merge.active && mergeImg && merge.mode === 'top-bottom') {
    ctx.fillStyle = merge.bgColor;
    ctx.fillRect(0, 0, contentW, contentH);
    const swapped90 = Math.abs(transforms.rotation % 180) === 90;
    const baseNatH = swapped90 ? baseImg.naturalWidth : baseImg.naturalHeight;
    const baseH = Math.round(baseNatH * scale);
    const gapPx = Math.round(merge.gap * scale);
    const secondH = Math.max(1, contentH - baseH - gapPx);
    if (!merge.swapped) {
      drawTransformedBase(0, 0, contentW, baseH);
      ctx.save();
      ctx.filter = cssFilter || 'none';
      ctx.drawImage(mergeImg, 0, baseH + gapPx, contentW, secondH);
      ctx.restore();
    } else {
      ctx.save();
      ctx.filter = cssFilter || 'none';
      ctx.drawImage(mergeImg, 0, 0, contentW, secondH);
      ctx.restore();
      drawTransformedBase(0, secondH + gapPx, contentW, baseH);
    }
  } else {
    drawTransformedBase(0, 0, contentW, contentH);
  }

  // Warmth tint
  if (filters.warmth !== 0) {
    ctx.save();
    const alpha = Math.min(0.32, Math.abs(filters.warmth) / 140);
    ctx.fillStyle = filters.warmth > 0 ? `rgba(255, 148, 56, ${alpha})` : `rgba(56, 152, 255, ${alpha})`;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillRect(0, 0, contentW, contentH);
    ctx.restore();
  }

  // Vignette
  if (filters.vignette > 0) {
    ctx.save();
    const cx = contentW / 2;
    const cy = contentH / 2;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.35, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(filters.vignette / 100) * 0.82})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, contentW, contentH);
    ctx.restore();
  }

  // Blur / Privacy Censor Boxes (applied right over the photo!)
  for (const bb of blurBoxes) {
    const bw = Math.max(10, bb.width * contentW);
    const bh = Math.max(10, bb.height * contentH);
    const bx = bb.x * contentW - bw / 2;
    const by = bb.y * contentH - bh / 2;

    if (bb.mode === 'solid') {
      ctx.save();
      ctx.fillStyle = bb.color;
      drawRoundedRectPath(ctx, bx, by, bw, bh, 6 * refUnit);
      ctx.fill();
      ctx.restore();
    } else if (bb.mode === 'pixelate') {
      const pxStep = Math.max(4, Math.round(bb.strength * refUnit * 1.4));
      const sx = clamp(Math.round(padLeft + bx), 0, totalW - 1);
      const sy = clamp(Math.round(padTop + by), 0, totalH - 1);
      const sw = clamp(Math.round(bw), 1, totalW - sx);
      const sh = clamp(Math.round(bh), 1, totalH - sy);
      const tiny = document.createElement('canvas');
      tiny.width = Math.max(1, Math.round(sw / pxStep));
      tiny.height = Math.max(1, Math.round(sh / pxStep));
      const tctx = tiny.getContext('2d');
      if (tctx) {
        tctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, tiny.width, tiny.height);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tiny, 0, 0, tiny.width, tiny.height, bx, by, bw, bh);
        ctx.restore();
      }
    } else {
      const sx = clamp(Math.round(padLeft + bx), 0, totalW - 1);
      const sy = clamp(Math.round(padTop + by), 0, totalH - 1);
      const sw = clamp(Math.round(bw), 1, totalW - sx);
      const sh = clamp(Math.round(bh), 1, totalH - sy);
      const snap = document.createElement('canvas');
      snap.width = sw;
      snap.height = sh;
      const sctx = snap.getContext('2d');
      if (sctx) {
        sctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx, by, bw, bh);
        ctx.clip();
        ctx.filter = `blur(${Math.max(4, bb.strength * refUnit * 1.2).toFixed(1)}px)`;
        ctx.drawImage(snap, bx - 10, by - 10, bw + 20, bh + 20);
        ctx.restore();
      }
    }

    boxes.push({
      target: { type: 'blur', id: bb.id },
      x: (padLeft + bx) / totalW,
      y: (padTop + by) / totalH,
      w: bw / totalW,
      h: bh / totalH,
    });
  }

  // Merge Overlay / PiP
  if (merge.active && mergeImg && merge.mode === 'overlay') {
    const mw = contentW * merge.scale;
    const mh = mw * (mergeImg.naturalHeight / Math.max(1, mergeImg.naturalWidth));
    const mx = merge.x * contentW - mw / 2;
    const my = merge.y * contentH - mh / 2;
    ctx.save();
    ctx.globalAlpha = merge.opacity;
    const r = (merge.radius / 100) * Math.min(mw, mh);
    drawRoundedRectPath(ctx, mx, my, mw, mh, r);
    ctx.clip();
    ctx.drawImage(mergeImg, mx, my, mw, mh);
    ctx.restore();

    boxes.push({
      target: { type: 'merge' },
      x: (padLeft + mx) / totalW,
      y: (padTop + my) / totalH,
      w: mw / totalW,
      h: mh / totalH,
    });
  }

  // Watermark
  if (watermark.enabled && watermark.text.trim()) {
    ctx.save();
    const wFontPx = Math.max(14, Math.round(watermark.size * refUnit));
    ctx.font = `700 ${wFontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillStyle = watermark.color;
    ctx.globalAlpha = watermark.opacity / 100;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 4 * refUnit;
    const label = watermark.text.trim();

    if (watermark.mode === 'tiled') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const stepX = Math.max(ctx.measureText(label).width + 90 * refUnit, 180 * refUnit);
      const stepY = Math.max(wFontPx * 3.4, 120 * refUnit);
      ctx.translate(contentW / 2, contentH / 2);
      ctx.rotate((watermark.angle * Math.PI) / 180);
      const span = Math.hypot(contentW, contentH);
      for (let y = -span; y <= span; y += stepY) {
        for (let x = -span; x <= span; x += stepX) {
          ctx.fillText(label, x, y);
        }
      }
    } else if (watermark.mode === 'center') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.translate(contentW / 2, contentH / 2);
      ctx.rotate((watermark.angle * Math.PI) / 180);
      ctx.fillText(label, 0, 0);
    } else {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, contentW - 24 * refUnit, contentH - 20 * refUnit);
    }
    ctx.restore();
  }

  // Freehand Strokes
  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;
  for (const s of allStrokes) {
    if (s.points.length === 0) continue;
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = Math.max(1.5, s.size * refUnit);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = s.mode === 'highlighter' ? Math.min(0.45, s.opacity) : s.opacity;

    if (s.mode === 'line' || s.mode === 'arrow') {
      const first = s.points[0];
      const last = s.points[s.points.length - 1];
      const x1 = first.x * contentW;
      const y1 = first.y * contentH;
      const x2 = last.x * contentW;
      const y2 = last.y * contentH;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (s.mode === 'arrow') {
        drawArrowHead(ctx, x1, y1, x2, y2, Math.max(12 * refUnit, s.size * refUnit * 2.8));
      }
    } else {
      ctx.beginPath();
      const p0 = s.points[0];
      ctx.moveTo(p0.x * contentW, p0.y * contentH);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * contentW, s.points[i].y * contentH);
      }
      if (s.points.length === 1) {
        ctx.lineTo(p0.x * contentW + 0.5, p0.y * contentH + 0.5);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Shapes
  for (const sh of shapes) {
    const cx = sh.x * contentW;
    const cy = sh.y * contentH;
    const w = sh.width * contentW;
    const h = sh.height * contentH;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((sh.rotation * Math.PI) / 180);
    ctx.globalAlpha = sh.opacity;
    ctx.fillStyle = sh.fillColor;
    ctx.strokeStyle = sh.strokeColor;
    ctx.lineWidth = Math.max(1.5, sh.strokeWidth * refUnit);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (sh.kind === 'rect') {
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
      if (sh.fill) ctx.fill();
      if (sh.stroke) ctx.stroke();
    } else if (sh.kind === 'rounded') {
      drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.22);
      if (sh.fill) ctx.fill();
      if (sh.stroke) ctx.stroke();
    } else if (sh.kind === 'circle') {
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      if (sh.fill) ctx.fill();
      if (sh.stroke) ctx.stroke();
    } else if (sh.kind === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();
      if (sh.fill) ctx.fill();
      if (sh.stroke) ctx.stroke();
    } else if (sh.kind === 'star') {
      const r = Math.min(w, h) / 2;
      drawStarPath(ctx, 0, 0, 5, r, r * 0.45);
      if (sh.fill) ctx.fill();
      if (sh.stroke) ctx.stroke();
    } else if (sh.kind === 'line') {
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.stroke();
    } else if (sh.kind === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.stroke();
      drawArrowHead(ctx, -w / 2, 0, w / 2, 0, Math.max(14 * refUnit, Math.min(w, h) * 0.35));
    }
    ctx.restore();

    boxes.push({
      target: { type: 'shape', id: sh.id },
      x: (padLeft + cx - w / 2) / totalW,
      y: (padTop + cy - h / 2) / totalH,
      w: Math.max(w, 24) / totalW,
      h: Math.max(h, 24) / totalH,
    });
  }

  // Text Layers
  for (const tl of texts) {
    const cx = tl.x * contentW;
    const cy = tl.y * contentH;
    const pxSize = Math.max(10, Math.round(tl.fontSize * refUnit));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((tl.rotation * Math.PI) / 180);
    ctx.globalAlpha = tl.opacity;
    ctx.font = `${tl.italic ? 'italic ' : ''}${tl.bold ? '700 ' : '500 '}${pxSize}px ${tl.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = (tl.text || 'Your Text').split('\n');
    const lineHeight = pxSize * 1.22;
    const maxLineW = Math.max(...lines.map((line) => ctx.measureText(line).width), pxSize * 1.4);
    const totalTextH = lines.length * lineHeight;

    if (tl.hasBg) {
      const padX = pxSize * 0.42;
      const padY = pxSize * 0.24;
      ctx.fillStyle = tl.bgColor;
      drawRoundedRectPath(
        ctx,
        -maxLineW / 2 - padX,
        -totalTextH / 2 - padY,
        maxLineW + padX * 2,
        totalTextH + padY * 2,
        pxSize * 0.25
      );
      ctx.fill();
    }

    if (tl.shadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
      ctx.shadowBlur = Math.max(4, pxSize * 0.2);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(2, pxSize * 0.08);
    }

    lines.forEach((line, idx) => {
      const ly = -totalTextH / 2 + lineHeight * (idx + 0.5);
      if (tl.stroke) {
        ctx.strokeStyle = tl.strokeColor;
        ctx.lineWidth = Math.max(2, pxSize * 0.11);
        ctx.lineJoin = 'round';
        ctx.strokeText(line, 0, ly);
      }
      ctx.fillStyle = tl.color;
      ctx.fillText(line, 0, ly);
    });
    ctx.restore();

    const boxPadX = pxSize * 0.45;
    const boxPadY = pxSize * 0.3;
    const bw = maxLineW + boxPadX * 2;
    const bh = totalTextH + boxPadY * 2;
    boxes.push({
      target: { type: 'text', id: tl.id },
      x: (padLeft + cx - bw / 2) / totalW,
      y: (padTop + cy - bh / 2) / totalH,
      w: bw / totalW,
      h: bh / totalH,
    });
  }

  // Stickers
  for (const st of stickers) {
    const cx = st.x * contentW;
    const cy = st.y * contentH;
    const pxSize = Math.max(18, Math.round(st.size * refUnit));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((st.rotation * Math.PI) / 180);
    ctx.globalAlpha = st.opacity;

    let bw = pxSize;
    let bh = pxSize;

    if (st.kind === 'emoji') {
      ctx.font = `${pxSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.content, 0, 0);
    } else {
      const fontPx = Math.round(pxSize * 0.42);
      ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      const textW = ctx.measureText(st.content).width;
      bw = textW + fontPx * 1.3;
      bh = fontPx * 1.85;
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 10 * refUnit;
      ctx.shadowOffsetY = 3 * refUnit;
      ctx.fillStyle = st.badgeColor || '#2563EB';
      drawRoundedRectPath(ctx, -bw / 2, -bh / 2, bw, bh, bh * 0.45);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1.5, 2 * refUnit);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.content, 0, 1);
    }
    ctx.restore();

    boxes.push({
      target: { type: 'sticker', id: st.id },
      x: (padLeft + cx - bw / 2) / totalW,
      y: (padTop + cy - bh / 2) / totalH,
      w: bw / totalW,
      h: bh / totalH,
    });
  }

  ctx.restore(); // end inner content clip

  if (frame.style === 'polaroid' && frame.caption.trim()) {
    ctx.save();
    const fontPx = Math.max(14, Math.round(padBottom * 0.34));
    ctx.font = `600 ${fontPx}px Georgia, serif`;
    ctx.fillStyle = frame.color.toLowerCase() === '#0f172a' ? '#F8FAFC' : '#334155';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(frame.caption.trim(), totalW / 2, padTop + contentH + padBottom * 0.52);
    ctx.restore();
  }

  return { contentX: padLeft, contentY: padTop, contentW, contentH, totalW, totalH, boxes };
}

/* ============================================================================
 * MAIN FULL-SCREEN SINGLE-PAGE IMAGE EDITOR STUDIO
 * ============================================================================ */

export function ImageEditorTool({ fullscreen = false }: { fullscreen?: boolean }) {
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const { goBack } = useRouter();
  const meta = TOOL_MAP['image-editor'];

  useSEO({
    title: meta.seoTitle,
    description: meta.seoDescription,
    path: meta.path,
  });

  // Base Image & File Metadata
  const [fileName, setFileName] = useState<string>('edited-image');
  const [fileSize, setFileSize] = useState<number>(0);
  const [baseDataUrl, setBaseDataUrl] = useState<string | null>(null);
  const [baseImg, setBaseImg] = useState<HTMLImageElement | null>(null);
  const [originalSnapshot, setOriginalSnapshot] = useState<EditorSnapshot | null>(null);

  // Merge second image
  const [mergeImg, setMergeImg] = useState<HTMLImageElement | null>(null);
  const [mergeFileName, setMergeFileName] = useState<string>('');
  const mergeFileInputRef = useRef<HTMLInputElement | null>(null);

  // Active Tool Tab
  const [activeTab, setActiveTab] = useState<EditorTab>('filter');

  // Editor State
  const [filters, setFilters] = useState<FilterSettings>(DEFAULT_FILTERS);
  const [transforms, setTransforms] = useState<TransformSettings>(DEFAULT_TRANSFORMS);
  const [strokes, setStrokes] = useState<StrokePath[]>([]);
  const [texts, setTexts] = useState<TextLayer[]>([]);
  const [shapes, setShapes] = useState<ShapeLayer[]>([]);
  const [stickers, setStickers] = useState<StickerLayer[]>([]);
  const [blurBoxes, setBlurBoxes] = useState<BlurBoxLayer[]>([]);
  const [frame, setFrame] = useState<FrameSettings>(DEFAULT_FRAME);
  const [corners, setCorners] = useState<CornerSettings>(DEFAULT_CORNERS);
  const [merge, setMerge] = useState<MergeSettings>(DEFAULT_MERGE);
  const [watermark, setWatermark] = useState<WatermarkSettings>(DEFAULT_WATERMARK);
  const [backdrop, setBackdrop] = useState<BackdropSettings>(DEFAULT_BACKDROP);

  // Built-in Remove BG state
  const [bgRunning, setBgRunning] = useState(false);
  const [bgProgress, setBgProgress] = useState(0);
  const [bgStatus, setBgStatus] = useState('');
  const [colorKeyTolerance, setColorKeyTolerance] = useState(28);

  // Undo / Redo History
  const [history, setHistory] = useState<EditorSnapshot[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // UI Helpers
  const [compareOriginal, setCompareOriginal] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(100);
  const [selectedItem, setSelectedItem] = useState<SelectedItem>(null);
  const [layerBoxes, setLayerBoxes] = useState<CanvasLayerBox[]>([]);
  const [canvasAspect, setCanvasAspect] = useState<number>(1.5);
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [exportQuality, setExportQuality] = useState<number>(92);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Resize inputs
  const [resizeW, setResizeW] = useState<number>(0);
  const [resizeH, setResizeH] = useState<number>(0);
  const [lockAspect, setLockAspect] = useState<boolean>(true);

  // Crop interactive rectangle
  const [cropRect, setCropRect] = useState<CropRect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [cropAspect, setCropAspect] = useState<number | null>(null);
  const cropDragRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se';
    startX: number;
    startY: number;
    orig: CropRect;
  } | null>(null);

  // Draw controls
  const [drawMode, setDrawMode] = useState<'pen' | 'highlighter' | 'line' | 'arrow'>('pen');
  const [drawColor, setDrawColor] = useState<string>('#EF4444');
  const [drawSize, setDrawSize] = useState<number>(10);
  const [drawOpacity, setDrawOpacity] = useState<number>(100);
  const [activeStroke, setActiveStroke] = useState<StrokePath | null>(null);

  // Sticker sub-category
  const [stickerGroup, setStickerGroup] = useState<'badges' | 'emoji'>('badges');

  // Canvas & Interactive Gizmo Drag/Resize Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [stageFitSize, setStageFitSize] = useState<{ w: number; h: number }>({ w: 720, h: 500 });
  const stageMetaRef = useRef<{
    contentX: number;
    contentY: number;
    contentW: number;
    contentH: number;
    totalW: number;
    totalH: number;
  }>({
    contentX: 0,
    contentY: 0,
    contentW: 1,
    contentH: 1,
    totalW: 1,
    totalH: 1,
  });

  const gizmoDragRef = useRef<{
    kind: 'move' | 'resize';
    target: NonNullable<SelectedItem>;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    startValA: number; // fontSize / width / sticker size / merge scale
    startValB: number; // height (for shape/blur)
    corner?: 'nw' | 'ne' | 'sw' | 'se';
  } | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  // Measure center stage container so canvas fits cleanly inside 1 single screen with zero clipping
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.max(240, el.clientWidth - 40);
      const h = Math.max(220, el.clientHeight - 40);
      setStageFitSize({ w, h });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [baseImg]);

  // Compute exact CSS pixel dimensions of canvas at current zoom (25%..250%)
  const canvasDisplaySize = useMemo(() => {
    let baseW = stageFitSize.w;
    let baseH = baseW / Math.max(0.1, canvasAspect);
    if (baseH > stageFitSize.h) {
      baseH = stageFitSize.h;
      baseW = baseH * canvasAspect;
    }
    const factor = zoom / 100;
    return {
      width: Math.max(120, Math.round(baseW * factor)),
      height: Math.max(100, Math.round(baseH * factor)),
    };
  }, [stageFitSize, canvasAspect, zoom]);

  // Sync Resize dimensions
  useEffect(() => {
    if (!baseImg) return;
    const size = computeContentSize(baseImg, mergeImg, transforms, merge);
    setResizeW(size.width);
    setResizeH(size.height);
  }, [baseImg, mergeImg, transforms, merge]);

  // Snapshot helpers
  const makeSnapshot = useCallback(
    (overrides?: Partial<EditorSnapshot>): EditorSnapshot | null => {
      if (!baseDataUrl || !baseImg) return null;
      return {
        baseDataUrl: overrides?.baseDataUrl ?? baseDataUrl,
        baseWidth: overrides?.baseWidth ?? baseImg.naturalWidth,
        baseHeight: overrides?.baseHeight ?? baseImg.naturalHeight,
        filters: overrides?.filters ?? { ...filters },
        transforms: overrides?.transforms ?? { ...transforms },
        strokes: overrides?.strokes ?? strokes.map((s) => ({ ...s, points: [...s.points] })),
        texts: overrides?.texts ?? texts.map((t) => ({ ...t })),
        shapes: overrides?.shapes ?? shapes.map((sh) => ({ ...sh })),
        stickers: overrides?.stickers ?? stickers.map((st) => ({ ...st })),
        blurBoxes: overrides?.blurBoxes ?? blurBoxes.map((b) => ({ ...b })),
        frame: overrides?.frame ?? { ...frame },
        corners: overrides?.corners ?? { ...corners },
        merge: overrides?.merge ?? { ...merge },
        watermark: overrides?.watermark ?? { ...watermark },
        backdrop: overrides?.backdrop ?? { ...backdrop },
      };
    },
    [
      baseDataUrl,
      baseImg,
      filters,
      transforms,
      strokes,
      texts,
      shapes,
      stickers,
      blurBoxes,
      frame,
      corners,
      merge,
      watermark,
      backdrop,
    ]
  );

  const pushHistory = useCallback(
    (overrides?: Partial<EditorSnapshot>) => {
      const snap = makeSnapshot(overrides);
      if (!snap) return;
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const next = [...sliced, snap].slice(-30);
        setHistoryIndex(next.length - 1);
        return next;
      });
    },
    [makeSnapshot, historyIndex]
  );

  const restoreSnapshot = useCallback(
    async (snap: EditorSnapshot) => {
      if (snap.baseDataUrl !== baseDataUrl) {
        const img = await loadImageFromUrl(snap.baseDataUrl);
        setBaseDataUrl(snap.baseDataUrl);
        setBaseImg(img);
      }
      setFilters({ ...snap.filters });
      setTransforms({ ...snap.transforms });
      setStrokes(snap.strokes.map((s) => ({ ...s, points: [...s.points] })));
      setTexts(snap.texts.map((t) => ({ ...t })));
      setShapes(snap.shapes.map((sh) => ({ ...sh })));
      setStickers(snap.stickers.map((st) => ({ ...st })));
      setBlurBoxes(snap.blurBoxes.map((b) => ({ ...b })));
      setFrame({ ...snap.frame });
      setCorners({ ...snap.corners });
      setMerge({ ...snap.merge });
      setWatermark({ ...snap.watermark });
      setBackdrop({ ...snap.backdrop });
    },
    [baseDataUrl]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    void restoreSnapshot(history[nextIdx]);
  }, [history, historyIndex, restoreSnapshot]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    void restoreSnapshot(history[nextIdx]);
  }, [history, historyIndex, restoreSnapshot]);

  // Delete currently selected item (used by BOTH Delete/Backspace key AND on-canvas × button!)
  const deleteSelectedItem = useCallback(() => {
    if (!selectedItem) return;
    if (selectedItem.type === 'text') {
      const next = texts.filter((t) => t.id !== selectedItem.id);
      setTexts(next);
      setSelectedItem(null);
      pushHistory({ texts: next });
      showToast('Text deleted (Ctrl+Z to undo)', 'info');
    } else if (selectedItem.type === 'shape') {
      const next = shapes.filter((s) => s.id !== selectedItem.id);
      setShapes(next);
      setSelectedItem(null);
      pushHistory({ shapes: next });
      showToast('Shape deleted (Ctrl+Z to undo)', 'info');
    } else if (selectedItem.type === 'sticker') {
      const next = stickers.filter((s) => s.id !== selectedItem.id);
      setStickers(next);
      setSelectedItem(null);
      pushHistory({ stickers: next });
      showToast('Sticker deleted (Ctrl+Z to undo)', 'info');
    } else if (selectedItem.type === 'blur') {
      const next = blurBoxes.filter((b) => b.id !== selectedItem.id);
      setBlurBoxes(next);
      setSelectedItem(null);
      pushHistory({ blurBoxes: next });
      showToast('Blur box deleted (Ctrl+Z to undo)', 'info');
    } else if (selectedItem.type === 'merge') {
      setMergeImg(null);
      setMergeFileName('');
      const next = { ...DEFAULT_MERGE };
      setMerge(next);
      setSelectedItem(null);
      pushHistory({ merge: next });
      showToast('Merged image removed', 'info');
    }
  }, [selectedItem, texts, shapes, stickers, blurBoxes, pushHistory, showToast]);

  // Global keyboard shortcuts: Delete/Backspace deletes selected item, Ctrl+Z Undo, Ctrl+Y Redo, Escape deselects
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && !isEditingInput) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
          return;
        }
        if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
          e.preventDefault();
          handleRedo();
          return;
        }
      }

      if (isEditingInput) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedItem) {
        e.preventDefault();
        deleteSelectedItem();
      } else if (e.key === 'Escape' && selectedItem) {
        setSelectedItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, deleteSelectedItem, handleUndo, handleRedo]);

  // Load main image file
  const handleFileSelect = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      showToast('Unsupported format. Please select a JPG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showToast('Image exceeds the 25 MB limit.', 'error');
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read image file.'));
        reader.readAsDataURL(file);
      });
      const img = await loadImageFromUrl(dataUrl);
      setFileName(sanitizeBaseName(file.name));
      setFileSize(file.size);
      setBaseDataUrl(dataUrl);
      setBaseImg(img);
      setFilters(DEFAULT_FILTERS);
      setTransforms(DEFAULT_TRANSFORMS);
      setStrokes([]);
      setTexts([]);
      setShapes([]);
      setStickers([]);
      setBlurBoxes([]);
      setFrame(DEFAULT_FRAME);
      setCorners(DEFAULT_CORNERS);
      setMerge(DEFAULT_MERGE);
      setWatermark(DEFAULT_WATERMARK);
      setBackdrop(DEFAULT_BACKDROP);
      setMergeImg(null);
      setMergeFileName('');
      setSelectedItem(null);
      setZoom(100);
      setCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
      setCropAspect(null);

      const initialSnap: EditorSnapshot = {
        baseDataUrl: dataUrl,
        baseWidth: img.naturalWidth,
        baseHeight: img.naturalHeight,
        filters: { ...DEFAULT_FILTERS },
        transforms: { ...DEFAULT_TRANSFORMS },
        strokes: [],
        texts: [],
        shapes: [],
        stickers: [],
        blurBoxes: [],
        frame: { ...DEFAULT_FRAME },
        corners: { ...DEFAULT_CORNERS },
        merge: { ...DEFAULT_MERGE },
        watermark: { ...DEFAULT_WATERMARK },
        backdrop: { ...DEFAULT_BACKDROP },
      };
      setOriginalSnapshot(initialSnap);
      setHistory([initialSnap]);
      setHistoryIndex(0);
      showToast('Photo ready in Image Editor', 'success');
    } catch {
      showToast('Failed to load image file. Please try JPG, PNG, or WebP.', 'error');
    }
  };

  // Load second image for Merge tool
  const handleMergeFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });
      const img = await loadImageFromUrl(dataUrl);
      setMergeImg(img);
      setMergeFileName(file.name);
      const nextMerge: MergeSettings = { ...merge, active: true };
      setMerge(nextMerge);
      if (nextMerge.mode === 'overlay') {
        setSelectedItem({ type: 'merge' });
      }
      pushHistory({ merge: nextMerge });
      showToast('Second image added for merging', 'success');
    } catch {
      showToast('Could not load second image.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Live Canvas Re-render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImg) return;
    const metaOut = renderComposition(canvas, {
      baseImg,
      mergeImg,
      filters,
      transforms,
      strokes,
      activeStroke,
      texts,
      shapes,
      stickers,
      blurBoxes,
      frame,
      corners,
      merge,
      watermark,
      backdrop,
      compareOriginal,
      maxDimension: 1400,
    });
    stageMetaRef.current = {
      contentX: metaOut.contentX,
      contentY: metaOut.contentY,
      contentW: metaOut.contentW,
      contentH: metaOut.contentH,
      totalW: metaOut.totalW,
      totalH: metaOut.totalH,
    };
    setCanvasAspect(metaOut.totalW / Math.max(1, metaOut.totalH));
    setLayerBoxes(metaOut.boxes);
  }, [
    baseImg,
    mergeImg,
    filters,
    transforms,
    strokes,
    activeStroke,
    texts,
    shapes,
    stickers,
    blurBoxes,
    frame,
    corners,
    merge,
    watermark,
    backdrop,
    compareOriginal,
  ]);

  const getNormalizedContentPt = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    const { contentX, contentY, contentW, contentH } = stageMetaRef.current;
    return {
      x: clamp((px - contentX) / Math.max(1, contentW), 0, 1),
      y: clamp((py - contentY) / Math.max(1, contentH), 0, 1),
    };
  };

  const getNormalizedCanvasPt = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
      y: clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!baseImg || compareOriginal || activeTab === 'crop') return;

    if (activeTab === 'draw') {
      const pt = getNormalizedContentPt(e);
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      setActiveStroke({
        id: uid(),
        mode: drawMode,
        color: drawColor,
        size: drawSize,
        opacity: drawOpacity / 100,
        points: [pt],
      });
      return;
    }

    // Hit-test topmost rendered layer box
    const cpt = getNormalizedCanvasPt(e);
    let found: SelectedItem = null;
    for (let i = layerBoxes.length - 1; i >= 0; i--) {
      const b = layerBoxes[i];
      if (cpt.x >= b.x && cpt.x <= b.x + b.w && cpt.y >= b.y && cpt.y <= b.y + b.h) {
        found = b.target;
        break;
      }
    }
    setSelectedItem(found);
    if (found) {
      if (found.type === 'text') setActiveTab('text');
      else if (found.type === 'shape') setActiveTab('shapes');
      else if (found.type === 'sticker') setActiveTab('stickers');
      else if (found.type === 'blur') setActiveTab('blur');
      else if (found.type === 'merge') setActiveTab('merge');
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStroke) return;
    const pt = getNormalizedContentPt(e);
    setActiveStroke((prev) => {
      if (!prev) return null;
      if (prev.mode === 'line' || prev.mode === 'arrow') {
        return { ...prev, points: [prev.points[0], pt] };
      }
      return { ...prev, points: [...prev.points, pt] };
    });
  };

  const handleCanvasPointerUp = () => {
    if (isDrawingRef.current && activeStroke) {
      isDrawingRef.current = false;
      const nextStrokes = [...strokes, activeStroke];
      setStrokes(nextStrokes);
      setActiveStroke(null);
      pushHistory({ strokes: nextStrokes });
    }
  };

  // Interactive Selection Gizmo Move + Corner Resize handlers (Text bada/chota, Shapes, Stickers, Blur, Merge)
  const startGizmoDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    kind: 'move' | 'resize',
    target: NonNullable<SelectedItem>,
    corner?: 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    let startX = 0.5;
    let startY = 0.5;
    let startValA = 56;
    let startValB = 0.2;

    if (target.type === 'text') {
      const t = texts.find((x) => x.id === target.id);
      if (!t) return;
      startX = t.x;
      startY = t.y;
      startValA = t.fontSize;
    } else if (target.type === 'shape') {
      const s = shapes.find((x) => x.id === target.id);
      if (!s) return;
      startX = s.x;
      startY = s.y;
      startValA = s.width;
      startValB = s.height;
    } else if (target.type === 'sticker') {
      const st = stickers.find((x) => x.id === target.id);
      if (!st) return;
      startX = st.x;
      startY = st.y;
      startValA = st.size;
    } else if (target.type === 'blur') {
      const b = blurBoxes.find((x) => x.id === target.id);
      if (!b) return;
      startX = b.x;
      startY = b.y;
      startValA = b.width;
      startValB = b.height;
    } else if (target.type === 'merge') {
      startX = merge.x;
      startY = merge.y;
      startValA = merge.scale;
    }

    gizmoDragRef.current = {
      kind,
      target,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX,
      startY,
      startValA,
      startValB,
      corner,
    };
  };

  const handleGizmoMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = gizmoDragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dxNorm = (e.clientX - drag.startClientX) / Math.max(1, rect.width);
    const dyNorm = (e.clientY - drag.startClientY) / Math.max(1, rect.height);

    if (drag.kind === 'move') {
      const nx = clamp(drag.startX + dxNorm, 0.02, 0.98);
      const ny = clamp(drag.startY + dyNorm, 0.02, 0.98);
      if (drag.target.type === 'text') {
        const id = drag.target.id;
        setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, x: nx, y: ny } : t)));
      } else if (drag.target.type === 'shape') {
        const id = drag.target.id;
        setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, x: nx, y: ny } : s)));
      } else if (drag.target.type === 'sticker') {
        const id = drag.target.id;
        setStickers((prev) => prev.map((st) => (st.id === id ? { ...st, x: nx, y: ny } : st)));
      } else if (drag.target.type === 'blur') {
        const id = drag.target.id;
        setBlurBoxes((prev) => prev.map((b) => (b.id === id ? { ...b, x: nx, y: ny } : b)));
      } else if (drag.target.type === 'merge') {
        setMerge((prev) => ({ ...prev, x: nx, y: ny }));
      }
      return;
    }

    // Corner resize math: outward pull enlarges, inward push shrinks
    const signX = drag.corner === 'ne' || drag.corner === 'se' ? 1 : -1;
    const signY = drag.corner === 'sw' || drag.corner === 'se' ? 1 : -1;
    const deltaUniform = (dxNorm * signX + dyNorm * signY) * 0.85;

    if (drag.target.type === 'text') {
      const id = drag.target.id;
      const nextFont = Math.round(clamp(drag.startValA * (1 + deltaUniform * 2.2), 10, 320));
      setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, fontSize: nextFont } : t)));
    } else if (drag.target.type === 'sticker') {
      const id = drag.target.id;
      const nextSize = Math.round(clamp(drag.startValA * (1 + deltaUniform * 2.2), 24, 340));
      setStickers((prev) => prev.map((st) => (st.id === id ? { ...st, size: nextSize } : st)));
    } else if (drag.target.type === 'shape') {
      const id = drag.target.id;
      const nw = clamp(drag.startValA + dxNorm * signX * 2, 0.04, 0.95);
      const nh = clamp(drag.startValB + dyNorm * signY * 2, 0.04, 0.95);
      setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, width: nw, height: nh } : s)));
    } else if (drag.target.type === 'blur') {
      const id = drag.target.id;
      const nw = clamp(drag.startValA + dxNorm * signX * 2, 0.04, 0.95);
      const nh = clamp(drag.startValB + dyNorm * signY * 2, 0.04, 0.95);
      setBlurBoxes((prev) => prev.map((b) => (b.id === id ? { ...b, width: nw, height: nh } : b)));
    } else if (drag.target.type === 'merge') {
      const nextScale = clamp(drag.startValA + deltaUniform * 1.4, 0.08, 0.95);
      setMerge((prev) => ({ ...prev, scale: nextScale }));
    }
  };

  const handleGizmoUp = () => {
    if (gizmoDragRef.current) {
      gizmoDragRef.current = null;
      pushHistory();
    }
  };

  const activeBox = useMemo(() => {
    if (!selectedItem || compareOriginal || activeTab === 'crop' || activeTab === 'draw') return null;
    return (
      layerBoxes.find((b) => {
        if (b.target.type !== selectedItem.type) return false;
        if (b.target.type === 'merge' && selectedItem.type === 'merge') return true;
        if ('id' in b.target && 'id' in selectedItem) return b.target.id === selectedItem.id;
        return false;
      }) ?? null
    );
  }, [selectedItem, layerBoxes, compareOriginal, activeTab]);

  /* -------------------- TOOL ACTIONS -------------------- */

  const applyFilterPreset = (presetId: string) => {
    const found = FILTER_PRESETS.find((p) => p.id === presetId);
    const next: FilterSettings = { ...DEFAULT_FILTERS, ...(found?.values ?? {}), preset: presetId };
    setFilters(next);
    pushHistory({ filters: next });
  };

  // Built-in AI Studio Background Remover
  const handleRunAiBgRemove = async () => {
    if (!baseImg || !baseDataUrl || bgRunning) return;
    setBgRunning(true);
    setBgProgress(10);
    setBgStatus('Loading local studio cutout engine...');
    try {
      const res = await fetch(baseDataUrl);
      const blob = await res.blob();
      const { removeBackground } = await import('@imgly/background-removal');
      const resultBlob = await removeBackground(blob, {
        model: 'isnet_quint8',
        output: { format: 'image/png', quality: 1 },
        progress: (_key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.min(96, Math.max(12, Math.round((current / total) * 100)));
            setBgProgress(pct);
            setBgStatus(pct < 65 ? 'Downloading local cutout model (cached once)...' : 'Refining subject edges...');
          }
        },
      });
      const newUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Read failed'));
        reader.readAsDataURL(resultBlob);
      });
      const newImg = await loadImageFromUrl(newUrl);
      setBaseDataUrl(newUrl);
      setBaseImg(newImg);
      setExportFormat('image/png');
      pushHistory({ baseDataUrl: newUrl, baseWidth: newImg.naturalWidth, baseHeight: newImg.naturalHeight });
      showToast('Background removed! Pick any backdrop or keep transparent PNG.', 'success');
    } catch {
      showToast('Studio model unavailable right now — try Fast Color/Logo Cutout below.', 'error');
    } finally {
      setBgRunning(false);
      setBgProgress(0);
      setBgStatus('');
    }
  };

  const handleRunFastColorBgRemove = async () => {
    if (!baseImg) return;
    const newUrl = runFastColorKeyCutout(baseImg, colorKeyTolerance);
    const newImg = await loadImageFromUrl(newUrl);
    setBaseDataUrl(newUrl);
    setBaseImg(newImg);
    setExportFormat('image/png');
    pushHistory({ baseDataUrl: newUrl, baseWidth: newImg.naturalWidth, baseHeight: newImg.naturalHeight });
    showToast('Background removed using Fast Color Cutout', 'success');
  };

  const applyResize = async () => {
    if (!baseImg) return;
    const targetW = clamp(Math.round(resizeW), 16, 6000);
    const targetH = clamp(Math.round(resizeH), 16, 6000);
    const off = document.createElement('canvas');
    off.width = targetW;
    off.height = targetH;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(baseImg, 0, 0, targetW, targetH);
    const newUrl = off.toDataURL('image/png');
    const newImg = await loadImageFromUrl(newUrl);
    setBaseDataUrl(newUrl);
    setBaseImg(newImg);
    pushHistory({ baseDataUrl: newUrl, baseWidth: targetW, baseHeight: targetH });
    showToast(`Resized to ${targetW} × ${targetH} px`, 'success');
  };

  const applyCropAspectPreset = (ratio: number | null) => {
    setCropAspect(ratio);
    if (!ratio || !baseImg) {
      setCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
      return;
    }
    const content = computeContentSize(baseImg, mergeImg, transforms, merge);
    const imgRatio = content.width / Math.max(1, content.height);
    let w = 0.82;
    let h = (w * imgRatio) / ratio;
    if (h > 0.86) {
      h = 0.86;
      w = (h * ratio) / imgRatio;
    }
    setCropRect({ x: (1 - w) / 2, y: (1 - h) / 2, w: clamp(w, 0.1, 1), h: clamp(h, 0.1, 1) });
  };

  const handleCropPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    cropDragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...cropRect },
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = cropDragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - drag.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - drag.startY) / Math.max(1, rect.height);
    const o = drag.orig;

    if (drag.mode === 'move') {
      setCropRect({
        x: clamp(o.x + dx, 0, 1 - o.w),
        y: clamp(o.y + dy, 0, 1 - o.h),
        w: o.w,
        h: o.h,
      });
      return;
    }

    let nx = o.x;
    let ny = o.y;
    let nw = o.w;
    let nh = o.h;

    if (drag.mode === 'se') {
      nw = clamp(o.w + dx, 0.08, 1 - o.x);
      nh = clamp(o.h + dy, 0.08, 1 - o.y);
    } else if (drag.mode === 'sw') {
      const right = o.x + o.w;
      nx = clamp(o.x + dx, 0, right - 0.08);
      nw = right - nx;
      nh = clamp(o.h + dy, 0.08, 1 - o.y);
    } else if (drag.mode === 'ne') {
      const bottom = o.y + o.h;
      nw = clamp(o.w + dx, 0.08, 1 - o.x);
      ny = clamp(o.y + dy, 0, bottom - 0.08);
      nh = bottom - ny;
    } else if (drag.mode === 'nw') {
      const right = o.x + o.w;
      const bottom = o.y + o.h;
      nx = clamp(o.x + dx, 0, right - 0.08);
      ny = clamp(o.y + dy, 0, bottom - 0.08);
      nw = right - nx;
      nh = bottom - ny;
    }

    if (cropAspect && baseImg) {
      const content = computeContentSize(baseImg, mergeImg, transforms, merge);
      const imgRatio = content.width / Math.max(1, content.height);
      const targetH = clamp((nw * imgRatio) / cropAspect, 0.08, 1 - ny);
      nh = targetH;
      nw = clamp((nh * cropAspect) / imgRatio, 0.08, 1 - nx);
    }

    setCropRect({ x: nx, y: ny, w: nw, h: nh });
  };

  const applyCrop = async () => {
    if (!baseImg) return;
    const tempCanvas = document.createElement('canvas');
    renderComposition(tempCanvas, {
      baseImg,
      mergeImg: null,
      filters: DEFAULT_FILTERS,
      transforms,
      strokes: [],
      texts: [],
      shapes: [],
      stickers: [],
      blurBoxes: [],
      frame: DEFAULT_FRAME,
      corners: DEFAULT_CORNERS,
      merge: DEFAULT_MERGE,
      watermark: DEFAULT_WATERMARK,
      backdrop: DEFAULT_BACKDROP,
    });

    const sx = Math.round(cropRect.x * tempCanvas.width);
    const sy = Math.round(cropRect.y * tempCanvas.height);
    const sw = Math.max(16, Math.round(cropRect.w * tempCanvas.width));
    const sh = Math.max(16, Math.round(cropRect.h * tempCanvas.height));

    const cropped = document.createElement('canvas');
    cropped.width = sw;
    cropped.height = sh;
    const ctx = cropped.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(tempCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    const newUrl = cropped.toDataURL('image/png');
    const newImg = await loadImageFromUrl(newUrl);
    setBaseDataUrl(newUrl);
    setBaseImg(newImg);
    setTransforms(DEFAULT_TRANSFORMS);
    setCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    pushHistory({
      baseDataUrl: newUrl,
      baseWidth: sw,
      baseHeight: sh,
      transforms: { ...DEFAULT_TRANSFORMS },
    });
    showToast(`Cropped to ${sw} × ${sh} px`, 'success');
  };

  const addTextLayer = () => {
    const layer: TextLayer = {
      id: uid(),
      text: 'Edit Text',
      x: 0.5,
      y: 0.5,
      fontSize: 64,
      fontFamily: FONT_OPTIONS[0].value,
      color: '#FFFFFF',
      bgColor: '#0F172A',
      hasBg: false,
      bold: true,
      italic: false,
      stroke: true,
      strokeColor: '#0F172A',
      shadow: true,
      rotation: 0,
      opacity: 1,
    };
    const next = [...texts, layer];
    setTexts(next);
    setSelectedItem({ type: 'text', id: layer.id });
    pushHistory({ texts: next });
  };

  const selectedText = useMemo(
    () =>
      selectedItem?.type === 'text'
        ? texts.find((t) => t.id === selectedItem.id) ?? null
        : texts[texts.length - 1] ?? null,
    [selectedItem, texts]
  );

  const updateSelectedText = (patch: Partial<TextLayer>, recordHistory = false) => {
    if (!selectedText) return;
    const next = texts.map((t) => (t.id === selectedText.id ? { ...t, ...patch } : t));
    setTexts(next);
    if (recordHistory) pushHistory({ texts: next });
  };

  const addShapeLayer = (kind: ShapeKind) => {
    const layer: ShapeLayer = {
      id: uid(),
      kind,
      x: 0.5,
      y: 0.5,
      width: kind === 'line' || kind === 'arrow' ? 0.36 : 0.24,
      height: kind === 'line' || kind === 'arrow' ? 0.1 : 0.24,
      fill: kind !== 'line' && kind !== 'arrow',
      fillColor: '#2563EB',
      stroke: true,
      strokeColor: '#FFFFFF',
      strokeWidth: kind === 'line' || kind === 'arrow' ? 8 : 4,
      rotation: 0,
      opacity: 0.9,
    };
    const next = [...shapes, layer];
    setShapes(next);
    setSelectedItem({ type: 'shape', id: layer.id });
    pushHistory({ shapes: next });
  };

  const selectedShape = useMemo(
    () =>
      selectedItem?.type === 'shape'
        ? shapes.find((s) => s.id === selectedItem.id) ?? null
        : shapes[shapes.length - 1] ?? null,
    [selectedItem, shapes]
  );

  const updateSelectedShape = (patch: Partial<ShapeLayer>, recordHistory = false) => {
    if (!selectedShape) return;
    const next = shapes.map((s) => (s.id === selectedShape.id ? { ...s, ...patch } : s));
    setShapes(next);
    if (recordHistory) pushHistory({ shapes: next });
  };

  const addStickerLayer = (kind: 'emoji' | 'badge', content: string, badgeColor?: string) => {
    const layer: StickerLayer = {
      id: uid(),
      kind,
      content,
      badgeColor,
      x: 0.5,
      y: 0.5,
      size: 100,
      rotation: 0,
      opacity: 1,
    };
    const next = [...stickers, layer];
    setStickers(next);
    setSelectedItem({ type: 'sticker', id: layer.id });
    pushHistory({ stickers: next });
  };

  const selectedSticker = useMemo(
    () =>
      selectedItem?.type === 'sticker'
        ? stickers.find((s) => s.id === selectedItem.id) ?? null
        : stickers[stickers.length - 1] ?? null,
    [selectedItem, stickers]
  );

  const updateSelectedSticker = (patch: Partial<StickerLayer>, recordHistory = false) => {
    if (!selectedSticker) return;
    const next = stickers.map((s) => (s.id === selectedSticker.id ? { ...s, ...patch } : s));
    setStickers(next);
    if (recordHistory) pushHistory({ stickers: next });
  };

  const addBlurBox = (mode: 'pixelate' | 'blur' | 'solid') => {
    const box: BlurBoxLayer = {
      id: uid(),
      mode,
      x: 0.5,
      y: 0.5,
      width: 0.28,
      height: 0.14,
      strength: 12,
      color: '#0F172A',
    };
    const next = [...blurBoxes, box];
    setBlurBoxes(next);
    setSelectedItem({ type: 'blur', id: box.id });
    pushHistory({ blurBoxes: next });
  };

  const selectedBlur = useMemo(
    () =>
      selectedItem?.type === 'blur'
        ? blurBoxes.find((b) => b.id === selectedItem.id) ?? null
        : blurBoxes[blurBoxes.length - 1] ?? null,
    [selectedItem, blurBoxes]
  );

  const updateSelectedBlur = (patch: Partial<BlurBoxLayer>, recordHistory = false) => {
    if (!selectedBlur) return;
    const next = blurBoxes.map((b) => (b.id === selectedBlur.id ? { ...b, ...patch } : b));
    setBlurBoxes(next);
    if (recordHistory) pushHistory({ blurBoxes: next });
  };

  const handleResetAll = () => {
    if (!originalSnapshot) return;
    void restoreSnapshot(originalSnapshot);
    setMergeImg(null);
    setMergeFileName('');
    setSelectedItem(null);
    setHistory([originalSnapshot]);
    setHistoryIndex(0);
    showToast('Reset to original image', 'info');
  };

  const handleDownload = async () => {
    if (!baseImg) return;
    setIsExporting(true);
    try {
      const exportCanvas = document.createElement('canvas');
      renderComposition(exportCanvas, {
        baseImg,
        mergeImg,
        filters,
        transforms,
        strokes,
        texts,
        shapes,
        stickers,
        blurBoxes,
        frame,
        corners:
          exportFormat === 'image/jpeg' && corners.bgFill === 'transparent' && corners.radiusPct > 0
            ? { ...corners, bgFill: '#FFFFFF' }
            : corners,
        merge,
        watermark,
        backdrop:
          exportFormat === 'image/jpeg' && backdrop.mode === 'transparent'
            ? { mode: 'white', customColor: '#FFFFFF' }
            : backdrop,
        compareOriginal: false,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        exportCanvas.toBlob(resolve, exportFormat, exportFormat === 'image/png' ? undefined : exportQuality / 100)
      );
      if (!blob) throw new Error('Export failed');
      const ext = exportFormat === 'image/png' ? 'png' : exportFormat === 'image/webp' ? 'webp' : 'jpg';
      downloadBlob(blob, `${fileName}-edited.${ext}`);
      showToast(`Downloaded ${ext.toUpperCase()} (${exportCanvas.width}×${exportCanvas.height}px)`, 'success');
    } catch {
      showToast('Failed to export image. Try PNG or JPG.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const liveDimensions = useMemo(() => {
    if (!baseImg) return { width: 0, height: 0 };
    return computeContentSize(baseImg, mergeImg, transforms, merge);
  }, [baseImg, mergeImg, transforms, merge]);

  /* ============================================================================
   * SINGLE-SCREEN FULL-VIEWPORT STUDIO SHELL
   * ============================================================================ */

  const wrapperClass = fullscreen
    ? 'flex h-dvh w-full flex-col overflow-hidden bg-[#F8FAFC]'
    : 'flex min-h-[680px] w-full flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]';

  return (
    <div className={wrapperClass}>
      <input
        ref={mergeFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleMergeFileChange}
      />

      {/* COMPACT TOP STUDIO HEADER BAR */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-3 py-2 sm:px-4">
        {/* Left: Brand & Dimensions */}
        <div className="flex min-w-0 items-center gap-2.5">
          {fullscreen && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => goBack('/')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
                title="Go back"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
              <Link
                to="/"
                className="hidden sm:inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB] whitespace-nowrap shrink-0"
                title="Toolixoo Home"
              >
                Home
              </Link>
            </div>
          )}
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-sm font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
              Image Editor
            </h1>
            {baseImg && (
              <span className="hidden font-mono text-xs text-[#64748B] tabular-nums md:inline whitespace-nowrap">
                · {liveDimensions.width} × {liveDimensions.height} px
                {fileSize > 0 ? ` · ${formatBytes(fileSize)}` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Center: Undo / Redo / Compare / Zoom / Delete */}
        {baseImg && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              title="Undo (Ctrl+Z)"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 shrink-0"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              title="Redo (Ctrl+Y)"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 shrink-0"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Redo</span>
            </button>

            <button
              type="button"
              onPointerDown={() => setCompareOriginal(true)}
              onPointerUp={() => setCompareOriginal(false)}
              onPointerLeave={() => setCompareOriginal(false)}
              title="Hold to compare original photo"
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium shrink-0 ${
                compareOriginal
                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Compare</span>
            </button>

            {/* Zoom 25% to 250% */}
            <div className="hidden items-center gap-0.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-1 py-0.5 sm:flex shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => clamp(z - 25, 25, 250))}
                className="rounded p-1 text-[#475569] hover:bg-white"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                title="Reset zoom to 100%"
                className="min-w-[42px] text-center font-mono text-[11px] font-semibold tabular-nums text-[#0F172A]"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => clamp(z + 25, 25, 250))}
                className="rounded p-1 text-[#475569] hover:bg-white"
                title="Zoom in (up to 250%)"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            {selectedItem && (
              <button
                type="button"
                onClick={deleteSelectedItem}
                title="Delete selected item (Del key)"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Delete</span>
              </button>
            )}
          </div>
        )}

        {/* Right: Reset, Upload, Theme, Format & Download */}
        <div className="flex items-center gap-1.5 shrink-0">
          {baseImg && (
            <>
              <button
                type="button"
                onClick={handleResetAll}
                title="Reset all edits"
                className="hidden h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#475569] hover:bg-slate-50 md:inline-flex"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>

              <label
                title="Open another photo"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">New</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFileSelect([f]);
                    e.target.value = '';
                  }}
                />
              </label>

              <select
                aria-label="Export format"
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                className="h-8 rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs font-semibold text-[#0F172A]"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>

              <button
                type="button"
                onClick={handleDownload}
                disabled={isExporting}
                className="btn-primary !min-h-8 !px-3.5 !py-1 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isExporting ? 'Saving...' : 'Download'}</span>
              </button>
            </>
          )}

          {fullscreen && (
            <button
              type="button"
              onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#2563EB]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          )}
        </div>
      </header>

      {/* BODY: EMPTY STATE OR 3-PANE SINGLE-SCREEN WORKSPACE */}
      {!baseImg ? (
        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6">
          <div className="w-full max-w-3xl space-y-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">
                Full-Screen Online Image Editor
              </h2>
              <p className="text-sm text-[#64748B]">
                13 studio tools in one workspace · Resize text on canvas · Press Delete key to remove any item · 100% browser-local
              </p>
            </div>

            <FileDropzone
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              label="Drop a photo here or click to open in the Image Editor"
              hint="JPG, PNG, or WebP up to 25 MB · Zero uploads · Zero watermarks"
              onFiles={handleFileSelect}
            />

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7 lg:grid-cols-13">
              {STUDIO_TOOLS.map(({ id, label, icon: Icon }) => (
                <div
                  key={id}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-1.5 py-2.5 text-center"
                >
                  <Icon className="h-4 w-4 text-[#2563EB]" />
                  <span className="text-[10px] font-semibold text-[#334155] leading-tight">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
          {/* PANE 1: LEFT TOOL RAIL (ALL 13 TOOLS VISIBLE WITH ZERO CLIPPING) */}
          <aside className="shrink-0 border-b border-[#E2E8F0] bg-white lg:w-[152px] lg:border-r lg:border-b-0 lg:overflow-y-auto">
            <div className="flex gap-1.5 overflow-x-auto p-2 lg:grid lg:grid-cols-2 lg:gap-1.5 lg:overflow-visible">
              {STUDIO_TOOLS.map(({ id, label, icon: Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`flex h-[58px] min-w-[64px] flex-col items-center justify-center gap-1 rounded-xl border px-1 text-center transition-all shrink-0 lg:min-w-0 ${
                      isActive
                        ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#93C5FD] hover:text-[#2563EB]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-white' : ''}`} />
                    <span className={`text-[10px] font-semibold leading-none ${isActive ? 'text-white' : ''}`}>
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* PANE 2: CENTER CANVAS STAGE (NEVER CUTS OFF, SUPPORTS ZOOM 25%–250% & ON-CANVAS RESIZE) */}
          <div
            ref={stageContainerRef}
            className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-auto bg-slate-200/70 p-4"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) setSelectedItem(null);
            }}
          >
            {compareOriginal && (
              <div className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2 rounded-md bg-[#2563EB] px-3 py-1 text-xs font-semibold text-white shadow">
                Original Photo
              </div>
            )}

            {/* Subtle contextual helper text */}
            <div className="pointer-events-none absolute bottom-2.5 left-3 z-20 hidden rounded-md border border-[#E2E8F0] bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#475569] shadow-2xs sm:block">
              {activeTab === 'draw'
                ? 'Draw directly on the photo'
                : activeTab === 'crop'
                ? 'Drag crop corners or box, then click Apply Crop'
                : selectedItem
                ? 'Drag to move · Drag blue corners to resize · Press Del key to delete'
                : 'Click any Text, Shape, Sticker, Blur Box or Overlay on canvas to move, resize, or delete'}
            </div>

            <div
              className="relative shrink-0 shadow-xl"
              style={{
                width: `${canvasDisplaySize.width}px`,
                height: `${canvasDisplaySize.height}px`,
              }}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                style={{
                  width: `${canvasDisplaySize.width}px`,
                  height: `${canvasDisplaySize.height}px`,
                }}
                className={`block rounded-xs touch-none checkerboard-bg ${
                  activeTab === 'draw'
                    ? 'cursor-crosshair'
                    : activeTab === 'crop'
                    ? 'cursor-default'
                    : 'cursor-pointer'
                }`}
              />

              {/* INTERACTIVE SELECTION GIZMO BOX (DRAG TO MOVE + DRAG CORNERS TO RESIZE + QUICK DELETE) */}
              {activeBox && (
                <div
                  onPointerDown={(e) => startGizmoDrag(e, 'move', activeBox.target)}
                  onPointerMove={handleGizmoMove}
                  onPointerUp={handleGizmoUp}
                  onPointerCancel={handleGizmoUp}
                  className="absolute cursor-move border-2 border-[#2563EB] bg-[#2563EB]/5 touch-none"
                  style={{
                    left: `${activeBox.x * 100}%`,
                    top: `${activeBox.y * 100}%`,
                    width: `${activeBox.w * 100}%`,
                    height: `${activeBox.h * 100}%`,
                  }}
                >
                  {/* 4 Corner Resize Handles (Text bada/chota, Shapes, Stickers, Blur, Merge) */}
                  {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                    <div
                      key={corner}
                      title="Drag corner to resize"
                      onPointerDown={(e) => startGizmoDrag(e, 'resize', activeBox.target, corner)}
                      onPointerMove={handleGizmoMove}
                      onPointerUp={handleGizmoUp}
                      onPointerCancel={handleGizmoUp}
                      className={`absolute h-3.5 w-3.5 rounded-full border-2 border-[#2563EB] bg-white shadow touch-none ${
                        corner === 'nw'
                          ? '-top-2 -left-2 cursor-nwse-resize'
                          : corner === 'ne'
                          ? '-top-2 -right-2 cursor-nesw-resize'
                          : corner === 'sw'
                          ? '-bottom-2 -left-2 cursor-nesw-resize'
                          : '-bottom-2 -right-2 cursor-nwse-resize'
                      }`}
                    />
                  ))}

                  {/* Floating Quick Delete Button on Selection Box */}
                  <button
                    type="button"
                    title="Delete item (Del)"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSelectedItem();
                    }}
                    className="absolute -top-7 right-0 inline-flex h-5 items-center gap-0.5 rounded bg-[#DC2626] px-1.5 text-[10px] font-bold text-white shadow hover:bg-red-700"
                  >
                    <X className="h-3 w-3" />
                    Del
                  </button>
                </div>
              )}

              {/* INTERACTIVE CROP BOX OVERLAY */}
              {activeTab === 'crop' && !compareOriginal && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  <div className="absolute inset-x-0 top-0 bg-black/50" style={{ height: `${cropRect.y * 100}%` }} />
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/50"
                    style={{ height: `${(1 - cropRect.y - cropRect.h) * 100}%` }}
                  />
                  <div
                    className="absolute left-0 bg-black/50"
                    style={{
                      top: `${cropRect.y * 100}%`,
                      height: `${cropRect.h * 100}%`,
                      width: `${cropRect.x * 100}%`,
                    }}
                  />
                  <div
                    className="absolute right-0 bg-black/50"
                    style={{
                      top: `${cropRect.y * 100}%`,
                      height: `${cropRect.h * 100}%`,
                      width: `${(1 - cropRect.x - cropRect.w) * 100}%`,
                    }}
                  />

                  <div
                    onPointerDown={(e) => handleCropPointerDown(e, 'move')}
                    onPointerMove={handleCropPointerMove}
                    onPointerUp={() => { cropDragRef.current = null; }}
                    onPointerCancel={() => { cropDragRef.current = null; }}
                    className="pointer-events-auto absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgba(37,99,235,0.85)] touch-none"
                    style={{
                      left: `${cropRect.x * 100}%`,
                      top: `${cropRect.y * 100}%`,
                      width: `${cropRect.w * 100}%`,
                      height: `${cropRect.h * 100}%`,
                    }}
                  >
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      <div className="border-r border-b border-white/35" />
                      <div className="border-r border-b border-white/35" />
                      <div className="border-b border-white/35" />
                      <div className="border-r border-b border-white/35" />
                      <div className="border-r border-b border-white/35" />
                      <div className="border-b border-white/35" />
                      <div className="border-r border-white/35" />
                      <div className="border-r border-white/35" />
                      <div />
                    </div>
                    {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                      <div
                        key={corner}
                        onPointerDown={(e) => handleCropPointerDown(e, corner)}
                        onPointerMove={handleCropPointerMove}
                        onPointerUp={() => { cropDragRef.current = null; }}
                        onPointerCancel={() => { cropDragRef.current = null; }}
                        className={`absolute h-4 w-4 rounded-full border-2 border-[#2563EB] bg-white shadow touch-none ${
                          corner === 'nw'
                            ? '-top-2 -left-2 cursor-nwse-resize'
                            : corner === 'ne'
                            ? '-top-2 -right-2 cursor-nesw-resize'
                            : corner === 'sw'
                            ? '-bottom-2 -left-2 cursor-nesw-resize'
                            : '-bottom-2 -right-2 cursor-nwse-resize'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* PANE 3: RIGHT INSPECTOR PANEL (INTERNAL SCROLL, ZERO CLIPPING) */}
          <aside className="max-h-[36vh] shrink-0 overflow-y-auto border-t border-[#E2E8F0] bg-white p-4 lg:max-h-none lg:w-[300px] xl:w-[320px] lg:border-t-0 lg:border-l">
            {/* ==================== 1. FILTER ==================== */}
            {activeTab === 'filter' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                    Filters & Tone
                  </h2>
                  <button
                    type="button"
                    onClick={() => applyFilterPreset('original')}
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Reset
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {FILTER_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyFilterPreset(p.id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        filters.preset === p.id
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#93C5FD]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                  {(
                    [
                      { key: 'brightness', label: 'Brightness', min: 20, max: 200, suffix: '%' },
                      { key: 'contrast', label: 'Contrast', min: 20, max: 200, suffix: '%' },
                      { key: 'saturation', label: 'Saturation', min: 0, max: 200, suffix: '%' },
                      { key: 'warmth', label: 'Warmth', min: -50, max: 50, suffix: '' },
                      { key: 'hue', label: 'Hue Rotate', min: -180, max: 180, suffix: '°' },
                      { key: 'vignette', label: 'Vignette', min: 0, max: 100, suffix: '%' },
                      { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, suffix: '%' },
                      { key: 'sepia', label: 'Sepia', min: 0, max: 100, suffix: '%' },
                      { key: 'blur', label: 'Soft Blur', min: 0, max: 16, suffix: 'px' },
                    ] as const
                  ).map(({ key, label, min, max, suffix }) => (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#334155]">{label}</span>
                        <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                          {filters[key]}
                          {suffix}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={filters[key]}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, preset: 'custom', [key]: Number(e.target.value) }))
                        }
                        onPointerUp={() => pushHistory()}
                        className="w-full accent-[#2563EB]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== 2. BUILT-IN BACKGROUND REMOVER ==================== */}
            {activeTab === 'remove-bg' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                  <Wand2 className="h-3.5 w-3.5 text-[#2563EB]" />
                  Background Remover
                </h2>

                <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-xs font-semibold text-[#0F172A]">1. Studio Subject Cutout (Portraits & Products)</p>
                  <button
                    type="button"
                    disabled={bgRunning}
                    onClick={handleRunAiBgRemove}
                    className="btn-primary w-full !min-h-9 text-xs"
                  >
                    {bgRunning ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Removing... {bgProgress}%
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Auto Remove Background
                      </>
                    )}
                  </button>
                  {bgRunning && bgStatus && (
                    <p className="text-[11px] text-[#2563EB]">{bgStatus}</p>
                  )}
                </div>

                <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-xs font-semibold text-[#0F172A]">2. Fast Solid / Logo Background Cutout</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#475569]">Color Sensitivity</span>
                      <span className="font-mono font-semibold">{colorKeyTolerance}%</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={80}
                      value={colorKeyTolerance}
                      onChange={(e) => setColorKeyTolerance(Number(e.target.value))}
                      className="w-full accent-[#2563EB]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={bgRunning}
                    onClick={handleRunFastColorBgRemove}
                    className="btn-secondary w-full !min-h-8 text-xs"
                  >
                    Instant Color Cutout
                  </button>
                </div>

                <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                  <p className="text-xs font-semibold text-[#0F172A]">Backdrop Fill (After Cutout)</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'transparent', label: 'Transparent' },
                        { id: 'white', label: 'White' },
                        { id: 'dark', label: 'Dark' },
                        { id: 'blue', label: 'Blue' },
                        { id: 'sunset', label: 'Sunset' },
                        { id: 'custom', label: 'Custom' },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          const next = { ...backdrop, mode: b.id };
                          setBackdrop(next);
                          pushHistory({ backdrop: next });
                        }}
                        className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                          backdrop.mode === b.id
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                  {backdrop.mode === 'custom' && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-xs text-[#475569]">Custom Color:</span>
                      <input
                        type="color"
                        value={backdrop.customColor}
                        onChange={(e) => setBackdrop((prev) => ({ ...prev, customColor: e.target.value }))}
                        className="h-7 w-10 cursor-pointer rounded border border-[#E2E8F0]"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== 3. RESIZE ==================== */}
            {activeTab === 'resize' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Resize Dimensions</h2>
                <p className="text-xs text-[#64748B] tabular-nums">
                  Current: {baseImg.naturalWidth} × {baseImg.naturalHeight} px
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#475569]">Width (px)</label>
                    <input
                      type="number"
                      min={16}
                      max={6000}
                      value={resizeW}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value) || 1);
                        setResizeW(v);
                        if (lockAspect) {
                          setResizeH(Math.max(1, Math.round((v * baseImg.naturalHeight) / baseImg.naturalWidth)));
                        }
                      }}
                      className="input-field !min-h-9 !py-1 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#475569]">Height (px)</label>
                    <input
                      type="number"
                      min={16}
                      max={6000}
                      value={resizeH}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value) || 1);
                        setResizeH(v);
                        if (lockAspect) {
                          setResizeW(Math.max(1, Math.round((v * baseImg.naturalWidth) / baseImg.naturalHeight)));
                        }
                      }}
                      className="input-field !min-h-9 !py-1 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLockAspect((v) => !v)}
                    className={`flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${
                      lockAspect
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                    }`}
                  >
                    {lockAspect ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    {lockAspect ? 'Ratio Locked' : 'Free Ratio'}
                  </button>
                  <button type="button" onClick={applyResize} className="btn-primary flex-1 !min-h-9 text-xs">
                    <Check className="h-3.5 w-3.5" /> Apply
                  </button>
                </div>

                <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
                  <p className="text-xs font-semibold text-[#475569]">Quick Presets</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: '50% Scale', w: Math.round(baseImg.naturalWidth * 0.5), h: Math.round(baseImg.naturalHeight * 0.5) },
                      { label: '75% Scale', w: Math.round(baseImg.naturalWidth * 0.75), h: Math.round(baseImg.naturalHeight * 0.75) },
                      { label: '1080×1080', w: 1080, h: 1080 },
                      { label: '1080×1350', w: 1080, h: 1350 },
                      { label: '1280×720 HD', w: 1280, h: 720 },
                      { label: '1920×1080', w: 1920, h: 1080 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setLockAspect(false);
                          setResizeW(preset.w);
                          setResizeH(preset.h);
                        }}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 text-xs font-medium text-[#334155] hover:border-[#2563EB] hover:text-[#2563EB]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== 4. CROP & ROTATE ==================== */}
            {activeTab === 'crop' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Crop, Rotate & Flip</h2>

                <div className="flex gap-2">
                  <button type="button" onClick={applyCrop} className="btn-primary flex-1 !min-h-9 text-xs">
                    <Check className="h-3.5 w-3.5" /> Apply Crop
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCropAspect(null);
                      setCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
                    }}
                    className="btn-secondary !min-h-9 !px-3 text-xs"
                  >
                    Reset
                  </button>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#475569]">Aspect Ratio</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { label: 'Free', value: null },
                      { label: '1:1', value: 1 },
                      { label: '16:9', value: 16 / 9 },
                      { label: '4:3', value: 4 / 3 },
                      { label: '4:5', value: 4 / 5 },
                      { label: '9:16', value: 9 / 16 },
                    ].map((r) => (
                      <button
                        key={r.label}
                        type="button"
                        onClick={() => applyCropAspectPreset(r.value)}
                        className={`rounded-lg border py-1.5 text-xs font-semibold ${
                          cropAspect === r.value
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-[#E2E8F0] pt-3">
                  <p className="text-xs font-semibold text-[#475569]">Rotate & Flip</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...transforms, rotation: (transforms.rotation + 270) % 360 };
                        setTransforms(next);
                        pushHistory({ transforms: next });
                      }}
                      className="btn-secondary !min-h-8 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> 90° Left
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...transforms, rotation: (transforms.rotation + 90) % 360 };
                        setTransforms(next);
                        pushHistory({ transforms: next });
                      }}
                      className="btn-secondary !min-h-8 text-xs"
                    >
                      <RotateCw className="h-3.5 w-3.5" /> 90° Right
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...transforms, flipH: !transforms.flipH };
                        setTransforms(next);
                        pushHistory({ transforms: next });
                      }}
                      className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border text-xs font-semibold ${
                        transforms.flipH ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" /> Flip H
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...transforms, flipV: !transforms.flipV };
                        setTransforms(next);
                        pushHistory({ transforms: next });
                      }}
                      className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border text-xs font-semibold ${
                        transforms.flipV ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      <FlipVertical2 className="h-3.5 w-3.5" /> Flip V
                    </button>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#475569]">Straighten Angle</span>
                      <span className="font-mono font-semibold">{transforms.straighten}°</span>
                    </div>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={transforms.straighten}
                      onChange={(e) => setTransforms((prev) => ({ ...prev, straighten: Number(e.target.value) }))}
                      onPointerUp={() => pushHistory()}
                      className="w-full accent-[#2563EB]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==================== 5. DRAW ==================== */}
            {activeTab === 'draw' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Freehand Draw</h2>

                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'pen', label: 'Pen' },
                      { id: 'highlighter', label: 'Highlighter' },
                      { id: 'arrow', label: 'Arrow' },
                      { id: 'line', label: 'Line' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDrawMode(m.id)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        drawMode === m.id
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#475569]">Brush Color</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setDrawColor(c)}
                        style={{ backgroundColor: c }}
                        className={`h-6 w-6 rounded-full border-2 ${
                          drawColor === c ? 'border-[#2563EB] scale-110' : 'border-slate-300'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={drawColor}
                      onChange={(e) => setDrawColor(e.target.value)}
                      className="h-6 w-7 cursor-pointer rounded border border-[#E2E8F0]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#475569]">Brush Size</span>
                    <span className="font-mono font-semibold">{drawSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={60}
                    value={drawSize}
                    onChange={(e) => setDrawSize(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#475569]">Opacity</span>
                    <span className="font-mono font-semibold">{drawOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={drawOpacity}
                    onChange={(e) => setDrawOpacity(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>

                <div className="flex gap-2 border-t border-[#E2E8F0] pt-3">
                  <button
                    type="button"
                    disabled={strokes.length === 0}
                    onClick={() => {
                      const next = strokes.slice(0, -1);
                      setStrokes(next);
                      pushHistory({ strokes: next });
                    }}
                    className="btn-secondary flex-1 !min-h-8 text-xs"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Undo
                  </button>
                  <button
                    type="button"
                    disabled={strokes.length === 0}
                    onClick={() => {
                      setStrokes([]);
                      pushHistory({ strokes: [] });
                    }}
                    className="btn-secondary flex-1 !min-h-8 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>
              </div>
            )}

            {/* ==================== 6. TEXT (WITH BADA / CHOTA SIZE CONTROLS + ON-CANVAS HANDLES) ==================== */}
            {activeTab === 'text' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Text Layers</h2>
                  <button type="button" onClick={addTextLayer} className="btn-primary !min-h-8 !px-3 !py-1 text-xs">
                    <Plus className="h-3.5 w-3.5" /> Add Text
                  </button>
                </div>

                {texts.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    Click <strong>Add Text</strong> to place text. Drag corners on the photo to make text bigger or smaller, or press <strong>Delete</strong> to remove it.
                  </p>
                ) : selectedText ? (
                  <div className="space-y-3">
                    {texts.length > 1 && (
                      <div className="flex flex-wrap gap-1">
                        {texts.map((t, i) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedItem({ type: 'text', id: t.id })}
                            className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                              selectedText.id === t.id
                                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                            }`}
                          >
                            T{i + 1}: {t.text.slice(0, 8) || 'Text'}
                          </button>
                        ))}
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#475569]">Text Content</label>
                      <textarea
                        rows={2}
                        value={selectedText.text}
                        onChange={(e) => updateSelectedText({ text: e.target.value })}
                        onBlur={() => pushHistory()}
                        className="input-field !min-h-14 !py-1.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#475569]">Font Family</label>
                      <select
                        value={selectedText.fontFamily}
                        onChange={(e) => updateSelectedText({ fontFamily: e.target.value }, true)}
                        className="input-field !min-h-8 !py-1 text-xs"
                      >
                        {FONT_OPTIONS.map((f) => (
                          <option key={f.label} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Prominent Text Size Controls (A- / Slider / A+) */}
                    <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0F172A]">Text Size</span>
                        <span className="font-mono font-bold text-[#2563EB]">{selectedText.fontSize}px</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateSelectedText({ fontSize: clamp(selectedText.fontSize - 8, 10, 320) }, true)}
                          className="inline-flex h-7 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-xs font-bold text-[#0F172A] hover:border-[#2563EB]"
                          title="Make text smaller"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="range"
                          min={10}
                          max={320}
                          value={selectedText.fontSize}
                          onChange={(e) => updateSelectedText({ fontSize: Number(e.target.value) })}
                          onPointerUp={() => pushHistory()}
                          className="flex-1 accent-[#2563EB]"
                        />
                        <button
                          type="button"
                          onClick={() => updateSelectedText({ fontSize: clamp(selectedText.fontSize + 8, 10, 320) }, true)}
                          className="inline-flex h-7 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-xs font-bold text-[#0F172A] hover:border-[#2563EB]"
                          title="Make text bigger"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-[10px] text-[#64748B]">Tip: Drag blue corners on canvas to resize freely</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#475569]">Rotate</span>
                          <span className="font-mono font-semibold">{selectedText.rotation}°</span>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={selectedText.rotation}
                          onChange={(e) => updateSelectedText({ rotation: Number(e.target.value) })}
                          onPointerUp={() => pushHistory()}
                          className="w-full accent-[#2563EB]"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#475569]">Opacity</span>
                          <span className="font-mono font-semibold">{Math.round(selectedText.opacity * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={15}
                          max={100}
                          value={Math.round(selectedText.opacity * 100)}
                          onChange={(e) => updateSelectedText({ opacity: Number(e.target.value) / 100 })}
                          onPointerUp={() => pushHistory()}
                          className="w-full accent-[#2563EB]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs font-medium">
                        Color
                        <input
                          type="color"
                          value={selectedText.color}
                          onChange={(e) => updateSelectedText({ color: e.target.value })}
                          className="h-4 w-5 cursor-pointer border-0 bg-transparent"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ bold: !selectedText.bold }, true)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                          selectedText.bold ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ italic: !selectedText.italic }, true)}
                        className={`rounded-lg border px-2.5 py-1 text-xs italic font-semibold ${
                          selectedText.italic ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ stroke: !selectedText.stroke }, true)}
                        className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                          selectedText.stroke ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        Outline
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ shadow: !selectedText.shadow }, true)}
                        className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                          selectedText.shadow ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        Shadow
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ hasBg: !selectedText.hasBg }, true)}
                        className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                          selectedText.hasBg ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        Bg
                      </button>
                      {selectedText.hasBg && (
                        <input
                          type="color"
                          value={selectedText.bgColor}
                          onChange={(e) => updateSelectedText({ bgColor: e.target.value })}
                          className="h-6 w-6 cursor-pointer rounded border border-[#E2E8F0]"
                        />
                      )}
                    </div>

                    <div className="flex gap-1.5 border-t border-[#E2E8F0] pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const copy: TextLayer = {
                            ...selectedText,
                            id: uid(),
                            x: clamp(selectedText.x + 0.05, 0.1, 0.9),
                            y: clamp(selectedText.y + 0.05, 0.1, 0.9),
                          };
                          const next = [...texts, copy];
                          setTexts(next);
                          setSelectedItem({ type: 'text', id: copy.id });
                          pushHistory({ texts: next });
                        }}
                        className="btn-secondary flex-1 !min-h-8 text-xs"
                      >
                        <Copy className="h-3.5 w-3.5" /> Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = texts.filter((t) => t.id !== selectedText.id);
                          setTexts(next);
                          setSelectedItem(null);
                          pushHistory({ texts: next });
                        }}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* ==================== 7. SHAPES ==================== */}
            {activeTab === 'shapes' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Vector Shapes</h2>

                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { kind: 'rect', label: 'Rectangle' },
                      { kind: 'rounded', label: 'Rounded' },
                      { kind: 'circle', label: 'Circle' },
                      { kind: 'triangle', label: 'Triangle' },
                      { kind: 'star', label: 'Star' },
                      { kind: 'arrow', label: 'Arrow' },
                      { kind: 'line', label: 'Line' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.kind}
                      type="button"
                      onClick={() => addShapeLayer(s.kind)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
                    >
                      <Plus className="h-3 w-3" /> {s.label}
                    </button>
                  ))}
                </div>

                {selectedShape && (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#475569]">Width</span>
                          <span className="font-mono font-semibold">{Math.round(selectedShape.width * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={90}
                          value={Math.round(selectedShape.width * 100)}
                          onChange={(e) => updateSelectedShape({ width: Number(e.target.value) / 100 })}
                          onPointerUp={() => pushHistory()}
                          className="w-full accent-[#2563EB]"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#475569]">Height</span>
                          <span className="font-mono font-semibold">{Math.round(selectedShape.height * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={90}
                          value={Math.round(selectedShape.height * 100)}
                          onChange={(e) => updateSelectedShape({ height: Number(e.target.value) / 100 })}
                          onPointerUp={() => pushHistory()}
                          className="w-full accent-[#2563EB]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#475569]">Rotate</span>
                          <span className="font-mono font-semibold">{selectedShape.rotation}°</span>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={selectedShape.rotation}
                          onChange={(e) => updateSelectedShape({ rotation: Number(e.target.value) })}
                          onPointerUp={() => pushHistory()}
                          className="w-full accent-[#2563EB]"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#475569]">Opacity</span>
                          <span className="font-mono font-semibold">{Math.round(selectedShape.opacity * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={Math.round(selectedShape.opacity * 100)}
                          onChange={(e) => updateSelectedShape({ opacity: Number(e.target.value) / 100 })}
                          onPointerUp={() => pushHistory()}
                          className="w-full accent-[#2563EB]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateSelectedShape({ fill: !selectedShape.fill }, true)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          selectedShape.fill ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC]'
                        }`}
                      >
                        Fill
                      </button>
                      {selectedShape.fill && (
                        <input
                          type="color"
                          value={selectedShape.fillColor}
                          onChange={(e) => updateSelectedShape({ fillColor: e.target.value })}
                          className="h-6 w-7 cursor-pointer rounded border border-[#E2E8F0]"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => updateSelectedShape({ stroke: !selectedShape.stroke }, true)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          selectedShape.stroke ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC]'
                        }`}
                      >
                        Stroke
                      </button>
                      {selectedShape.stroke && (
                        <input
                          type="color"
                          value={selectedShape.strokeColor}
                          onChange={(e) => updateSelectedShape({ strokeColor: e.target.value })}
                          className="h-6 w-7 cursor-pointer rounded border border-[#E2E8F0]"
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const next = shapes.filter((s) => s.id !== selectedShape.id);
                        setShapes(next);
                        setSelectedItem(null);
                        pushHistory({ shapes: next });
                      }}
                      className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Shape (Del)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== 8. STICKERS ==================== */}
            {activeTab === 'stickers' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Stickers</h2>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setStickerGroup('badges')}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        stickerGroup === 'badges' ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC]'
                      }`}
                    >
                      Badges
                    </button>
                    <button
                      type="button"
                      onClick={() => setStickerGroup('emoji')}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        stickerGroup === 'emoji' ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC]'
                      }`}
                    >
                      Emoji
                    </button>
                  </div>
                </div>

                {stickerGroup === 'badges' ? (
                  <div className="flex flex-wrap gap-2">
                    {BADGE_STICKERS.map((b) => (
                      <button
                        key={b.label}
                        type="button"
                        onClick={() => addStickerLayer('badge', b.label, b.color)}
                        style={{ backgroundColor: b.color }}
                        className="rounded-full px-3 py-1 text-xs font-extrabold text-white shadow-xs hover:scale-105 transition"
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-6 gap-1.5">
                    {EMOJI_STICKERS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => addStickerLayer('emoji', em)}
                        className="flex h-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-lg hover:scale-110 hover:border-[#2563EB]"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                {selectedSticker && (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#475569]">Size</span>
                        <span className="font-mono font-semibold">{selectedSticker.size}px</span>
                      </div>
                      <input
                        type="range"
                        min={24}
                        max={340}
                        value={selectedSticker.size}
                        onChange={(e) => updateSelectedSticker({ size: Number(e.target.value) })}
                        onPointerUp={() => pushHistory()}
                        className="w-full accent-[#2563EB]"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#475569]">Rotation</span>
                        <span className="font-mono font-semibold">{selectedSticker.rotation}°</span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedSticker.rotation}
                        onChange={(e) => updateSelectedSticker({ rotation: Number(e.target.value) })}
                        onPointerUp={() => pushHistory()}
                        className="w-full accent-[#2563EB]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = stickers.filter((s) => s.id !== selectedSticker.id);
                        setStickers(next);
                        setSelectedItem(null);
                        pushHistory({ stickers: next });
                      }}
                      className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Sticker (Del)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== 9. FRAME ==================== */}
            {activeTab === 'frame' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Photo Frames</h2>

                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'No Frame' },
                      { id: 'polaroid', label: 'Polaroid' },
                      { id: 'gallery', label: 'Gallery Mat' },
                      { id: 'minimal', label: 'Minimal Thin' },
                      { id: 'dark-studio', label: 'Dark Studio' },
                      { id: 'double', label: 'Double Border' },
                      { id: 'accent', label: 'Accent Glow' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        const next = { ...frame, style: f.id };
                        setFrame(next);
                        pushHistory({ frame: next });
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        frame.style === f.id
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {frame.style !== 'none' && (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#475569]">Thickness</span>
                        <span className="font-mono font-semibold">{frame.thickness}px</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={80}
                        value={frame.thickness}
                        onChange={(e) => setFrame((prev) => ({ ...prev, thickness: Number(e.target.value) }))}
                        onPointerUp={() => pushHistory()}
                        className="w-full accent-[#2563EB]"
                      />
                    </div>
                    <div>
                      <span className="mb-1.5 block text-xs font-medium text-[#475569]">Frame Color</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {['#FFFFFF', '#F8FAFC', '#0F172A', '#FEF3C7', '#DBEAFE', '#2563EB'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              const next = { ...frame, color: c };
                              setFrame(next);
                              pushHistory({ frame: next });
                            }}
                            style={{ backgroundColor: c }}
                            className={`h-6 w-6 rounded-full border-2 ${
                              frame.color === c ? 'border-[#2563EB] scale-110' : 'border-slate-300'
                            }`}
                          />
                        ))}
                        <input
                          type="color"
                          value={frame.color}
                          onChange={(e) => setFrame((prev) => ({ ...prev, color: e.target.value }))}
                          className="h-6 w-7 cursor-pointer rounded border border-[#E2E8F0]"
                        />
                      </div>
                    </div>
                    {frame.style === 'polaroid' && (
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#475569]">Polaroid Caption</label>
                        <input
                          type="text"
                          value={frame.caption}
                          onChange={(e) => setFrame((prev) => ({ ...prev, caption: e.target.value }))}
                          onBlur={() => pushHistory()}
                          placeholder="Summer memories..."
                          className="input-field !min-h-8 !py-1 text-xs"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ==================== 10. CORNERS ==================== */}
            {activeTab === 'corners' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Rounded Corners</h2>

                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: 'Sharp (0%)', v: 0 },
                    { label: 'Soft (8%)', v: 8 },
                    { label: 'Rounded (16%)', v: 16 },
                    { label: 'Circle (50%)', v: 50 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        const next = { ...corners, radiusPct: p.v };
                        setCorners(next);
                        pushHistory({ corners: next });
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        corners.radiusPct === p.v
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#475569]">Corner Radius</span>
                    <span className="font-mono font-semibold">{corners.radiusPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={corners.radiusPct}
                    onChange={(e) => setCorners((prev) => ({ ...prev, radiusPct: Number(e.target.value) }))}
                    onPointerUp={() => pushHistory()}
                    className="w-full accent-[#2563EB]"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#475569]">Corner Fill</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { v: 'transparent', l: 'Clear' },
                        { v: '#FFFFFF', l: 'White' },
                        { v: '#000000', l: 'Black' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setCorners((prev) => ({ ...prev, bgFill: opt.v }))}
                        className={`rounded-lg border py-1.5 text-xs font-semibold ${
                          corners.bgFill === opt.v
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== 11. MERGE ==================== */}
            {activeTab === 'merge' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Merge Two Images</h2>

                <button
                  type="button"
                  onClick={() => mergeFileInputRef.current?.click()}
                  className="btn-primary w-full !min-h-9 text-xs"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {mergeImg ? 'Replace 2nd Photo' : 'Add 2nd Photo'}
                </button>

                {mergeImg && (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'overlay', label: 'Overlay' },
                          { id: 'side-by-side', label: 'Side' },
                          { id: 'top-bottom', label: 'Stack' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            const next = { ...merge, active: true, mode: m.id };
                            setMerge(next);
                            pushHistory({ merge: next });
                          }}
                          className={`rounded-lg border py-1.5 text-xs font-semibold ${
                            merge.mode === m.id
                              ? 'border-[#2563EB] bg-[#2563EB] text-white'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {merge.mode === 'overlay' ? (
                      <>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#475569]">Overlay Size</span>
                            <span className="font-mono font-semibold">{Math.round(merge.scale * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={95}
                            value={Math.round(merge.scale * 100)}
                            onChange={(e) => setMerge((prev) => ({ ...prev, scale: Number(e.target.value) / 100 }))}
                            onPointerUp={() => pushHistory()}
                            className="w-full accent-[#2563EB]"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#475569]">Opacity</span>
                            <span className="font-mono font-semibold">{Math.round(merge.opacity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={Math.round(merge.opacity * 100)}
                            onChange={(e) => setMerge((prev) => ({ ...prev, opacity: Number(e.target.value) / 100 }))}
                            onPointerUp={() => pushHistory()}
                            className="w-full accent-[#2563EB]"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#475569]">Rounded Corners</span>
                            <span className="font-mono font-semibold">{merge.radius}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={50}
                            value={merge.radius}
                            onChange={(e) => setMerge((prev) => ({ ...prev, radius: Number(e.target.value) }))}
                            onPointerUp={() => pushHistory()}
                            className="w-full accent-[#2563EB]"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...merge, swapped: !merge.swapped };
                            setMerge(next);
                            pushHistory({ merge: next });
                          }}
                          className="btn-secondary w-full !min-h-8 text-xs"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Photos
                        </button>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#475569]">Gap</span>
                            <span className="font-mono font-semibold">{merge.gap}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={60}
                            value={merge.gap}
                            onChange={(e) => setMerge((prev) => ({ ...prev, gap: Number(e.target.value) }))}
                            onPointerUp={() => pushHistory()}
                            className="w-full accent-[#2563EB]"
                          />
                        </div>
                      </>
                    )}

                    {mergeFileName && (
                      <p className="truncate text-[11px] text-[#64748B]">File: {mergeFileName}</p>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMergeImg(null);
                        setMergeFileName('');
                        const next = { ...DEFAULT_MERGE };
                        setMerge(next);
                        setSelectedItem(null);
                        pushHistory({ merge: next });
                      }}
                      className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove 2nd Photo
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== 12. WATERMARK ==================== */}
            {activeTab === 'watermark' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Watermark Stamp</h2>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                    <input
                      type="checkbox"
                      checked={watermark.enabled}
                      onChange={(e) => {
                        const next = { ...watermark, enabled: e.target.checked };
                        setWatermark(next);
                        pushHistory({ watermark: next });
                      }}
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                    Enable
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475569]">Watermark Text</label>
                  <input
                    type="text"
                    value={watermark.text}
                    onChange={(e) => setWatermark((prev) => ({ ...prev, enabled: true, text: e.target.value }))}
                    onBlur={() => pushHistory()}
                    placeholder="© Your Brand"
                    className="input-field !min-h-8 !py-1 text-xs"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'bottom-right', label: 'Corner' },
                      { id: 'center', label: 'Center' },
                      { id: 'tiled', label: 'Tiled' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        const next = { ...watermark, enabled: true, mode: m.id };
                        setWatermark(next);
                        pushHistory({ watermark: next });
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        watermark.mode === m.id && watermark.enabled
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#475569]">Text Size</span>
                    <span className="font-mono font-semibold">{watermark.size}px</span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={96}
                    value={watermark.size}
                    onChange={(e) => setWatermark((prev) => ({ ...prev, enabled: true, size: Number(e.target.value) }))}
                    onPointerUp={() => pushHistory()}
                    className="w-full accent-[#2563EB]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#475569]">Opacity</span>
                    <span className="font-mono font-semibold">{watermark.opacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={watermark.opacity}
                    onChange={(e) => setWatermark((prev) => ({ ...prev, enabled: true, opacity: Number(e.target.value) }))}
                    onPointerUp={() => pushHistory()}
                    className="w-full accent-[#2563EB]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#475569]">Color:</span>
                  <input
                    type="color"
                    value={watermark.color}
                    onChange={(e) => setWatermark((prev) => ({ ...prev, enabled: true, color: e.target.value }))}
                    className="h-6 w-8 cursor-pointer rounded border border-[#E2E8F0]"
                  />
                </div>
              </div>
            )}

            {/* ==================== 13. BLUR / PRIVACY BOX ==================== */}
            {activeTab === 'blur' && (
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Privacy Blur & Censor</h2>
                <p className="text-xs text-[#64748B]">
                  Hide faces, phone numbers, or sensitive text. Drag box &amp; corners directly on the photo, or press Delete to remove.
                </p>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => addBlurBox('pixelate')}
                    className="btn-primary !min-h-8 !px-2 text-xs"
                  >
                    + Pixelate
                  </button>
                  <button
                    type="button"
                    onClick={() => addBlurBox('blur')}
                    className="btn-secondary !min-h-8 !px-2 text-xs"
                  >
                    + Blur
                  </button>
                  <button
                    type="button"
                    onClick={() => addBlurBox('solid')}
                    className="btn-secondary !min-h-8 !px-2 text-xs"
                  >
                    + Blackout
                  </button>
                </div>

                {selectedBlur && (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#475569]">Intensity</span>
                        <span className="font-mono font-semibold">{selectedBlur.strength}</span>
                      </div>
                      <input
                        type="range"
                        min={4}
                        max={32}
                        value={selectedBlur.strength}
                        onChange={(e) => updateSelectedBlur({ strength: Number(e.target.value) })}
                        onPointerUp={() => pushHistory()}
                        className="w-full accent-[#2563EB]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = blurBoxes.filter((b) => b.id !== selectedBlur.id);
                        setBlurBoxes(next);
                        setSelectedItem(null);
                        pushHistory({ blurBoxes: next });
                      }}
                      className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Blur Box (Del)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Export Quality Slider in Right Sidebar when JPG/WebP is selected */}
            {exportFormat !== 'image/png' && (
              <div className="mt-5 space-y-1 border-t border-[#E2E8F0] pt-3">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#475569]">Export Quality</span>
                  <span className="font-mono font-semibold text-[#0F172A]">{exportQuality}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={exportQuality}
                  onChange={(e) => setExportQuality(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default ImageEditorTool;
