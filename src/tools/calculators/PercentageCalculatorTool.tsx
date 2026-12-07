import { useMemo, useState } from 'react';
import { Copy, RotateCcw, AlertCircle } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type Mode = 'percent-of' | 'what-percent' | 'increase' | 'decrease' | 'difference';

const MODES: Array<{
  id: Mode;
  label: string;
  labelA: string;
  labelB: string;
  placeholderA: string;
  placeholderB: string;
}> = [
  {
    id: 'percent-of',
    label: 'X% of Y',
    labelA: 'Percentage (X%)',
    labelB: 'Base Number (Y)',
    placeholderA: '15',
    placeholderB: '240',
  },
  {
    id: 'what-percent',
    label: 'X is what % of Y',
    labelA: 'Part Value (X)',
    labelB: 'Whole Value (Y)',
    placeholderA: '45',
    placeholderB: '60',
  },
  {
    id: 'increase',
    label: '% Increase',
    labelA: 'Original Value',
    labelB: 'New Value',
    placeholderA: '120',
    placeholderB: '156',
  },
  {
    id: 'decrease',
    label: '% Decrease',
    labelA: 'Original Value',
    labelB: 'New Value',
    placeholderA: '200',
    placeholderB: '150',
  },
  {
    id: 'difference',
    label: '% Difference',
    labelA: 'First Value (A)',
    labelB: 'Second Value (B)',
    placeholderA: '80',
    placeholderB: '100',
  },
];

function formatNum(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value * 1_000_000) / 1_000_000;
  return rounded.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

export function PercentageCalculatorTool() {
  const { showToast } = useToast();
  const [mode, setMode] = useState<Mode>('percent-of');
  const [valA, setValA] = useState<string>('15');
  const [valB, setValB] = useState<string>('240');

  const activeMode = MODES.find((m) => m.id === mode)!;

  const handleSwitchMode = (nextMode: Mode) => {
    setMode(nextMode);
    const def = MODES.find((m) => m.id === nextMode)!;
    setValA(def.placeholderA);
    setValB(def.placeholderB);
  };

  const calculation = useMemo(() => {
    if (valA.trim() === '' || valB.trim() === '') {
      return { status: 'empty' as const };
    }
    const a = Number(valA);
    const b = Number(valB);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      return { status: 'error' as const, error: 'Please enter valid numeric values.' };
    }

    if (mode === 'percent-of') {
      const res = (a / 100) * b;
      if (!Number.isFinite(res)) {
        return { status: 'error' as const, error: 'Result exceeds safe numeric bounds. Enter smaller values.' };
      }
      return {
        status: 'ok' as const,
        answer: formatNum(res),
        headline: `${formatNum(a)}% of ${formatNum(b)} = ${formatNum(res)}`,
        formula: '(X ÷ 100) × Y',
        steps: [
          `Convert percentage to decimal: ${formatNum(a)} ÷ 100 = ${formatNum(a / 100)}`,
          `Multiply by base value: ${formatNum(a / 100)} × ${formatNum(b)} = ${formatNum(res)}`,
        ],
      };
    }

    if (mode === 'what-percent') {
      if (b === 0) {
        return {
          status: 'error' as const,
          error: 'Whole value (Y) cannot be zero because division by zero is undefined.',
        };
      }
      const res = (a / b) * 100;
      if (!Number.isFinite(res)) {
        return { status: 'error' as const, error: 'Result exceeds safe numeric bounds. Enter smaller values.' };
      }
      return {
        status: 'ok' as const,
        answer: `${formatNum(res)}%`,
        headline: `${formatNum(a)} is ${formatNum(res)}% of ${formatNum(b)}`,
        formula: '(X ÷ Y) × 100',
        steps: [
          `Divide part by whole: ${formatNum(a)} ÷ ${formatNum(b)} = ${formatNum(a / b)}`,
          `Multiply by 100: ${formatNum(a / b)} × 100 = ${formatNum(res)}%`,
        ],
      };
    }

    if (mode === 'increase') {
      if (a === 0) {
        return {
          status: 'error' as const,
          error: 'Original value cannot be zero when computing percentage increase.',
        };
      }
      const diff = b - a;
      const pct = (diff / Math.abs(a)) * 100;
      if (!Number.isFinite(diff) || !Number.isFinite(pct)) {
        return { status: 'error' as const, error: 'Result exceeds safe numeric bounds. Enter smaller values.' };
      }
      const direction = diff >= 0 ? 'increase' : 'decrease';
      return {
        status: 'ok' as const,
        answer: `${pct >= 0 ? '+' : ''}${formatNum(pct)}%`,
        headline: `Change from ${formatNum(a)} to ${formatNum(b)} is a ${formatNum(Math.abs(pct))}% ${direction}`,
        formula: '((New − Original) ÷ |Original|) × 100',
        steps: [
          `Subtract original from new: ${formatNum(b)} − ${formatNum(a)} = ${formatNum(diff)}`,
          `Divide by |original|: ${formatNum(diff)} ÷ ${formatNum(Math.abs(a))} = ${formatNum(diff / Math.abs(a))}`,
          `Multiply by 100: ${formatNum(pct)}%`,
        ],
      };
    }

    if (mode === 'decrease') {
      if (a === 0) {
        return {
          status: 'error' as const,
          error: 'Original value cannot be zero when computing percentage decrease.',
        };
      }
      const diff = a - b;
      const pct = (diff / Math.abs(a)) * 100;
      if (!Number.isFinite(diff) || !Number.isFinite(pct)) {
        return { status: 'error' as const, error: 'Result exceeds safe numeric bounds. Enter smaller values.' };
      }
      const direction = diff >= 0 ? 'decrease' : 'increase';
      return {
        status: 'ok' as const,
        answer: `${formatNum(pct)}%`,
        headline: `From ${formatNum(a)} to ${formatNum(b)} is a ${formatNum(Math.abs(pct))}% ${direction}`,
        formula: '((Original − New) ÷ |Original|) × 100',
        steps: [
          `Subtract new from original: ${formatNum(a)} − ${formatNum(b)} = ${formatNum(diff)}`,
          `Divide by |original|: ${formatNum(diff)} ÷ ${formatNum(Math.abs(a))} = ${formatNum(diff / Math.abs(a))}`,
          `Multiply by 100: ${formatNum(pct)}%`,
        ],
      };
    }

    // difference
    const avg = (Math.abs(a) + Math.abs(b)) / 2;
    if (avg === 0) {
      return {
        status: 'error' as const,
        error: 'Both values cannot be zero when computing percentage difference.',
      };
    }
    const absDiff = Math.abs(a - b);
    const pctDiff = (absDiff / avg) * 100;
    if (!Number.isFinite(absDiff) || !Number.isFinite(pctDiff)) {
      return { status: 'error' as const, error: 'Result exceeds safe numeric bounds. Enter smaller values.' };
    }
    return {
      status: 'ok' as const,
      answer: `${formatNum(pctDiff)}%`,
      headline: `Percentage difference between ${formatNum(a)} and ${formatNum(b)} is ${formatNum(pctDiff)}%`,
      formula: '(|A − B| ÷ ((|A| + |B|) ÷ 2)) × 100',
      steps: [
        `Absolute difference: |${formatNum(a)} − ${formatNum(b)}| = ${formatNum(absDiff)}`,
        `Average magnitude: (${formatNum(Math.abs(a))} + ${formatNum(Math.abs(b))}) ÷ 2 = ${formatNum(avg)}`,
        `Divide and multiply by 100: (${formatNum(absDiff)} ÷ ${formatNum(avg)}) × 100 = ${formatNum(pctDiff)}%`,
      ],
    };
  }, [mode, valA, valB]);

  const handleCopy = async () => {
    if (calculation.status !== 'ok') return;
    const ok = await copyTextToClipboard(`${calculation.headline} (${calculation.answer})`);
    if (ok) showToast('Calculation result copied');
  };

  const handleReset = () => {
    setValA('');
    setValB('');
  };

  return (
    <div className="space-y-6">
      {/* Mode selector tabs */}
      <div
        role="tablist"
        aria-label="Percentage calculation modes"
        className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1.5"
      >
        {MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => handleSwitchMode(m.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Inputs */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pct-input-a" className="block text-xs font-semibold text-[#0F172A]">
            {activeMode.labelA}
          </label>
          <input
            id="pct-input-a"
            type="number"
            step="any"
            value={valA}
            onChange={(e) => setValA(e.target.value)}
            placeholder={activeMode.placeholderA}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="pct-input-b" className="block text-xs font-semibold text-[#0F172A]">
            {activeMode.labelB}
          </label>
          <input
            id="pct-input-b"
            type="number"
            step="any"
            value={valB}
            onChange={(e) => setValB(e.target.value)}
            placeholder={activeMode.placeholderB}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>
      </div>

      {/* Output & Formula */}
      {calculation.status === 'error' ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{calculation.error}</span>
        </div>
      ) : calculation.status === 'empty' ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-6 text-center text-sm text-[#64748B]">
          Enter values above to calculate the percentage and view the step-by-step formula.
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Result</p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-[#2563EB] tabular-nums">
                {calculation.answer}
              </p>
              <p className="mt-1.5 text-sm font-medium text-[#0F172A]">
                {calculation.headline}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleCopy} className="btn-secondary text-xs">
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </button>
              <button type="button" onClick={handleReset} className="btn-secondary text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#0F172A]">Formula:</span>
              <code className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[#0F172A]">
                {calculation.formula}
              </code>
            </div>
            <ol className="space-y-1.5 text-xs text-[#475569]">
              {calculation.steps.map((step, i) => (
                <li key={i} className="font-mono tabular-nums">
                  {i + 1}. {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
