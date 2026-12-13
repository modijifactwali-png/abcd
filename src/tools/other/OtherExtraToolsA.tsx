import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Copy, Download, Lock, Unlock, RefreshCw, Upload, RotateCcw, Award, Share2, MessageCircle } from 'lucide-react';
import { copyTextToClipboard, downloadBlob, loadImageElement } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

function cryptoRandInt(maxExclusive: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

/* ============================================================================
 * 1. Color Palette Generator
 * ==========================================================================*/
type HarmonyMode = 'analogous' | 'complementary' | 'triadic' | 'monochromatic' | 'random';

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function buildPalette(baseHex: string, mode: HarmonyMode): string[] {
  const [h, s, l] = hexToHsl(baseHex);
  if (mode === 'analogous') {
    return [hslToHex(h - 30, s, l), hslToHex(h - 15, s, Math.min(82, l + 8)), baseHex.toUpperCase(), hslToHex(h + 15, s, Math.max(20, l - 8)), hslToHex(h + 30, s, l)];
  }
  if (mode === 'complementary') {
    return [baseHex.toUpperCase(), hslToHex(h, Math.max(20, s - 15), Math.min(85, l + 20)), hslToHex(h, s, Math.max(18, l - 18)), hslToHex(h + 180, s, l), hslToHex(h + 180, Math.max(20, s - 12), Math.min(84, l + 18))];
  }
  if (mode === 'triadic') {
    return [baseHex.toUpperCase(), hslToHex(h + 120, s, l), hslToHex(h + 240, s, l), hslToHex(h + 120, Math.max(20, s - 20), Math.min(86, l + 22)), hslToHex(h + 240, Math.max(20, s - 20), Math.max(18, l - 16))];
  }
  if (mode === 'monochromatic') {
    return [hslToHex(h, s, 20), hslToHex(h, s, 35), baseHex.toUpperCase(), hslToHex(h, Math.max(25, s - 10), 68), hslToHex(h, Math.max(18, s - 20), 86)];
  }
  return Array.from({ length: 5 }, () => hslToHex(cryptoRandInt(360), 45 + cryptoRandInt(45), 32 + cryptoRandInt(45)));
}

export function ColorPaletteGeneratorTool() {
  const { showToast } = useToast();
  const [baseColor, setBaseColor] = useState('#2563EB');
  const [mode, setMode] = useState<HarmonyMode>('analogous');
  const [colors, setColors] = useState<string[]>(() => buildPalette('#2563EB', 'analogous'));
  const [locked, setLocked] = useState<boolean[]>([false, false, false, false, false]);

  const regenerate = (nextBase = baseColor, nextMode = mode) => {
    const fresh = buildPalette(nextBase, nextMode);
    setColors((prev) => prev.map((c, idx) => (locked[idx] ? c : fresh[idx])));
  };

  const cssVars = colors.map((c, i) => `  --palette-${i + 1}: ${c};`).join('\n');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="cp-base" className="block text-xs font-medium text-[#64748B] mb-1">Base Color</label>
          <div className="flex items-center gap-2">
            <input
              id="cp-base"
              type="color"
              value={baseColor}
              onChange={(e) => {
                setBaseColor(e.target.value);
                regenerate(e.target.value, mode);
              }}
              className="w-10 h-10 rounded-lg border border-[#E2E8F0] cursor-pointer"
            />
            <span className="text-xs font-mono font-semibold text-[#0F172A]">{baseColor.toUpperCase()}</span>
          </div>
        </div>
        <div>
          <label htmlFor="cp-mode" className="block text-xs font-medium text-[#64748B] mb-1">Harmony Rule</label>
          <select
            id="cp-mode"
            value={mode}
            onChange={(e) => {
              const next = e.target.value as HarmonyMode;
              setMode(next);
              regenerate(baseColor, next);
            }}
            className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#0F172A]"
          >
            <option value="analogous">Analogous</option>
            <option value="complementary">Complementary</option>
            <option value="triadic">Triadic</option>
            <option value="monochromatic">Monochromatic</option>
            <option value="random">Random Curated</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            const nextHex = mode === 'random' ? baseColor : hslToHex(cryptoRandInt(360), 55 + cryptoRandInt(35), 42 + cryptoRandInt(18));
            if (mode !== 'random') setBaseColor(nextHex);
            regenerate(nextHex, mode);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Generate Palette
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
        {colors.map((hex, i) => (
          <div key={i} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
            <div className="h-32 w-full" style={{ backgroundColor: hex }} />
            <div className="p-3 flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(hex);
                  showToast(`${hex} copied.`, 'success');
                }}
                className="text-xs font-mono font-bold text-[#0F172A] hover:text-[#2563EB] cursor-pointer"
              >
                {hex}
              </button>
              <button
                type="button"
                aria-label={locked[i] ? 'Unlock color' : 'Lock color'}
                onClick={() => setLocked((prev) => prev.map((v, idx) => (idx === i ? !v : v)))}
                className={`p-1 rounded-md cursor-pointer ${locked[i] ? 'text-[#2563EB] bg-[#EFF6FF]' : 'text-[#94A3B8] hover:text-[#475569]'}`}
              >
                {locked[i] ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">CSS Custom Properties</span>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(`:root {\n${cssVars}\n}`);
              showToast('CSS variables copied.', 'success');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy CSS
          </button>
        </div>
        <pre className="text-xs font-mono text-[#0F172A] overflow-x-auto">{`:root {\n${cssVars}\n}`}</pre>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Favicon Generator
 * ==========================================================================*/
function buildIcoFromPngs(entries: { size: number; png: Uint8Array }[]): Uint8Array {
  const headerSize = 6 + entries.length * 16;
  const totalSize = headerSize + entries.reduce((sum, e) => sum + e.png.length, 0);
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // ICO type
  view.setUint16(4, entries.length, true);

  let offset = headerSize;
  entries.forEach((entry, idx) => {
    const dirPos = 6 + idx * 16;
    out[dirPos] = entry.size >= 256 ? 0 : entry.size;
    out[dirPos + 1] = entry.size >= 256 ? 0 : entry.size;
    out[dirPos + 2] = 0;
    out[dirPos + 3] = 0;
    view.setUint16(dirPos + 4, 1, true);
    view.setUint16(dirPos + 6, 32, true);
    view.setUint32(dirPos + 8, entry.png.length, true);
    view.setUint32(dirPos + 12, offset, true);
    out.set(entry.png, offset);
    offset += entry.png.length;
  });
  return out;
}

export function FaviconGeneratorTool() {
  const { showToast } = useToast();
  const [sourceMode, setSourceMode] = useState<'text' | 'image'>('text');
  const [letters, setLetters] = useState('T');
  const [bgColor, setBgColor] = useState('#2563EB');
  const [fgColor, setFgColor] = useState('#FFFFFF');
  const [radiusPct, setRadiusPct] = useState(22);
  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const renderToCanvas = (size: number): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const r = (radiusPct / 100) * size;

    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(size, 0, size, size, r);
    ctx.arcTo(size, size, 0, size, r);
    ctx.arcTo(0, size, 0, 0, r);
    ctx.arcTo(0, 0, size, 0, r);
    ctx.closePath();
    ctx.clip();

    if (sourceMode === 'image' && uploadedImg) {
      const side = Math.min(uploadedImg.naturalWidth, uploadedImg.naturalHeight);
      const sx = (uploadedImg.naturalWidth - side) / 2;
      const sy = (uploadedImg.naturalHeight - side) / 2;
      ctx.drawImage(uploadedImg, sx, sy, side, side, 0, 0, size, size);
    } else {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = fgColor;
      const text = (letters.trim() || 'T').slice(0, 3);
      const fontSize = text.length === 1 ? size * 0.62 : text.length === 2 ? size * 0.46 : size * 0.34;
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, size / 2, size / 2 + size * 0.03);
    }
    return canvas;
  };

  useEffect(() => {
    const canvas = renderToCanvas(128);
    setPreviewUrl(canvas.toDataURL('image/png'));
  }, [sourceMode, letters, bgColor, fgColor, radiusPct, uploadedImg]);

  const canvasToPngBytes = (size: number): Promise<Uint8Array> =>
    new Promise((resolve) => {
      const c = renderToCanvas(size);
      c.toBlob(async (blob) => {
        if (!blob) return resolve(new Uint8Array());
        resolve(new Uint8Array(await blob.arrayBuffer()));
      }, 'image/png');
    });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { img, objectUrl } = await loadImageElement(file);
      URL.revokeObjectURL(objectUrl);
      setUploadedImg(img);
      setSourceMode('image');
      showToast('Image loaded for favicon.', 'success');
    } catch {
      showToast('Could not read the selected image.', 'error');
    }
  };

  const downloadIco = async () => {
    setBusy(true);
    try {
      const [p16, p32, p48] = await Promise.all([canvasToPngBytes(16), canvasToPngBytes(32), canvasToPngBytes(48)]);
      const ico = buildIcoFromPngs([
        { size: 16, png: p16 },
        { size: 32, png: p32 },
        { size: 48, png: p48 },
      ]);
      downloadBlob(new Blob([ico.buffer as ArrayBuffer], { type: 'image/x-icon' }), 'favicon.ico');
      showToast('favicon.ico downloaded.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const downloadZipPack = async () => {
    setBusy(true);
    try {
      const sizes = [16, 32, 48, 180, 192, 512];
      const pngs = await Promise.all(sizes.map((s) => canvasToPngBytes(s)));
      const ico = buildIcoFromPngs([
        { size: 16, png: pngs[0] },
        { size: 32, png: pngs[1] },
        { size: 48, png: pngs[2] },
      ]);
      const zip = new JSZip();
      zip.file('favicon.ico', ico);
      zip.file('favicon-16x16.png', pngs[0]);
      zip.file('favicon-32x32.png', pngs[1]);
      zip.file('apple-touch-icon.png', pngs[3]);
      zip.file('android-chrome-192x192.png', pngs[4]);
      zip.file('android-chrome-512x512.png', pngs[5]);
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, 'favicon-package.zip');
      showToast('Full favicon ZIP package downloaded.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const htmlSnippet = `<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          <button type="button" onClick={() => setSourceMode('text')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${sourceMode === 'text' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Text Monogram</button>
          <button type="button" onClick={() => setSourceMode('image')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${sourceMode === 'image' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Upload Image</button>
        </div>
        {sourceMode === 'image' && (
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Choose Logo Image
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="space-y-4">
          {sourceMode === 'text' && (
            <>
              <div>
                <label htmlFor="fav-txt" className="block text-xs font-medium text-[#64748B] mb-1">Initials (1–3 chars)</label>
                <input id="fav-txt" type="text" maxLength={3} value={letters} onChange={(e) => setLetters(e.target.value)} className="w-32 rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-bold" />
              </div>
              <div className="flex gap-4">
                <div>
                  <label htmlFor="fav-bg" className="block text-xs font-medium text-[#64748B] mb-1">Background</label>
                  <input id="fav-bg" type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-12 h-10 rounded-lg border border-[#E2E8F0] cursor-pointer" />
                </div>
                <div>
                  <label htmlFor="fav-fg" className="block text-xs font-medium text-[#64748B] mb-1">Text Color</label>
                  <input id="fav-fg" type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-12 h-10 rounded-lg border border-[#E2E8F0] cursor-pointer" />
                </div>
              </div>
            </>
          )}
          <div>
            <div className="flex justify-between text-xs text-[#64748B] mb-1">
              <label htmlFor="fav-rad">Corner Radius</label>
              <span className="font-mono">{radiusPct}%</span>
            </div>
            <input id="fav-rad" type="range" min="0" max="50" value={radiusPct} onChange={(e) => setRadiusPct(Number(e.target.value))} className="w-full accent-[#2563EB]" />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" disabled={busy} onClick={downloadIco} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] cursor-pointer">
              <Download className="w-4 h-4" /> Download favicon.ico
            </button>
            <button type="button" disabled={busy} onClick={downloadZipPack} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer">
              <Download className="w-4 h-4" /> Download Full ZIP Pack
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Live Browser Tab Preview</p>
          <div className="inline-flex items-center gap-2 rounded-t-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 shadow-xs">
            {previewUrl && <img src={previewUrl} alt="16px preview" className="w-4 h-4" />}
            <span className="text-xs font-medium text-[#0F172A]">Your Website Title</span>
          </div>
          <div className="flex items-end gap-4 pt-2">
            {previewUrl && <img src={previewUrl} alt="64px preview" className="w-16 h-16 border border-[#E2E8F0] rounded-lg bg-[#FFFFFF]" />}
            {previewUrl && <img src={previewUrl} alt="32px preview" className="w-8 h-8 border border-[#E2E8F0] rounded bg-[#FFFFFF]" />}
            {previewUrl && <img src={previewUrl} alt="16px preview" className="w-4 h-4 border border-[#E2E8F0] bg-[#FFFFFF]" />}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">HTML &lt;head&gt; Tags</span>
          <button type="button" onClick={() => copyTextToClipboard(htmlSnippet).then(() => showToast('HTML tags copied.', 'success'))} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer">
            <Copy className="w-3.5 h-3.5" /> Copy HTML
          </button>
        </div>
        <pre className="text-xs font-mono text-[#0F172A] overflow-x-auto">{htmlSnippet}</pre>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Random Number Generator
 * ==========================================================================*/
export function RandomNumberGeneratorTool() {
  const { showToast } = useToast();
  const [minVal, setMinVal] = useState('1');
  const [maxVal, setMaxVal] = useState('100');
  const [count, setCount] = useState('10');
  const [unique, setUnique] = useState(true);
  const [decimals, setDecimals] = useState(false);
  const [sortAsc, setSortAsc] = useState(false);
  const [seed, setSeed] = useState(0);

  const result = useMemo(() => {
    void seed;
    const min = parseFloat(minVal);
    const max = parseFloat(maxVal);
    const n = parseInt(count, 10);
    if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(n) || n < 1 || n > 500) {
      return { status: 'error' as const, error: 'Enter valid Min, Max, and a quantity between 1 and 500.' };
    }
    if (min > max) return { status: 'error' as const, error: 'Minimum must be less than or equal to Maximum.' };
    const intRange = Math.floor(max) - Math.ceil(min) + 1;
    if (!decimals && unique && n > intRange) {
      return { status: 'error' as const, error: `Cannot generate ${n} unique integers between ${Math.ceil(min)} and ${Math.floor(max)}.` };
    }

    const nums: number[] = [];
    const used = new Set<number>();
    const buf = new Uint32Array(1);
    const nextUnit = () => {
      crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    };

    let attempts = 0;
    while (nums.length < n && attempts < 20000) {
      attempts++;
      const val = decimals
        ? Number((min + nextUnit() * (max - min)).toFixed(4))
        : Math.ceil(min) + Math.floor(nextUnit() * intRange);
      if (unique) {
        if (used.has(val)) continue;
        used.add(val);
      }
      nums.push(val);
    }
    if (sortAsc) nums.sort((a, b) => a - b);
    return { status: 'ok' as const, nums };
  }, [minVal, maxVal, count, unique, decimals, sortAsc, seed]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="rng-min" className="block text-sm font-medium text-[#0F172A] mb-1">Minimum</label>
          <input id="rng-min" type="number" value={minVal} onChange={(e) => setMinVal(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm font-mono tabular-nums" />
        </div>
        <div>
          <label htmlFor="rng-max" className="block text-sm font-medium text-[#0F172A] mb-1">Maximum</label>
          <input id="rng-max" type="number" value={maxVal} onChange={(e) => setMaxVal(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm font-mono tabular-nums" />
        </div>
        <div>
          <label htmlFor="rng-cnt" className="block text-sm font-medium text-[#0F172A] mb-1">How Many (1–500)</label>
          <input id="rng-cnt" type="number" min="1" max="500" value={count} onChange={(e) => setCount(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm font-mono tabular-nums" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-sm text-[#475569]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} />
            Unique values
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={decimals} onChange={(e) => setDecimals(e.target.checked)} />
            Allow decimals
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={sortAsc} onChange={(e) => setSortAsc(e.target.checked)} />
            Sort ascending
          </label>
        </div>
        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Generate Numbers
        </button>
      </div>

      {result.status === 'error' && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Cryptographically Random Numbers</span>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(result.nums.join(', '));
                showToast('Numbers copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy All
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {result.nums.map((num, idx) => (
              <span key={idx} className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-sm font-mono font-semibold tabular-nums text-[#0F172A]">
                {num}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. Random Name Generator
 * ==========================================================================*/
const FIRST_NAMES = ['Aiden', 'Maya', 'Liam', 'Sophia', 'Noah', 'Priya', 'Lucas', 'Hannah', 'Mateo', 'Clara', 'Ethan', 'Zara', 'Owen', 'Elena', 'Julian', 'Nadia', 'Caleb', 'Amara', 'Leo', 'Freya', 'Daniel', 'Sienna', 'Victor', 'Chloe'];
const LAST_NAMES = ['Bennett', 'Patel', 'Morrison', 'Chen', 'Hayes', 'Rivera', 'Sullivan', 'Kim', 'Brooks', 'Nakamura', 'Foster', 'Alvarez', 'Mitchell', 'Okafor', 'Turner', 'Kowalski', 'Reed', 'Sharma', 'Wallace', 'Gallagher'];
const BRAND_PREFIX = ['Nova', 'Velo', 'Bright', 'Cinder', 'Clear', 'Pulse', 'Apex', 'Orbit', 'Mint', 'Atlas', 'Kite', 'Loom'];
const BRAND_SUFFIX = ['Works', 'Labs', 'Flow', 'Craft', 'Grid', 'Spark', 'Nest', 'Core', 'Forge', 'Stack', 'Studio', 'Wave'];

export function RandomNameGeneratorTool() {
  const { showToast } = useToast();
  const [category, setCategory] = useState<'full' | 'first' | 'brand' | 'username'>('full');
  const [count, setCount] = useState('10');
  const [seed, setSeed] = useState(0);

  const names = useMemo(() => {
    void seed;
    const n = Math.max(1, Math.min(50, parseInt(count, 10) || 10));
    const list: string[] = [];
    for (let i = 0; i < n; i++) {
      if (category === 'full') {
        list.push(`${FIRST_NAMES[cryptoRandInt(FIRST_NAMES.length)]} ${LAST_NAMES[cryptoRandInt(LAST_NAMES.length)]}`);
      } else if (category === 'first') {
        list.push(FIRST_NAMES[cryptoRandInt(FIRST_NAMES.length)]);
      } else if (category === 'brand') {
        list.push(`${BRAND_PREFIX[cryptoRandInt(BRAND_PREFIX.length)]}${BRAND_SUFFIX[cryptoRandInt(BRAND_SUFFIX.length)]}`);
      } else {
        const f = FIRST_NAMES[cryptoRandInt(FIRST_NAMES.length)].toLowerCase();
        const b = BRAND_PREFIX[cryptoRandInt(BRAND_PREFIX.length)].toLowerCase();
        list.push(`${f}_${b}${10 + cryptoRandInt(89)}`);
      }
    }
    return list;
  }, [category, count, seed]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="rn-cat" className="block text-xs font-medium text-[#64748B] mb-1">Name Style</label>
          <select id="rn-cat" value={category} onChange={(e) => setCategory(e.target.value as 'full' | 'first' | 'brand' | 'username')} className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#0F172A]">
            <option value="full">Full Personal Names</option>
            <option value="first">First Names Only</option>
            <option value="brand">Brand / Project Names</option>
            <option value="username">Usernames / Handles</option>
          </select>
        </div>
        <div>
          <label htmlFor="rn-cnt" className="block text-xs font-medium text-[#64748B] mb-1">Quantity (1–50)</label>
          <input id="rn-cnt" type="number" min="1" max="50" value={count} onChange={(e) => setCount(e.target.value)} className="w-24 rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
        </div>
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer">
          <RefreshCw className="w-4 h-4" /> Generate
        </button>
        <button type="button" onClick={() => copyTextToClipboard(names.join('\n')).then(() => showToast('Names copied.', 'success'))} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] text-sm font-semibold text-[#0F172A] cursor-pointer">
          <Copy className="w-4 h-4" /> Copy All
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {names.map((name, idx) => (
          <div key={idx} className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5">
            <span className="text-sm font-medium text-[#0F172A]">{name}</span>
            <button type="button" onClick={() => copyTextToClipboard(name).then(() => showToast(`Copied ${name}.`, 'success'))} className="text-xs font-semibold text-[#2563EB] cursor-pointer">
              Copy
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. Typing Speed Test
 * ==========================================================================*/
const TYPING_PASSAGES = [
  'Clear thinking leads to clear writing, and steady practice builds effortless speed on any keyboard. Focus on smooth accuracy first, keep your shoulders relaxed, and let rhythm carry each sentence forward without rushing.',
  'Modern web browsers can transform images, parse documents, and validate structured data directly on your own computer. Working locally keeps private files under your control while avoiding slow upload queues.',
  'Great tools feel quiet, predictable, and dependable from the very first click. When every button has a clear purpose and every layout respects your focus, routine digital chores finish in seconds.',
];

function getTypingTier(wpm: number, accuracy: number): { label: string; color: string; bg: string } {
  if (wpm >= 75 && accuracy >= 95) return { label: 'Elite Pro Typist', color: '#7C3AED', bg: '#F5F3FF' };
  if (wpm >= 55 && accuracy >= 92) return { label: 'Fast & Exam Ready', color: '#16A34A', bg: '#F0FDF4' };
  if (wpm >= 35 && accuracy >= 88) return { label: 'SSC / Office Qualified', color: '#2563EB', bg: '#EFF6FF' };
  return { label: 'Building Speed', color: '#D97706', bg: '#FFFBEB' };
}

async function renderTypingScoreCardBlob(opts: {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  totalChars: number;
  durationSec: number;
  candidateName: string;
}): Promise<Blob> {
  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  // Clean architectural light card background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#F8FAFC');
  bgGrad.addColorStop(1, '#EFF6FF');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer frame
  roundRect(36, 36, W - 72, H - 72, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DBEAFE';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top blue brand ribbon
  ctx.save();
  roundRect(36, 36, W - 72, 118, 28);
  ctx.clip();
  const topGrad = ctx.createLinearGradient(36, 36, W - 36, 154);
  topGrad.addColorStop(0, '#1D4ED8');
  topGrad.addColorStop(1, '#2563EB');
  ctx.fillStyle = topGrad;
  ctx.fillRect(36, 36, W - 72, 118);
  ctx.restore();

  // Header brand + badge
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px Manrope, Plus Jakarta Sans, sans-serif';
  ctx.fillText('Toolixoo Typing Speed Result', 76, 98);
  ctx.fillStyle = '#BFDBFE';
  ctx.font = '600 18px Plus Jakarta Sans, sans-serif';
  const dateLabel = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  ctx.fillText(
    opts.candidateName.trim()
      ? `${opts.candidateName.trim()}  •  ${opts.durationSec}s Test  •  ${dateLabel}`
      : `${opts.durationSec}s Live Typing Test  •  ${dateLabel}`,
    76,
    130
  );

  // Tier pill on top right
  const tier = getTypingTier(opts.wpm, opts.accuracy);
  ctx.font = '700 18px Plus Jakarta Sans, sans-serif';
  const tierW = ctx.measureText(tier.label).width + 44;
  roundRect(W - 76 - tierW, 72, tierW, 44, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = tier.color;
  ctx.textAlign = 'center';
  ctx.fillText(tier.label, W - 76 - tierW / 2, 100);
  ctx.textAlign = 'left';

  // Primary metric cards (WPM, Accuracy, Raw WPM, Characters)
  const cards = [
    { label: 'NET SPEED', value: `${opts.wpm} WPM`, sub: 'Verified words / min', accent: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' },
    { label: 'ACCURACY', value: `${opts.accuracy.toFixed(1)}%`, sub: `${opts.correctChars} / ${opts.totalChars} chars`, accent: '#16A34A', bg: '#F0FDF4', border: '#BBF7D0' },
    { label: 'RAW SPEED', value: `${opts.rawWpm} WPM`, sub: 'Gross keystrokes', accent: '#0F172A', bg: '#F8FAFC', border: '#E2E8F0' },
    { label: 'DURATION', value: `${opts.durationSec}s`, sub: 'Timed session', accent: '#475569', bg: '#F8FAFC', border: '#E2E8F0' },
  ];

  const cardGap = 22;
  const cardW = (W - 152 - cardGap * 3) / 4;
  cards.forEach((c, idx) => {
    const x = 76 + idx * (cardW + cardGap);
    const y = 200;
    const h = 215;
    roundRect(x, y, cardW, h, 20);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '700 15px Plus Jakarta Sans, sans-serif';
    ctx.fillText(c.label, x + 22, y + 42);

    ctx.fillStyle = c.accent;
    ctx.font = '800 44px JetBrains Mono, monospace';
    ctx.fillText(c.value, x + 22, y + 122);

    ctx.fillStyle = '#475569';
    ctx.font = '500 16px Plus Jakarta Sans, sans-serif';
    ctx.fillText(c.sub, x + 22, y + 178);
  });

  // SSC/Exam Benchmark bar
  roundRect(76, 448, W - 152, 86, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 18px Plus Jakarta Sans, sans-serif';
  const examNote =
    opts.wpm >= 35 && opts.accuracy >= 90
      ? 'Meets standard SSC CGL / CHSL English typing benchmark (35+ WPM)'
      : 'Keep practicing! Standard SSC CGL / CHSL English benchmark is 35 WPM at 90%+ accuracy';
  ctx.fillText(examNote, 102, 498);

  // Subtle footer URL branding
  ctx.fillStyle = '#64748B';
  ctx.font = '600 17px Plus Jakarta Sans, sans-serif';
  ctx.fillText('Test your typing speed free at', 76, 594);
  ctx.fillStyle = '#2563EB';
  ctx.font = '700 18px JetBrains Mono, monospace';
  ctx.fillText('toolixoo.com/typing-speed-test/', 326, 594);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 15px Plus Jakarta Sans, sans-serif';
  ctx.fillText('100% Browser-Local • Toolixoo', W - 76, 594);
  ctx.textAlign = 'left';

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate score card PNG'));
    }, 'image/png');
  });
}

export function TypingSpeedTestTool() {
  const { showToast } = useToast();
  const [duration, setDuration] = useState(60);
  const [passageIdx, setPassageIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(60);
  const [finished, setFinished] = useState(false);
  const [candidateName, setCandidateName] = useState('');
  const [exportingCard, setExportingCard] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const passage = TYPING_PASSAGES[passageIdx];

  useEffect(() => {
    if (!startedAt || finished) return;
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const left = Math.max(0, Math.ceil(duration - elapsed));
      setRemaining(left);
      if (left <= 0) setFinished(true);
    }, 200);
    return () => window.clearInterval(id);
  }, [startedAt, duration, finished]);

  const reset = (newDuration = duration, nextIdx = passageIdx) => {
    setDuration(newDuration);
    setPassageIdx(nextIdx);
    setTyped('');
    setStartedAt(null);
    setRemaining(newDuration);
    setFinished(false);
    inputRef.current?.focus();
  };

  const handleInput = (val: string) => {
    if (finished) return;
    if (!startedAt && val.length > 0) setStartedAt(Date.now());
    setTyped(val);
    if (val.length >= passage.length) setFinished(true);
  };

  const stats = useMemo(() => {
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === passage[i]) correct++;
    }
    const accuracy = typed.length > 0 ? (correct / typed.length) * 100 : 100;
    const elapsedSec = startedAt ? Math.max(1, finished && remaining === 0 ? duration : (Date.now() - startedAt) / 1000) : 0;
    const wpm = elapsedSec > 0 ? Math.round((correct / 5) / (elapsedSec / 60)) : 0;
    const rawWpm = elapsedSec > 0 ? Math.round((typed.length / 5) / (elapsedSec / 60)) : 0;
    return { correct, accuracy, wpm, rawWpm };
  }, [typed, passage, startedAt, finished, remaining, duration]);

  const tier = getTypingTier(stats.wpm, stats.accuracy);

  const buildShareText = () => {
    const who = candidateName.trim() ? ` (${candidateName.trim()})` : '';
    return [
      `⌨️ Typing Speed Result${who}`,
      `⚡ Speed: ${stats.wpm} WPM | 🎯 Accuracy: ${stats.accuracy.toFixed(1)}%`,
      `🏆 Level: ${tier.label} (${duration}s test)`,
      `Beat my speed free: https://toolixoo.com/typing-speed-test/`,
    ].join('\n');
  };

  const handleDownloadScoreCard = async () => {
    setExportingCard(true);
    try {
      const blob = await renderTypingScoreCardBlob({
        wpm: stats.wpm,
        rawWpm: stats.rawWpm,
        accuracy: stats.accuracy,
        correctChars: stats.correct,
        totalChars: typed.length,
        durationSec: duration,
        candidateName,
      });
      downloadBlob(blob, `toolixoo-typing-${stats.wpm}wpm.png`);
      showToast('Downloaded Typing Speed Score Card PNG');
    } catch {
      showToast('Could not generate score card', 'info');
    } finally {
      setExportingCard(false);
    }
  };

  const handleCopyResult = async () => {
    const ok = await copyTextToClipboard(buildShareText());
    if (ok) showToast('Typing result copied to clipboard');
  };

  const handleNativeShare = async () => {
    const text = buildShareText();
    try {
      const blob = await renderTypingScoreCardBlob({
        wpm: stats.wpm,
        rawWpm: stats.rawWpm,
        accuracy: stats.accuracy,
        correctChars: stats.correct,
        totalChars: typed.length,
        durationSec: duration,
        candidateName,
      });
      const file = new File([blob], `toolixoo-typing-${stats.wpm}wpm.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: `My Typing Speed: ${stats.wpm} WPM`, text, files: [file] });
        return;
      }
      if (navigator.share) {
        await navigator.share({
          title: `My Typing Speed: ${stats.wpm} WPM`,
          text,
          url: 'https://toolixoo.com/typing-speed-test/',
        });
        return;
      }
      await copyTextToClipboard(text);
      showToast('Result copied! Paste on WhatsApp or Telegram.');
    } catch {
      // user cancelled share dialog
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          {[30, 60, 120].map((sec) => (
            <button key={sec} type="button" onClick={() => reset(sec, passageIdx)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${duration === sec ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
              {sec}s
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => reset(duration, (passageIdx + 1) % TYPING_PASSAGES.length)} className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] cursor-pointer">
            Next Passage
          </button>
          <button type="button" onClick={() => reset(duration, passageIdx)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-xs font-semibold text-[#475569] cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" /> Restart
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
          <p className="text-xs font-semibold text-[#1D4ED8]">Speed (WPM)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">{stats.wpm}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-xs text-[#64748B]">Accuracy</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#16A34A]">{stats.accuracy.toFixed(1)}%</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-xs text-[#64748B]">Time Left</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">{remaining}s</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 font-mono text-base leading-relaxed select-none">
        {passage.split('').map((ch, idx) => {
          let cls = 'text-[#64748B]';
          if (idx < typed.length) {
            cls = typed[idx] === ch ? 'text-[#16A34A]' : 'text-[#DC2626] bg-[#FEE2E2] rounded';
          } else if (idx === typed.length && !finished) {
            cls = 'text-[#0F172A] underline decoration-[#2563EB] decoration-2';
          }
          return (
            <span key={idx} className={cls}>
              {ch}
            </span>
          );
        })}
      </div>

      <textarea
        ref={inputRef}
        rows={4}
        value={typed}
        onChange={(e) => handleInput(e.target.value)}
        disabled={finished}
        placeholder="Click here and start typing the passage above — the timer starts automatically on your first keystroke..."
        className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] disabled:bg-[#F8FAFC]"
      />

      {/* Shareable Typing Speed Score Card (appears as soon as user finishes OR types 20+ chars) */}
      {(finished || typed.length >= 25) && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                <Award className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">
                  {finished ? 'Test Complete — Share Your WPM Score Card!' : 'Live Score Card Ready'}
                </p>
                <p className="text-xs text-[#475569]">
                  {stats.wpm} WPM Net · {stats.rawWpm} WPM Raw · {stats.accuracy.toFixed(1)}% Accuracy ·{' '}
                  <strong style={{ color: tier.color }}>{tier.label}</strong>
                </p>
              </div>
            </div>

            <input
              type="text"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              placeholder="Optional: Your Name on Card"
              maxLength={40}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none sm:w-52"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadScoreCard}
              disabled={exportingCard}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {exportingCard ? 'Creating PNG...' : 'Download Score Card (PNG)'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(buildShareText())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#15803D] transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Share on WhatsApp
            </a>
            <button
              type="button"
              onClick={handleNativeShare}
              className="btn-secondary px-3.5 py-2 text-xs"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share Card
            </button>
            <button
              type="button"
              onClick={handleCopyResult}
              className="btn-secondary px-3.5 py-2 text-xs"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Score
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

