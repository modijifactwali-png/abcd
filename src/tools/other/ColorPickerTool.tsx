import { useMemo, useState } from 'react';
import { Copy, Shuffle, Trash2 } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

function normalizeHex(raw: string): string | null {
  let clean = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return `#${clean.toUpperCase()}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function relativeLuminance(r: number, g: number, b: number): number {
  const [rl, gl, bl] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

function contrastRatio(lum1: number, lum2: number): number {
  const bright = Math.max(lum1, lum2);
  const dark = Math.min(lum1, lum2);
  return (bright + 0.05) / (dark + 0.05);
}

export function ColorPickerTool() {
  const { showToast } = useToast();
  const [hex, setHex] = useState<string>('#2563EB');
  const [hexDraft, setHexDraft] = useState<string>('#2563EB');
  const [history, setHistory] = useState<string[]>([
    '#2563EB',
    '#0F172A',
    '#16A34A',
    '#DC2626',
    '#D97706',
  ]);

  const rgb = useMemo(() => hexToRgb(hex), [hex]);
  const hsl = useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb]);

  const rgbString = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  const hslString = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

  const contrastStats = useMemo(() => {
    const lum = relativeLuminance(rgb.r, rgb.g, rgb.b);
    const onWhite = contrastRatio(lum, 1);
    const onNavy = contrastRatio(lum, relativeLuminance(15, 23, 42));
    return { onWhite, onNavy };
  }, [rgb]);

  const shades = useMemo(() => {
    return [90, 75, 60, 48, 36, 24].map((lightness) => hslToHex(hsl.h, hsl.s, lightness));
  }, [hsl.h, hsl.s]);

  const pushColor = (nextHex: string) => {
    setHex(nextHex);
    setHexDraft(nextHex);
    setHistory((prev) => {
      const filtered = prev.filter((c) => c !== nextHex);
      return [nextHex, ...filtered].slice(0, 16);
    });
  };

  const handleHexInput = (val: string) => {
    setHexDraft(val);
    const valid = normalizeHex(val);
    if (valid) {
      setHex(valid);
    }
  };

  const handleHexBlur = () => {
    const valid = normalizeHex(hexDraft);
    if (valid) {
      pushColor(valid);
    } else {
      setHexDraft(hex);
    }
  };

  const handleRandomColor = () => {
    const buf = new Uint8Array(3);
    window.crypto.getRandomValues(buf);
    const next = rgbToHex(buf[0], buf[1], buf[2]);
    pushColor(next);
  };

  const handleCopy = async (label: string, value: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) showToast(`Copied ${label}: ${value}`);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Preview Swatch & Picker */}
        <div className="space-y-4 lg:col-span-5">
          <div
            className="flex h-48 flex-col justify-between rounded-xl border border-slate-200 p-5 shadow-xs transition-colors"
            style={{ backgroundColor: hex }}
          >
            <div className="flex items-center justify-between">
              <span
                className="rounded-md bg-white/90 px-2.5 py-1 font-mono text-xs font-bold text-[#0F172A]"
              >
                {hex}
              </span>
              <button
                type="button"
                onClick={handleRandomColor}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-white cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Random
              </button>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-white drop-shadow-xs">
                White: {contrastStats.onWhite.toFixed(2)}:1
              </span>
              <span className="text-[#0F172A] bg-white/80 rounded px-1.5 py-0.5">
                Dark: {contrastStats.onNavy.toFixed(2)}:1
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <label htmlFor="native-color" className="text-xs font-semibold text-[#0F172A] shrink-0">
              Pick Color
            </label>
            <input
              id="native-color"
              type="color"
              value={hex}
              onChange={(e) => pushColor(e.target.value.toUpperCase())}
              className="h-9 w-14 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
            />
            <input
              type="text"
              aria-label="HEX color code"
              value={hexDraft}
              onChange={(e) => handleHexInput(e.target.value)}
              onBlur={handleHexBlur}
              maxLength={7}
              className="input-field py-1.5 font-mono text-sm uppercase"
            />
          </div>
        </div>

        {/* Copyable Values & HSL Sliders */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: 'HEX', value: hex },
              { label: 'RGB', value: rgbString },
              { label: 'HSL', value: hslString },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
              >
                <span className="text-[11px] font-semibold text-[#64748B]">{item.label}</span>
                <p className="mt-1 font-mono text-xs font-bold text-[#0F172A] break-all">
                  {item.value}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy(item.label, item.value)}
                  className="btn-secondary mt-3 w-full py-1.5 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy {item.label}
                </button>
              </div>
            ))}
          </div>

          {/* Interactive HSL fine tuning */}
          <div className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-[#0F172A]">Fine-Tune HSL</p>
            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="hsl-h" className="text-[#475569]">Hue</label>
                <span className="font-mono tabular-nums text-[#0F172A]">{hsl.h}°</span>
              </div>
              <input
                id="hsl-h"
                type="range"
                min={0}
                max={360}
                value={hsl.h}
                onChange={(e) => {
                  const next = hslToHex(Number(e.target.value), hsl.s, hsl.l);
                  setHex(next);
                  setHexDraft(next);
                }}
                onMouseUp={() => pushColor(hex)}
                onTouchEnd={() => pushColor(hex)}
                className="mt-1 w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="hsl-s" className="text-[#475569]">Saturation</label>
                <span className="font-mono tabular-nums text-[#0F172A]">{hsl.s}%</span>
              </div>
              <input
                id="hsl-s"
                type="range"
                min={0}
                max={100}
                value={hsl.s}
                onChange={(e) => {
                  const next = hslToHex(hsl.h, Number(e.target.value), hsl.l);
                  setHex(next);
                  setHexDraft(next);
                }}
                onMouseUp={() => pushColor(hex)}
                onTouchEnd={() => pushColor(hex)}
                className="mt-1 w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="hsl-l" className="text-[#475569]">Lightness</label>
                <span className="font-mono tabular-nums text-[#0F172A]">{hsl.l}%</span>
              </div>
              <input
                id="hsl-l"
                type="range"
                min={0}
                max={100}
                value={hsl.l}
                onChange={(e) => {
                  const next = hslToHex(hsl.h, hsl.s, Number(e.target.value));
                  setHex(next);
                  setHexDraft(next);
                }}
                onMouseUp={() => pushColor(hex)}
                onTouchEnd={() => pushColor(hex)}
                className="mt-1 w-full accent-[#2563EB]"
              />
            </div>
          </div>

          {/* Tints & Shades */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#475569]">Tints &amp; Shades</p>
            <div className="grid grid-cols-6 gap-2">
              {shades.map((shade) => (
                <button
                  key={shade}
                  type="button"
                  onClick={() => pushColor(shade)}
                  title={`Select ${shade}`}
                  className="group flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className="h-9 w-full rounded-md border border-slate-200 transition-transform group-hover:scale-105"
                    style={{ backgroundColor: shade }}
                  />
                  <span className="font-mono text-[10px] text-[#64748B]">{shade}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Color History */}
      <div className="border-t border-slate-200 pt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <p className="text-xs font-semibold text-[#0F172A]">
            Recent Color History ({history.length})
          </p>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#DC2626] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear History
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="text-xs text-[#64748B]">Picked colors will appear here for quick reuse.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {history.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => pushColor(swatch)}
                className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-mono transition-colors cursor-pointer ${
                  swatch === hex
                    ? 'border-[#2563EB] bg-blue-50/50 text-[#0F172A]'
                    : 'border-slate-200 bg-white text-[#475569] hover:border-slate-300'
                }`}
              >
                <span
                  className="h-4 w-4 rounded border border-slate-300 shrink-0"
                  style={{ backgroundColor: swatch }}
                />
                {swatch}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
