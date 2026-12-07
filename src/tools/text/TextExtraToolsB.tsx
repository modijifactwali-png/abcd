import React, { useMemo, useState } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 7. Text to Slug Converter
 * ==========================================================================*/
const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are']);

export function TextToSlugTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState('10 Best Free Online Productivity Tools in 2026!\nCafé & Résumé Formatting Guide');
  const [separator, setSeparator] = useState<'-' | '_'>('-');
  const [removeStopWords, setRemoveStopWords] = useState(false);
  const [maxLen, setMaxLen] = useState('0');

  const slugs = useMemo(() => {
    const limit = parseInt(maxLen, 10) || 0;
    return input
      .split(/\r?\n/)
      .map((line) => {
        const ascii = line
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, ' ')
          .trim();
        let tokens = ascii.split(/[\s-]+/).filter(Boolean);
        if (removeStopWords) tokens = tokens.filter((t) => !STOP_WORDS.has(t));
        let slug = tokens.join(separator);
        if (limit > 0 && slug.length > limit) {
          slug = slug.slice(0, limit).replace(new RegExp(`${separator}+$`), '');
        }
        return slug;
      })
      .join('\n');
  }, [input, separator, removeStopWords, maxLen]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 text-sm text-[#475569]">
        <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
          <button type="button" onClick={() => setSeparator('-')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${separator === '-' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
            Hyphen (-)
          </button>
          <button type="button" onClick={() => setSeparator('_')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${separator === '_' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
            Underscore (_)
          </button>
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={removeStopWords} onChange={(e) => setRemoveStopWords(e.target.checked)} />
          Remove common stop words
        </label>
        <div className="flex items-center gap-2">
          <label htmlFor="slug-max" className="text-xs text-[#64748B]">Max Length (0 = unlimited)</label>
          <input id="slug-max" type="number" min="0" max="200" value={maxLen} onChange={(e) => setMaxLen(e.target.value)} className="w-20 rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-mono" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="slug-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Titles / Headings (one per line)</label>
          <textarea id="slug-in" rows={7} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="slug-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">SEO URL Slugs</label>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(slugs);
                showToast('Slugs copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <textarea id="slug-out" rows={7} readOnly value={slugs} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. Lorem Ipsum Generator
 * ==========================================================================*/
const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
  'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
  'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip',
  'ex', 'ea', 'commodo', 'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint', 'occaecat', 'cupidatat',
  'non', 'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt', 'mollit', 'anim', 'id', 'est',
  'laborum', 'integer', 'feugiat', 'scelerisque', 'varius', 'morbi', 'enim', 'nunc', 'faucibus', 'vitae',
  'aliquet', 'nec', 'ullamcorper', 'mattis', 'pellentesque', 'habitant', 'tristique', 'senectus', 'netus',
];

function buildLoremSentence(offset: number, length = 12): string {
  const words: string[] = [];
  for (let i = 0; i < length; i++) {
    words.push(LOREM_WORDS[(offset + i * 7) % LOREM_WORDS.length]);
  }
  words[0] = words[0][0].toUpperCase() + words[0].slice(1);
  return `${words.join(' ')}.`;
}

export function LoremIpsumGeneratorTool() {
  const { showToast } = useToast();
  const [unit, setUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState('3');
  const [startClassic, setStartClassic] = useState(true);

  const output = useMemo(() => {
    const n = Math.max(1, Math.min(200, parseInt(count, 10) || 1));
    const classic = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';
    if (unit === 'words') {
      const words: string[] = [];
      for (let i = 0; i < n; i++) {
        words.push(LOREM_WORDS[(startClassic ? i : i + 11) % LOREM_WORDS.length]);
      }
      words[0] = words[0][0].toUpperCase() + words[0].slice(1);
      return `${words.join(' ')}.`;
    }
    if (unit === 'sentences') {
      const sents: string[] = [];
      for (let i = 0; i < n; i++) {
        sents.push(i === 0 && startClassic ? classic : buildLoremSentence(i * 13 + 3, 10 + (i % 6)));
      }
      return sents.join(' ');
    }
    const paras: string[] = [];
    for (let p = 0; p < n; p++) {
      const sents: string[] = [];
      for (let s = 0; s < 4; s++) {
        sents.push(p === 0 && s === 0 && startClassic ? classic : buildLoremSentence((p * 4 + s) * 11 + 5, 11 + ((p + s) % 5)));
      }
      paras.push(sents.join(' '));
    }
    return paras.join('\n\n');
  }, [unit, count, startClassic]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="li-unit" className="block text-xs font-medium text-[#64748B] mb-1">Generate</label>
          <select id="li-unit" value={unit} onChange={(e) => setUnit(e.target.value as 'paragraphs' | 'sentences' | 'words')} className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#0F172A]">
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
        </div>
        <div>
          <label htmlFor="li-count" className="block text-xs font-medium text-[#64748B] mb-1">Count</label>
          <input id="li-count" type="number" min="1" max="200" value={count} onChange={(e) => setCount(e.target.value)} className="w-24 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm font-mono tabular-nums" />
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-[#475569] pb-2 cursor-pointer">
          <input type="checkbox" checked={startClassic} onChange={(e) => setStartClassic(e.target.checked)} />
          Start with “Lorem ipsum dolor sit amet...”
        </label>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Generated Placeholder Text</span>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(output);
              showToast('Lorem Ipsum copied.', 'success');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Text
          </button>
        </div>
        <textarea rows={10} readOnly value={output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-relaxed text-[#0F172A]" />
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. Random Text Generator
 * ==========================================================================*/
const SUBJECTS = ['The architect', 'A quiet engineer', 'An explorer', 'The studio team', 'A morning runner', 'The navigator', 'A curious researcher', 'The editor'];
const VERBS = ['designed', 'reviewed', 'assembled', 'documented', 'calibrated', 'mapped', 'refined', 'published'];
const OBJECTS = ['a clean blueprint', 'the annual report', 'a bright prototype', 'the regional schedule', 'an open archive', 'a compact toolkit', 'the final manuscript', 'a modular layout'];
const ENDINGS = ['before sunrise.', 'with steady precision.', 'for the autumn launch.', 'across three time zones.', 'in record time.', 'using simple instruments.', 'without any friction.', 'ahead of the milestone.'];
const RANDOM_VOCAB = ['cobalt', 'horizon', 'cedar', 'prism', 'harbor', 'lantern', 'atlas', 'quartz', 'meadow', 'signal', 'velvet', 'compass', 'orchard', 'beacon', 'timber', 'ripple', 'summit', 'anchor', 'breeze', 'canvas'];

function cryptoIndex(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

export function RandomTextGeneratorTool() {
  const { showToast } = useToast();
  const [kind, setKind] = useState<'sentences' | 'words' | 'alphanumeric'>('sentences');
  const [count, setCount] = useState('5');
  const [seed, setSeed] = useState(0);

  const output = useMemo(() => {
    void seed;
    const n = Math.max(1, Math.min(100, parseInt(count, 10) || 5));
    if (kind === 'sentences') {
      const list: string[] = [];
      for (let i = 0; i < n; i++) {
        list.push(`${SUBJECTS[cryptoIndex(SUBJECTS.length)]} ${VERBS[cryptoIndex(VERBS.length)]} ${OBJECTS[cryptoIndex(OBJECTS.length)]} ${ENDINGS[cryptoIndex(ENDINGS.length)]}`);
      }
      return list.join(' ');
    }
    if (kind === 'words') {
      const list: string[] = [];
      for (let i = 0; i < n; i++) list.push(RANDOM_VOCAB[cryptoIndex(RANDOM_VOCAB.length)]);
      return list.join(' ');
    }
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const lines: string[] = [];
    for (let i = 0; i < n; i++) {
      let s = '';
      for (let c = 0; c < 16; c++) s += chars[cryptoIndex(chars.length)];
      lines.push(s);
    }
    return lines.join('\n');
  }, [kind, count, seed]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="rtg-kind" className="block text-xs font-medium text-[#64748B] mb-1">Format</label>
          <select id="rtg-kind" value={kind} onChange={(e) => setKind(e.target.value as 'sentences' | 'words' | 'alphanumeric')} className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#0F172A]">
            <option value="sentences">Readable Sentences</option>
            <option value="words">Random Words</option>
            <option value="alphanumeric">Alphanumeric Strings (16-char)</option>
          </select>
        </div>
        <div>
          <label htmlFor="rtg-count" className="block text-xs font-medium text-[#64748B] mb-1">Quantity</label>
          <input id="rtg-count" type="number" min="1" max="100" value={count} onChange={(e) => setCount(e.target.value)} className="w-24 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm font-mono tabular-nums" />
        </div>
        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Regenerate
        </button>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Generated Output</span>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(output);
              showToast('Random text copied.', 'success');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy
          </button>
        </div>
        <textarea rows={8} readOnly value={output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm font-mono text-[#0F172A]" />
      </div>
    </div>
  );
}

/* ============================================================================
 * 10. Text Comparison Tool (LCS Line Diff)
 * ==========================================================================*/
interface DiffRow {
  type: 'same' | 'add' | 'del';
  text: string;
}

function computeLineDiff(aLines: string[], bLines: string[]): DiffRow[] {
  const m = aLines.length;
  const n = bLines.length;
  if (m * n > 400000) {
    // Fallback linear zip for huge inputs
    const rows: DiffRow[] = [];
    const maxLen = Math.max(m, n);
    for (let i = 0; i < maxLen; i++) {
      if (aLines[i] === bLines[i]) rows.push({ type: 'same', text: aLines[i] });
      else {
        if (i < m) rows.push({ type: 'del', text: aLines[i] });
        if (i < n) rows.push({ type: 'add', text: bLines[i] });
      }
    }
    return rows;
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = aLines[i] === bLines[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (aLines[i] === bLines[j]) {
      rows.push({ type: 'same', text: aLines[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: 'del', text: aLines[i] });
      i++;
    } else {
      rows.push({ type: 'add', text: bLines[j] });
      j++;
    }
  }
  while (i < m) rows.push({ type: 'del', text: aLines[i++] });
  while (j < n) rows.push({ type: 'add', text: bLines[j++] });
  return rows;
}

export function TextComparisonTool() {
  const [original, setOriginal] = useState('Toolixoo provides free online tools.\nAll tools run fast.\nNo account required.');
  const [modified, setModified] = useState('Toolixoo provides free online tools.\nAll tools run privately in your browser.\nNo account or signup required.\n100% client-side.');
  const [ignoreCase, setIgnoreCase] = useState(false);

  const diff = useMemo(() => {
    const a = original.split(/\r?\n/);
    const b = modified.split(/\r?\n/);
    const rows = computeLineDiff(
      ignoreCase ? a.map((l) => l.toLowerCase()) : a,
      ignoreCase ? b.map((l) => l.toLowerCase()) : b
    );
    const added = rows.filter((r) => r.type === 'add').length;
    const removed = rows.filter((r) => r.type === 'del').length;
    const same = rows.filter((r) => r.type === 'same').length;
    return { rows, added, removed, same };
  }, [original, modified, ignoreCase]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="tc-orig" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Original Text</label>
          <textarea id="tc-orig" rows={7} value={original} onChange={(e) => setOriginal(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="tc-mod" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Changed Text</label>
          <textarea id="tc-mod" rows={7} value={modified} onChange={(e) => setModified(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm text-[#475569] cursor-pointer">
          <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
          Ignore letter case
        </label>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-[#16A34A] font-semibold">+{diff.added} added</span>
          <span className="text-[#DC2626] font-semibold">−{diff.removed} removed</span>
          <span className="text-[#64748B]">{diff.same} unchanged</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden font-mono text-xs">
        <div className="bg-[#F8FAFC] px-4 py-2 border-b border-[#E2E8F0] font-sans font-semibold text-[#475569]">Line-by-Line Comparison</div>
        <div className="divide-y divide-[#F1F5F9] max-h-80 overflow-y-auto bg-[#FFFFFF]">
          {diff.rows.map((row, idx) => (
            <div
              key={idx}
              className={`px-4 py-1.5 whitespace-pre-wrap break-words flex gap-3 ${
                row.type === 'add'
                  ? 'bg-[#F0FDF4] text-[#166534]'
                  : row.type === 'del'
                    ? 'bg-[#FEF2F2] text-[#991B1B]'
                    : 'text-[#334155]'
              }`}
            >
              <span className="w-4 shrink-0 font-bold select-none">
                {row.type === 'add' ? '+' : row.type === 'del' ? '−' : ' '}
              </span>
              <span>{row.text || ' '}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 11. Line Counter
 * ==========================================================================*/
export function LineCounterTool() {
  const [text, setText] = useState('First line of text\nSecond line with more characters\n\nFourth line after a blank line');

  const stats = useMemo(() => {
    if (!text) return { total: 0, nonEmpty: 0, empty: 0, longest: 0, shortest: 0, avg: 0 };
    const lines = text.split(/\r?\n/);
    const nonEmptyLines = lines.filter((l) => l.trim().length > 0);
    const lengths = lines.map((l) => l.length);
    const longest = Math.max(...lengths);
    const shortest = Math.min(...lengths);
    const avg = lengths.reduce((a, b) => a + b, 0) / lines.length;
    return {
      total: lines.length,
      nonEmpty: nonEmptyLines.length,
      empty: lines.length - nonEmptyLines.length,
      longest,
      shortest,
      avg,
    };
  }, [text]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
          <p className="text-xs text-[#1D4ED8] font-semibold">Total Lines</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-xs text-[#64748B]">Non-Empty</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{stats.nonEmpty}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-xs text-[#64748B]">Blank Lines</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{stats.empty}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-xs text-[#64748B]">Longest (ch)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{stats.longest}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-xs text-[#64748B]">Shortest (ch)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{stats.shortest}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
          <p className="text-xs text-[#64748B]">Avg Length</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{stats.avg.toFixed(1)}</p>
        </div>
      </div>

      <div>
        <label htmlFor="lc-input" className="block text-sm font-medium text-[#0F172A] mb-1.5">Paste Text or Code</label>
        <textarea
          id="lc-input"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text, CSV rows, logs, or source code..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 12. Reading Time Calculator
 * ==========================================================================*/
function formatDurationSeconds(totalSecs: number): string {
  if (totalSecs <= 0) return '0 sec';
  const mins = Math.floor(totalSecs / 60);
  const secs = Math.round(totalSecs % 60);
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} sec`;
}

export function ReadingTimeCalculatorTool() {
  const [text, setText] = useState('');
  const [readWpm, setReadWpm] = useState(225);
  const [speakWpm, setSpeakWpm] = useState(140);

  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const sentences = text.trim() ? text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = text.trim() ? text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
    const readSecs = (words / readWpm) * 60;
    const speakSecs = (words / speakWpm) * 60;
    return { words, sentences, paragraphs, readSecs, speakSecs };
  }, [text, readWpm, speakWpm]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Estimated Silent Reading Time</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatDurationSeconds(stats.readSecs)}</p>
          <p className="text-xs text-[#64748B] mt-1">At {readWpm} words per minute</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Estimated Speaking / Presentation Time</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatDurationSeconds(stats.speakSecs)}</p>
          <p className="text-xs text-[#64748B] mt-1">At {speakWpm} words per minute</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div>
          <div className="flex justify-between text-xs font-medium text-[#0F172A] mb-1">
            <label htmlFor="rtc-rwpm">Silent Reading Speed</label>
            <span className="font-mono">{readWpm} WPM</span>
          </div>
          <input id="rtc-rwpm" type="range" min="100" max="450" step="5" value={readWpm} onChange={(e) => setReadWpm(Number(e.target.value))} className="w-full accent-[#2563EB]" />
        </div>
        <div>
          <div className="flex justify-between text-xs font-medium text-[#0F172A] mb-1">
            <label htmlFor="rtc-swpm">Speaking Speed</label>
            <span className="font-mono">{speakWpm} WPM</span>
          </div>
          <input id="rtc-swpm" type="range" min="90" max="220" step="5" value={speakWpm} onChange={(e) => setSpeakWpm(Number(e.target.value))} className="w-full accent-[#2563EB]" />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="rtc-text" className="text-sm font-medium text-[#0F172A]">Article, Blog Post, or Script</label>
          <span className="text-xs font-mono text-[#64748B]">
            {stats.words} words · {stats.sentences} sentences · {stats.paragraphs} paragraphs
          </span>
        </div>
        <textarea
          id="rtc-text"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your article, newsletter, or presentation script here..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>
    </div>
  );
}
