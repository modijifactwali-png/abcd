import React, { useMemo, useState } from 'react';
import { CheckCircle2, Copy, Download, AlertCircle } from 'lucide-react';
import { copyTextToClipboard, downloadBlob, formatBytes } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 1. JSON Validator
 * ==========================================================================*/
function inspectJsonStats(val: unknown, depth = 1): { keys: number; arrays: number; maxDepth: number } {
  if (Array.isArray(val)) {
    let keys = 0;
    let arrays = 1;
    let maxDepth = depth;
    for (const item of val) {
      const sub = inspectJsonStats(item, depth + 1);
      keys += sub.keys;
      arrays += sub.arrays;
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth;
    }
    return { keys, arrays, maxDepth };
  }
  if (val !== null && typeof val === 'object') {
    const entries = Object.values(val as Record<string, unknown>);
    let keys = entries.length;
    let arrays = 0;
    let maxDepth = depth;
    for (const v of entries) {
      const sub = inspectJsonStats(v, depth + 1);
      keys += sub.keys;
      arrays += sub.arrays;
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth;
    }
    return { keys, arrays, maxDepth };
  }
  return { keys: 0, arrays: 0, maxDepth: depth };
}

export function JsonValidatorTool() {
  const [input, setInput] = useState('{\n  "platform": "Toolixoo",\n  "localOnly": true,\n  "categories": ["image", "pdf", "developer"],\n  "version": 2\n}');

  const result = useMemo(() => {
    if (!input.trim()) return { status: 'empty' as const };
    try {
      const parsed: unknown = JSON.parse(input);
      const stats = inspectJsonStats(parsed);
      const rootType = Array.isArray(parsed) ? 'Array' : parsed === null ? 'Null' : typeof parsed;
      const byteSize = new TextEncoder().encode(input).length;
      return { status: 'ok' as const, rootType, byteSize, ...stats };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
      const posMatch = message.match(/position\s+(\d+)/i);
      let location = '';
      if (posMatch) {
        const idx = parseInt(posMatch[1], 10);
        const before = input.slice(0, idx);
        const lines = before.split('\n');
        location = `Line ${lines.length}, Column ${lines[lines.length - 1].length + 1}`;
      }
      return { status: 'error' as const, message, location };
    }
  }, [input]);

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="jv-in" className="block text-sm font-medium text-[#0F172A] mb-1.5">JSON Input</label>
        <textarea
          id="jv-in"
          rows={11}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          placeholder="Paste JSON here to validate against RFC 8259..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>

      {result.status === 'ok' && (
        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 space-y-3">
          <div className="flex items-center gap-2 text-[#166534] font-semibold text-sm">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            Valid JSON (RFC 8259 compliant)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono">
            <div className="rounded-lg bg-[#FFFFFF] border border-[#DCFCE7] p-2.5">
              <span className="text-[#64748B] block font-sans">Root Type</span>
              <span className="font-semibold text-[#0F172A] capitalize">{result.rootType}</span>
            </div>
            <div className="rounded-lg bg-[#FFFFFF] border border-[#DCFCE7] p-2.5">
              <span className="text-[#64748B] block font-sans">Object Keys</span>
              <span className="font-semibold text-[#0F172A]">{result.keys}</span>
            </div>
            <div className="rounded-lg bg-[#FFFFFF] border border-[#DCFCE7] p-2.5">
              <span className="text-[#64748B] block font-sans">Arrays</span>
              <span className="font-semibold text-[#0F172A]">{result.arrays}</span>
            </div>
            <div className="rounded-lg bg-[#FFFFFF] border border-[#DCFCE7] p-2.5">
              <span className="text-[#64748B] block font-sans">Max Depth</span>
              <span className="font-semibold text-[#0F172A]">{result.maxDepth}</span>
            </div>
            <div className="rounded-lg bg-[#FFFFFF] border border-[#DCFCE7] p-2.5">
              <span className="text-[#64748B] block font-sans">Size</span>
              <span className="font-semibold text-[#0F172A]">{formatBytes(result.byteSize)}</span>
            </div>
          </div>
        </div>
      )}

      {result.status === 'error' && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-1">
          <div className="flex items-center gap-2 text-[#DC2626] font-semibold text-sm">
            <AlertCircle className="w-5 h-5" />
            Invalid JSON {result.location ? `(${result.location})` : ''}
          </div>
          <p className="text-xs font-mono text-[#991B1B]">{result.message}</p>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. JSON Minifier
 * ==========================================================================*/
export function JsonMinifierTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('{\n  "name": "Toolixoo",\n  "features": [\n    "fast",\n    "private",\n    "free"\n  ],\n  "active": true\n}');

  const result = useMemo(() => {
    if (!input.trim()) return { status: 'empty' as const };
    try {
      const minified = JSON.stringify(JSON.parse(input));
      const origBytes = new TextEncoder().encode(input).length;
      const minBytes = new TextEncoder().encode(minified).length;
      const savedPct = origBytes > 0 ? Math.max(0, ((origBytes - minBytes) / origBytes) * 100) : 0;
      return { status: 'ok' as const, minified, origBytes, minBytes, savedPct };
    } catch (err) {
      return { status: 'error' as const, error: err instanceof Error ? err.message : 'Invalid JSON' };
    }
  }, [input]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="jm-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Formatted JSON</label>
          <textarea id="jm-in" rows={10} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="jm-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Minified JSON</label>
            {result.status === 'ok' && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(result.minified);
                    showToast('Minified JSON copied.', 'success');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => downloadBlob(new Blob([result.minified], { type: 'application/json' }), 'minified.json')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  .json
                </button>
              </div>
            )}
          </div>
          <textarea
            id="jm-out"
            rows={10}
            readOnly
            value={result.status === 'ok' ? result.minified : ''}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A] break-all"
          />
        </div>
      </div>

      {result.status === 'error' && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626] font-mono">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="flex flex-wrap gap-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs font-mono">
          <span>Original: <strong className="text-[#0F172A]">{formatBytes(result.origBytes)}</strong></span>
          <span>Minified: <strong className="text-[#0F172A]">{formatBytes(result.minBytes)}</strong></span>
          <span>Saved: <strong className="text-[#16A34A]">{result.savedPct.toFixed(1)}%</strong></span>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. HTML Formatter
 * ==========================================================================*/
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

function formatHtml(raw: string, indentSize: number): string {
  const tokens = raw
    .replace(/>\s+</g, '><')
    .trim()
    .split(/(<[^>]+>)/g)
    .filter((t) => t.trim().length > 0);
  const unit = ' '.repeat(indentSize);
  let level = 0;
  const lines: string[] = [];

  for (const tok of tokens) {
    const trimmed = tok.trim();
    if (/^<\/[^>]+>$/.test(trimmed)) {
      level = Math.max(0, level - 1);
      lines.push(`${unit.repeat(level)}${trimmed}`);
    } else if (/^<!/.test(trimmed) || /^<\?/.test(trimmed) || /\/>$/.test(trimmed)) {
      lines.push(`${unit.repeat(level)}${trimmed}`);
    } else if (/^<([a-zA-Z0-9-]+)/.test(trimmed)) {
      const tagName = (trimmed.match(/^<([a-zA-Z0-9-]+)/)?.[1] || '').toLowerCase();
      lines.push(`${unit.repeat(level)}${trimmed}`);
      if (!VOID_TAGS.has(tagName)) level += 1;
    } else {
      lines.push(`${unit.repeat(level)}${trimmed}`);
    }
  }
  return lines.join('\n');
}

export function HtmlFormatterTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('<section class="card"><h2>Hello World</h2><p>Clean <strong>HTML</strong> formatting in your browser.</p><img src="hero.png" alt="Hero"></section>');
  const [indent, setIndent] = useState(2);
  const [mode, setMode] = useState<'beautify' | 'minify'>('beautify');

  const output = useMemo(() => {
    if (!input.trim()) return '';
    if (mode === 'minify') {
      return input.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    }
    return formatHtml(input, indent);
  }, [input, indent, mode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          <button type="button" onClick={() => setMode('beautify')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'beautify' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Beautify</button>
          <button type="button" onClick={() => setMode('minify')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'minify' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Minify</button>
        </div>
        {mode === 'beautify' && (
          <select aria-label="Indentation size" value={indent} onChange={(e) => setIndent(Number(e.target.value))} className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#0F172A]">
            <option value={2}>2 Spaces</option>
            <option value={4}>4 Spaces</option>
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="hf-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">HTML Input</label>
          <textarea id="hf-in" rows={11} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="hf-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Formatted HTML</label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(output);
                showToast('HTML copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea id="hf-out" rows={11} readOnly value={output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. CSS Formatter
 * ==========================================================================*/
function formatCss(raw: string, indentSize: number): string {
  const unit = ' '.repeat(indentSize);
  let out = '';
  let level = 0;
  let inString: string | null = null;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      out += ch;
      if (ch === inString && raw[i - 1] !== '\\') inString = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      out += ch;
      continue;
    }
    if (ch === '{') {
      out = out.trimEnd() + ' {\n';
      level++;
      out += unit.repeat(level);
    } else if (ch === '}') {
      level = Math.max(0, level - 1);
      out = out.trimEnd() + '\n' + unit.repeat(level) + '}\n\n' + unit.repeat(level);
    } else if (ch === ';') {
      out = out.trimEnd() + ';\n' + unit.repeat(level);
    } else if (/\s/.test(ch)) {
      if (out.length > 0 && !/[\s{;:]$/.test(out)) out += ' ';
    } else {
      out += ch;
    }
  }
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

function minifyCss(raw: string): string {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~+])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export function CssFormatterTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;}.card h2{color:#0f172a;font-size:1.25rem;margin-bottom:8px;}');
  const [mode, setMode] = useState<'beautify' | 'minify'>('beautify');
  const [indent, setIndent] = useState(2);

  const output = useMemo(() => {
    if (!input.trim()) return '';
    return mode === 'beautify' ? formatCss(input, indent) : minifyCss(input);
  }, [input, mode, indent]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          <button type="button" onClick={() => setMode('beautify')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'beautify' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Beautify</button>
          <button type="button" onClick={() => setMode('minify')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'minify' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Minify</button>
        </div>
        {mode === 'beautify' && (
          <select aria-label="Indentation size" value={indent} onChange={(e) => setIndent(Number(e.target.value))} className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#0F172A]">
            <option value={2}>2 Spaces</option>
            <option value={4}>4 Spaces</option>
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="cf-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">CSS Input</label>
          <textarea id="cf-in" rows={11} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="cf-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">CSS Output</label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(output);
                showToast('CSS copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea id="cf-out" rows={11} readOnly value={output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. JavaScript Minifier (Safe Comment & Whitespace Lexer)
 * ==========================================================================*/
function minifyJs(code: string): string {
  let out = '';
  let i = 0;
  const len = code.length;
  let lastNonSpace = '';

  const isIdent = (c: string) => /[A-Za-z0-9_$]/.test(c);

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1] || '';

    // Strings & template literals
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      out += ch;
      i++;
      while (i < len) {
        const c = code[i];
        out += c;
        if (c === '\\' && i + 1 < len) {
          out += code[i + 1];
          i += 2;
          continue;
        }
        i++;
        if (c === quote) break;
      }
      lastNonSpace = quote;
      continue;
    }

    // Single-line comments
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && code[i] !== '\n') i++;
      continue;
    }

    // Multi-line comments
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    // Whitespace
    if (/\s/.test(ch)) {
      let hadNewline = ch === '\n';
      while (i < len && /\s/.test(code[i])) {
        if (code[i] === '\n') hadNewline = true;
        i++;
      }
      const upcoming = code[i] || '';
      if (!upcoming || !lastNonSpace) continue;
      if (isIdent(lastNonSpace) && isIdent(upcoming)) {
        out += ' ';
      } else if (hadNewline && (lastNonSpace === ')' || lastNonSpace === ']' || lastNonSpace === '"' || lastNonSpace === "'" || lastNonSpace === '`' || isIdent(lastNonSpace)) && (isIdent(upcoming) || upcoming === '(' || upcoming === '[')) {
        out += '\n';
      } else if ((lastNonSpace === '+' && upcoming === '+') || (lastNonSpace === '-' && upcoming === '-')) {
        out += ' ';
      }
      continue;
    }

    out += ch;
    lastNonSpace = ch;
    i++;
  }
  return out.trim();
}

export function JsMinifierTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('// Calculate discounted total\nfunction calcTotal(price, discountPct) {\n  const saved = price * (discountPct / 100);\n  /* Return final rounded amount */\n  return Number((price - saved).toFixed(2));\n}\n\nconsole.log("Total:", calcTotal(120, 15));');

  const result = useMemo(() => {
    const minified = minifyJs(input);
    const origBytes = new TextEncoder().encode(input).length;
    const minBytes = new TextEncoder().encode(minified).length;
    const savedPct = origBytes > 0 ? Math.max(0, ((origBytes - minBytes) / origBytes) * 100) : 0;
    return { minified, origBytes, minBytes, savedPct };
  }, [input]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="jsm-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">JavaScript Source</label>
          <textarea id="jsm-in" rows={11} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="jsm-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Minified JavaScript</label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(result.minified);
                showToast('Minified JavaScript copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea id="jsm-out" rows={11} readOnly value={result.minified} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A] break-all" />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs font-mono">
        <span>Original: <strong className="text-[#0F172A]">{formatBytes(result.origBytes)}</strong></span>
        <span>Minified: <strong className="text-[#0F172A]">{formatBytes(result.minBytes)}</strong></span>
        <span>Saved: <strong className="text-[#16A34A]">{result.savedPct.toFixed(1)}%</strong></span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. HTML Entity Encoder / Decoder
 * ==========================================================================*/
const NAMED_DECODE_MAP: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0',
  copy: '©',
  reg: '®',
  trade: '™',
  mdash: '—',
  ndash: '–',
  euro: '€',
  pound: '£',
};

function encodeEntities(str: string, encodeNonAscii: boolean): string {
  let out = '';
  for (const ch of str) {
    if (ch === '&') out += '&amp;';
    else if (ch === '<') out += '&lt;';
    else if (ch === '>') out += '&gt;';
    else if (ch === '"') out += '&quot;';
    else if (ch === "'") out += '&#39;';
    else if (encodeNonAscii && (ch.codePointAt(0) ?? 0) > 127) {
      out += `&#${ch.codePointAt(0)};`;
    } else {
      out += ch;
    }
  }
  return out;
}

function decodeEntities(str: string): string {
  return str.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const cp = parseInt(body.slice(2), 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    if (body.startsWith('#')) {
      const cp = parseInt(body.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    return NAMED_DECODE_MAP[body.toLowerCase()] ?? full;
  });
}

export function HtmlEntityEncoderTool() {
  const { showToast } = useToast();
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [encodeNonAscii, setEncodeNonAscii] = useState(false);
  const [input, setInput] = useState('<div class="note">5 < 10 & "Quotes" © 2026</div>');

  const output = useMemo(() => {
    return mode === 'encode' ? encodeEntities(input, encodeNonAscii) : decodeEntities(input);
  }, [input, mode, encodeNonAscii]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          <button type="button" onClick={() => setMode('encode')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'encode' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Encode Entities</button>
          <button type="button" onClick={() => setMode('decode')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'decode' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Decode Entities</button>
        </div>
        {mode === 'encode' && (
          <label className="inline-flex items-center gap-2 text-sm text-[#475569] cursor-pointer">
            <input type="checkbox" checked={encodeNonAscii} onChange={(e) => setEncodeNonAscii(e.target.checked)} />
            Encode non-ASCII symbols (©, €, emojis)
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="he-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Input</label>
          <textarea id="he-in" rows={8} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="he-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Output</label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(output);
                showToast('Result copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea id="he-out" rows={8} readOnly value={output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]" />
        </div>
      </div>
    </div>
  );
}
