import { useMemo, useState } from 'react';
import { Copy, Trash2, ArrowDownUp } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'capitalized';

const MINOR_WORDS = new Set([
  'a',
  'an',
  'and',
  'as',
  'at',
  'but',
  'by',
  'for',
  'from',
  'in',
  'nor',
  'of',
  'on',
  'or',
  'per',
  'the',
  'to',
  'vs',
  'via',
  'with',
]);

function toTitleCase(input: string): string {
  return input
    .split('\n')
    .map((line) => {
      const tokens = line.split(/(\s+)/);
      const wordPositions: number[] = [];
      tokens.forEach((tok, idx) => {
        if (tok.trim().length > 0) wordPositions.push(idx);
      });
      const firstWordIdx = wordPositions[0];
      const lastWordIdx = wordPositions[wordPositions.length - 1];

      return tokens
        .map((tok, idx) => {
          if (!tok.trim()) return tok;
          const lower = tok.toLocaleLowerCase();
          const cleanAlpha = lower.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
          if (idx !== firstWordIdx && idx !== lastWordIdx && MINOR_WORDS.has(cleanAlpha)) {
            return lower;
          }
          return lower.replace(/\p{L}/u, (ch) => ch.toLocaleUpperCase());
        })
        .join('');
    })
    .join('\n');
}

function toSentenceCase(input: string): string {
  const lower = input.toLocaleLowerCase();
  return lower.replace(/(^|[.!?]\s+|\n+)(\s*["'(\[]?)(\p{L})/gu, (_m, sep, quote, letter) => {
    return `${sep}${quote}${letter.toLocaleUpperCase()}`;
  });
}

function toCapitalizedCase(input: string): string {
  return input
    .toLocaleLowerCase()
    .replace(/(^|[\s—/(-])(\p{L})/gu, (_m, sep, letter) => `${sep}${letter.toLocaleUpperCase()}`);
}

function convertText(input: string, mode: CaseMode): string {
  if (!input) return '';
  switch (mode) {
    case 'upper':
      return input.toLocaleUpperCase();
    case 'lower':
      return input.toLocaleLowerCase();
    case 'title':
      return toTitleCase(input);
    case 'sentence':
      return toSentenceCase(input);
    case 'capitalized':
      return toCapitalizedCase(input);
  }
}

const CASE_BUTTONS: Array<{ id: CaseMode; label: string }> = [
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'lower', label: 'lowercase' },
  { id: 'title', label: 'Title Case' },
  { id: 'sentence', label: 'Sentence case' },
  { id: 'capitalized', label: 'Capitalized Case' },
];

export function CaseConverterTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState<string>('');
  const [mode, setMode] = useState<CaseMode>('title');

  const output = useMemo(() => convertText(input, mode), [input, mode]);

  const handleCopy = async () => {
    if (!output) return;
    const ok = await copyTextToClipboard(output);
    if (ok) showToast('Converted text copied');
  };

  const handleApplyBack = () => {
    if (!output) return;
    setInput(output);
    showToast('Applied output to input editor');
  };

  return (
    <div className="space-y-5">
      {/* Mode selector */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1.5">
        {CASE_BUTTONS.map((btn) => {
          const active = mode === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setMode(btn.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {/* Dual editor */}
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="case-input" className="font-semibold text-[#0F172A]">
              Original Text
            </label>
            <span className="font-mono text-[#64748B] tabular-nums">
              {input.length.toLocaleString('en-US')} chars
            </span>
          </div>
          <textarea
            id="case-input"
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste or type text here for live case conversion..."
            className="input-field min-h-[210px] resize-y leading-relaxed"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="case-output" className="font-semibold text-[#0F172A]">
              Converted Output ({CASE_BUTTONS.find((b) => b.id === mode)?.label})
            </label>
            <span className="font-mono text-[#64748B] tabular-nums">
              {output.length.toLocaleString('en-US')} chars
            </span>
          </div>
          <textarea
            id="case-output"
            rows={8}
            readOnly
            value={output}
            placeholder="Your converted text appears here instantly..."
            className="input-field min-h-[210px] resize-y bg-[#F8FAFC] leading-relaxed"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setInput('')}
          disabled={!input}
          className="btn-secondary text-xs"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleApplyBack}
            disabled={!output}
            className="btn-secondary text-xs"
          >
            <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
            Use as Input
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!output}
            className="btn-primary text-xs"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Converted Text
          </button>
        </div>
      </div>
    </div>
  );
}
