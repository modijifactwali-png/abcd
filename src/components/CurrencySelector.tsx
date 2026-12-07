import { CURRENCY_OPTIONS, type CurrencyCode } from '../lib/currency';

interface CurrencySelectorProps {
  value: CurrencyCode;
  onChange: (next: CurrencyCode) => void;
  id?: string;
  compact?: boolean;
}

export function CurrencySelector({
  value,
  onChange,
  id = 'tool-currency-select',
  compact = false,
}: CurrencySelectorProps) {
  if (compact) {
    return (
      <select
        id={id}
        aria-label="Select currency"
        value={value}
        onChange={(e) => onChange(e.target.value as CurrencyCode)}
        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none cursor-pointer"
      >
        {CURRENCY_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5">
      <span className="text-xs font-semibold text-[#475569]">Currency</span>
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Select currency">
        {CURRENCY_OPTIONS.map((opt) => {
          const active = opt.code === value;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => onChange(opt.code)}
              aria-pressed={active}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-white text-[#475569] border border-slate-200 hover:border-slate-300 hover:text-[#0F172A]'
              }`}
            >
              {opt.symbol} {opt.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}
