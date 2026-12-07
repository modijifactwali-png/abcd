import React, { useMemo, useState } from 'react';
import { AlertTriangle, Copy, Download, RotateCcw } from 'lucide-react';
import { copyTextToClipboard, downloadBlob } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 1. Character Counter
 * ==========================================================================*/
const CHAR_LIMITS = [
  { label: 'Meta Title (SEO)', max: 60 },
  { label: 'Meta Description (SEO)', max: 160 },
  { label: 'X / Twitter Post', max: 280 },
  { label: 'SMS Single Segment', max: 160 },
  { label: 'Instagram Bio', max: 150 },
  { label: 'YouTube Title', max: 100 },
];

export function CharacterCounterTool() {
  const { showToast } = useToast();
  const [text, setText] = useState('');

  const stats = useMemo(() => {
    const withSpaces = text.length;
    const withoutSpaces = text.replace(/\s/g, '').length;
    const letters = (text.match(/[a-zA-Z]/g) || []).length;
    const digits = (text.match(/[0-9]/g) || []).length;
    const punctuation = (text.match(/[.,!?;:'"()[\]{}\-—/\\]/g) || []).length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const utf8Bytes = new TextEncoder().encode(text).length;
    return { withSpaces, withoutSpaces, letters, digits, punctuation, words, lines, utf8Bytes };
  }, [text]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Characters</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{stats.withSpaces.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Without Spaces</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{stats.withoutSpaces.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Words</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{stats.words.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">UTF-8 Bytes</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{stats.utf8Bytes.toLocaleString()}</p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="cc-input" className="text-sm font-medium text-[#0F172A]">Enter or paste text</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(text);
                showToast('Text copied.', 'success');
              }}
              disabled={!text}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] disabled:opacity-40 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
            <button
              type="button"
              onClick={() => setText('')}
              disabled={!text}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>
        <textarea
          id="cc-input"
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing or paste text here to inspect exact character counts and platform limits..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 flex justify-between">
          <span className="text-[#64748B]">Letters</span>
          <span className="font-mono font-semibold text-[#0F172A]">{stats.letters}</span>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 flex justify-between">
          <span className="text-[#64748B]">Digits</span>
          <span className="font-mono font-semibold text-[#0F172A]">{stats.digits}</span>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 flex justify-between">
          <span className="text-[#64748B]">Punctuation</span>
          <span className="font-mono font-semibold text-[#0F172A]">{stats.punctuation}</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Common Character Limits</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CHAR_LIMITS.map((lim) => {
            const pct = Math.min(100, (stats.withSpaces / lim.max) * 100);
            const over = stats.withSpaces > lim.max;
            return (
              <div key={lim.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#0F172A]">{lim.label}</span>
                  <span className={`font-mono tabular-nums ${over ? 'text-[#DC2626] font-semibold' : 'text-[#64748B]'}`}>
                    {stats.withSpaces} / {lim.max}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div className={`h-full transition-all ${over ? 'bg-[#DC2626]' : 'bg-[#2563EB]'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Remove Duplicate Lines
 * ==========================================================================*/
export function RemoveDuplicateLinesTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('Apple\nBanana\napple\nOrange\nBanana\nGrape');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [trimLines, setTrimLines] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [sortOrder, setSortOrder] = useState<'original' | 'asc' | 'desc'>('original');

  const result = useMemo(() => {
    const rawLines = input ? input.split(/\r?\n/) : [];
    const seen = new Set<string>();
    const kept: string[] = [];
    for (const rawLine of rawLines) {
      const processed = trimLines ? rawLine.trim() : rawLine;
      if (removeEmpty && processed.trim() === '') continue;
      const key = caseSensitive ? processed : processed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        kept.push(processed);
      }
    }
    if (sortOrder === 'asc') {
      kept.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: caseSensitive ? 'variant' : 'base' }));
    } else if (sortOrder === 'desc') {
      kept.sort((a, b) => b.localeCompare(a, undefined, { sensitivity: caseSensitive ? 'variant' : 'base' }));
    }
    return {
      output: kept.join('\n'),
      originalCount: rawLines.length,
      uniqueCount: kept.length,
      removedCount: Math.max(0, rawLines.length - kept.length),
    };
  }, [input, caseSensitive, trimLines, removeEmpty, sortOrder]);

  const handleDownload = () => {
    if (!result.output) return;
    const blob = new Blob([result.output], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'unique-lines.txt');
    showToast('Downloaded unique-lines.txt', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Live summary metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Original Lines</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
            {result.originalCount.toLocaleString('en-US')}
          </p>
        </div>
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">Unique Kept</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
            {result.uniqueCount.toLocaleString('en-US')}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Duplicates Removed</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-[#16A34A] tabular-nums">
            {result.removedCount.toLocaleString('en-US')}
          </p>
        </div>
      </div>

      {/* Options bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#334155]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="accent-[#2563EB]" />
            Case-sensitive
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={trimLines} onChange={(e) => setTrimLines(e.target.checked)} className="accent-[#2563EB]" />
            Trim spaces
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={removeEmpty} onChange={(e) => setRemoveEmpty(e.target.checked)} className="accent-[#2563EB]" />
            Remove blank lines
          </label>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Output order">
          {(
            [
              { id: 'original', label: 'Original Order' },
              { id: 'asc', label: 'Sort A → Z' },
              { id: 'desc', label: 'Sort Z → A' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortOrder(opt.id)}
              aria-pressed={sortOrder === opt.id}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                sortOrder === opt.id ? 'bg-[#2563EB] text-white' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {result.originalCount > 50_000 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            Large list detected ({result.originalCount.toLocaleString('en-US')} lines). Deduplication runs locally in memory and may take a second when sorting.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="rdl-in" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Input Lines ({result.originalCount.toLocaleString('en-US')})
            </label>
            <button
              type="button"
              onClick={() => setInput('')}
              disabled={!input}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
          <textarea
            id="rdl-in"
            rows={10}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste one item per line (emails, keywords, URLs, logs)..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <label htmlFor="rdl-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Unique Lines ({result.uniqueCount.toLocaleString('en-US')} kept)
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.output}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] hover:text-[#0F172A] disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                .txt
              </button>
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(result.output);
                  showToast('Deduplicated lines copied.', 'success');
                }}
                disabled={!result.output}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] disabled:opacity-40 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Output
              </button>
            </div>
          </div>
          <textarea
            id="rdl-out"
            rows={10}
            readOnly
            value={result.output}
            placeholder="Deduplicated output appears live here..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Remove Extra Spaces
 * ==========================================================================*/
export function RemoveExtraSpacesTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('   This   text    has    too   many    spaces.   \n\n\n   And   extra   blank   lines!   ');
  const [collapseSpaces, setCollapseSpaces] = useState(true);
  const [trimEachLine, setTrimEachLine] = useState(true);
  const [removeBlankLines, setRemoveBlankLines] = useState(true);
  const [replaceTabs, setReplaceTabs] = useState(true);

  const cleaned = useMemo(() => {
    let out = input;
    if (replaceTabs) out = out.replace(/\t+/g, ' ');
    let lines = out.split(/\r?\n/);
    if (trimEachLine) lines = lines.map((l) => l.trim());
    if (collapseSpaces) lines = lines.map((l) => l.replace(/ {2,}/g, ' '));
    if (removeBlankLines) lines = lines.filter((l) => l.trim().length > 0);
    return lines.join('\n');
  }, [input, collapseSpaces, trimEachLine, removeBlankLines, replaceTabs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-4 text-sm text-[#475569]">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={collapseSpaces} onChange={(e) => setCollapseSpaces(e.target.checked)} />
          Collapse multiple spaces
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={trimEachLine} onChange={(e) => setTrimEachLine(e.target.checked)} />
          Trim leading & trailing spaces
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={removeBlankLines} onChange={(e) => setRemoveBlankLines(e.target.checked)} />
          Remove empty lines
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={replaceTabs} onChange={(e) => setReplaceTabs(e.target.checked)} />
          Convert tabs to spaces
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="res-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
            Original ({input.length} chars)
          </label>
          <textarea
            id="res-in"
            rows={9}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="res-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Cleaned ({cleaned.length} chars · {Math.max(0, input.length - cleaned.length)} removed)
            </label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(cleaned);
                showToast('Cleaned text copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea
            id="res-out"
            rows={9}
            readOnly
            value={cleaned}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. Text Sorter
 * ==========================================================================*/
type SortMode = 'az' | 'za' | 'num-asc' | 'num-desc' | 'len-asc' | 'len-desc' | 'reverse' | 'shuffle';

export function TextSorterTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('Zebra\nApple\nMango\nBanana\nCherry');
  const [mode, setMode] = useState<SortMode>('az');
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const sorted = useMemo(() => {
    void shuffleSeed;
    const lines = input.split(/\r?\n/).filter((l) => l.length > 0);
    const copy = [...lines];
    if (mode === 'az') copy.sort((a, b) => a.localeCompare(b));
    else if (mode === 'za') copy.sort((a, b) => b.localeCompare(a));
    else if (mode === 'num-asc') copy.sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0));
    else if (mode === 'num-desc') copy.sort((a, b) => (parseFloat(b) || 0) - (parseFloat(a) || 0));
    else if (mode === 'len-asc') copy.sort((a, b) => a.length - b.length || a.localeCompare(b));
    else if (mode === 'len-desc') copy.sort((a, b) => b.length - a.length || a.localeCompare(b));
    else if (mode === 'reverse') copy.reverse();
    else if (mode === 'shuffle') {
      const rand = new Uint32Array(copy.length);
      crypto.getRandomValues(rand);
      for (let i = copy.length - 1; i > 0; i--) {
        const j = rand[i] % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
    }
    return copy.join('\n');
  }, [input, mode, shuffleSeed]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {([
          ['az', 'A → Z'],
          ['za', 'Z → A'],
          ['num-asc', 'Numeric ↑'],
          ['num-desc', 'Numeric ↓'],
          ['len-asc', 'Shortest First'],
          ['len-desc', 'Longest First'],
          ['reverse', 'Reverse Order'],
          ['shuffle', 'Random Shuffle'],
        ] as [SortMode, string][]).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMode(id);
              if (id === 'shuffle') setShuffleSeed((s) => s + 1);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === id ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:bg-[#F8FAFC]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ts-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Input Lines</label>
          <textarea id="ts-in" rows={10} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="ts-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Sorted Result</label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(sorted);
                showToast('Sorted list copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea id="ts-out" rows={10} readOnly value={sorted} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. Reverse Text Generator
 * ==========================================================================*/
type ReverseMode = 'chars' | 'words' | 'each-word' | 'lines';

export function ReverseTextTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('Hello World!\nToolixoo runs directly in your browser.');
  const [mode, setMode] = useState<ReverseMode>('chars');

  const output = useMemo(() => {
    if (mode === 'chars') return Array.from(input).reverse().join('');
    if (mode === 'words') {
      return input
        .split(/\r?\n/)
        .map((line) => line.split(/(\s+)/).reverse().join(''))
        .join('\n');
    }
    if (mode === 'each-word') {
      return input
        .split(/\r?\n/)
        .map((line) =>
          line
            .split(/(\s+)/)
            .map((part) => (/^\s+$/.test(part) ? part : Array.from(part).reverse().join('')))
            .join('')
        )
        .join('\n');
    }
    return input.split(/\r?\n/).reverse().join('\n');
  }, [input, mode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {([
          ['chars', 'Reverse Characters'],
          ['words', 'Reverse Word Order'],
          ['each-word', 'Reverse Each Word'],
          ['lines', 'Reverse Line Order'],
        ] as [ReverseMode, string][]).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === id ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="rt-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Input Text</label>
          <textarea id="rt-in" rows={8} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="rt-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Reversed Output</label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(output);
                showToast('Reversed text copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea id="rt-out" rows={8} readOnly value={output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#0F172A]" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. Find and Replace
 * ==========================================================================*/
export function FindAndReplaceTool() {
  const { showToast } = useToast();
  const [text, setText] = useState('The quick brown fox jumps over the lazy dog. The fox was very quick.');
  const [findStr, setFindStr] = useState('fox');
  const [replaceStr, setReplaceStr] = useState('wolf');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);

  const result = useMemo(() => {
    if (!findStr) return { status: 'ok' as const, output: text, matches: 0 };
    try {
      const pattern = useRegex ? findStr : findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
      let count = 0;
      const output = text.replace(regex, (...args) => {
        count++;
        if (useRegex) {
          const match = args[0] as string;
          return match.replace(new RegExp(pattern, caseSensitive ? '' : 'i'), replaceStr);
        }
        return replaceStr;
      });
      return { status: 'ok' as const, output, matches: count };
    } catch (err) {
      return { status: 'error' as const, error: err instanceof Error ? err.message : 'Invalid regular expression.' };
    }
  }, [text, findStr, replaceStr, caseSensitive, useRegex]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="far-find" className="block text-sm font-medium text-[#0F172A] mb-1.5">Find</label>
          <input id="far-find" type="text" value={findStr} onChange={(e) => setFindStr(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="far-rep" className="block text-sm font-medium text-[#0F172A] mb-1.5">Replace With</label>
          <input id="far-rep" type="text" value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-4 text-sm text-[#475569]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />
            Match case
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
            Regular expression
          </label>
        </div>
        {result.status === 'ok' && (
          <span className="text-xs font-mono font-semibold text-[#2563EB]">
            {result.matches} {result.matches === 1 ? 'match' : 'matches'} replaced
          </span>
        )}
      </div>

      {result.status === 'error' && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="far-src" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Source Text</label>
          <textarea id="far-src" rows={8} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="far-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Updated Output</label>
            {result.status === 'ok' && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setText(result.output)}
                  className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  Apply to Source
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(result.output);
                    showToast('Updated text copied.', 'success');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
            )}
          </div>
          <textarea
            id="far-out"
            rows={8}
            readOnly
            value={result.status === 'ok' ? result.output : ''}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#0F172A]"
          />
        </div>
      </div>
    </div>
  );
}
