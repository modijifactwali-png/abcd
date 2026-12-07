import { useMemo, useState } from 'react';
import { Plus, Trash2, Copy, RotateCcw, AlertCircle } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import { useCurrency } from '../../lib/currency';
import { CurrencySelector } from '../../components/CurrencySelector';

const QUICK_PERCENTS = [10, 15, 20, 25, 30, 50];

export function DiscountCalculatorTool() {
  const { showToast } = useToast();
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [price, setPrice] = useState<string>('120');
  const [discounts, setDiscounts] = useState<string[]>(['25']);
  const [taxRate, setTaxRate] = useState<string>('0');

  const addStackedDiscount = () => {
    if (discounts.length >= 5) return;
    setDiscounts((prev) => [...prev, '10']);
  };

  const updateDiscount = (idx: number, value: string) => {
    setDiscounts((prev) => prev.map((d, i) => (i === idx ? value : d)));
  };

  const removeDiscount = (idx: number) => {
    setDiscounts((prev) => prev.filter((_, i) => i !== idx));
  };

  const calc = useMemo(() => {
    if (price.trim() === '') return { status: 'empty' as const };
    const base = Number(price);
    if (!Number.isFinite(base) || base < 0) {
      return {
        status: 'error' as const,
        error: 'Original price must be zero or a positive number.',
      };
    }

    const parsedDiscounts: number[] = [];
    for (let i = 0; i < discounts.length; i++) {
      const raw = discounts[i].trim() === '' ? 0 : Number(discounts[i]);
      if (!Number.isFinite(raw) || raw < 0 || raw > 100) {
        return {
          status: 'error' as const,
          error: `Discount #${i + 1} must be between 0% and 100%.`,
        };
      }
      parsedDiscounts.push(raw);
    }

    const parsedTax = taxRate.trim() === '' ? 0 : Number(taxRate);
    if (!Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 100) {
      return {
        status: 'error' as const,
        error: 'Sales tax percentage must be between 0% and 100%.',
      };
    }

    let running = base;
    const steps: Array<{ label: string; pct: number; deducted: number; after: number }> = [];

    parsedDiscounts.forEach((pct, idx) => {
      const deducted = running * (pct / 100);
      running -= deducted;
      steps.push({
        label: idx === 0 ? 'Primary Discount' : `Extra Discount #${idx + 1}`,
        pct,
        deducted,
        after: running,
      });
    });

    const totalSaved = base - running;
    const effectiveDiscountPct = base > 0 ? (totalSaved / base) * 100 : 0;
    const taxAmount = running * (parsedTax / 100);
    const grandTotal = running + taxAmount;

    return {
      status: 'ok' as const,
      base,
      subtotalAfterDiscounts: running,
      totalSaved,
      effectiveDiscountPct,
      taxRate: parsedTax,
      taxAmount,
      grandTotal,
      steps,
    };
  }, [price, discounts, taxRate]);

  const handleCopy = async () => {
    if (calc.status !== 'ok') return;
    const text = `Original (${code}): ${formatAmount(calc.base)} | Saved: ${formatAmount(
      calc.totalSaved
    )} (${calc.effectiveDiscountPct.toFixed(1)}% off) | Final Price: ${formatAmount(
      calc.grandTotal
    )}`;
    const ok = await copyTextToClipboard(text);
    if (ok) showToast('Discount summary copied');
  };

  const handleReset = () => {
    setPrice('100');
    setDiscounts(['20']);
    setTaxRate('0');
  };

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="disc-currency" />

      <div className="grid gap-4 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <label htmlFor="disc-price" className="block text-xs font-semibold text-[#0F172A]">
            Original Price ({currency.symbol})
          </label>
          <input
            id="disc-price"
            type="number"
            min={0}
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="input-field mt-1.5 font-mono tabular-nums"
            placeholder="120.00"
          />
        </div>

        <div className="sm:col-span-4">
          <label htmlFor="disc-primary" className="block text-xs font-semibold text-[#0F172A]">
            Discount (%)
          </label>
          <input
            id="disc-primary"
            type="number"
            min={0}
            max={100}
            step="any"
            value={discounts[0] ?? ''}
            onChange={(e) => updateDiscount(0, e.target.value)}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="disc-tax" className="block text-xs font-semibold text-[#0F172A]">
            Sales Tax % (Optional)
          </label>
          <input
            id="disc-tax"
            type="number"
            min={0}
            max={100}
            step="any"
            value={taxRate}
            onChange={(e) => setTaxRate(e.target.value)}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>
      </div>

      {/* Quick presets & stacked discounts */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#64748B] mr-1">Quick %:</span>
          {QUICK_PERCENTS.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => updateDiscount(0, String(pct))}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                discounts[0] === String(pct)
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 bg-white text-[#475569] hover:border-slate-300'
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={addStackedDiscount}
          disabled={discounts.length >= 5}
          className="btn-secondary py-1.5 px-3 text-xs"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Stacked Discount
        </button>
      </div>

      {discounts.length > 1 && (
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <p className="text-xs font-semibold text-[#0F172A]">
            Additional Stacked Discounts (applied sequentially)
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {discounts.slice(1).map((val, sliceIdx) => {
              const idx = sliceIdx + 1;
              return (
                <div key={idx} className="flex items-center gap-2">
                  <label htmlFor={`extra-disc-${idx}`} className="text-xs text-[#475569] shrink-0">
                    Extra #{idx + 1} (%)
                  </label>
                  <input
                    id={`extra-disc-${idx}`}
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    value={val}
                    onChange={(e) => updateDiscount(idx, e.target.value)}
                    className="input-field py-1.5 font-mono text-sm tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => removeDiscount(idx)}
                    aria-label={`Remove extra discount #${idx + 1}`}
                    className="rounded-md border border-slate-200 bg-white p-2 text-slate-500 hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Results */}
      {calc.status === 'error' ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{calc.error}</span>
        </div>
      ) : calc.status === 'empty' ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-6 text-center text-sm text-[#64748B]">
          Enter an original price to see your final price and savings breakdown.
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#64748B]">
                {calc.taxRate > 0 ? 'Final Price (incl. Tax)' : 'Final Sale Price'}
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-[#2563EB] tabular-nums">
                {formatAmount(calc.grandTotal)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Total Amount Saved</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
                {formatAmount(calc.totalSaved)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Effective Discount</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {calc.effectiveDiscountPct.toFixed(2)}%
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[#64748B] border-b border-slate-200">
                  <th className="pb-2 font-semibold">Step</th>
                  <th className="pb-2 font-semibold text-right">Rate</th>
                  <th className="pb-2 font-semibold text-right">Change</th>
                  <th className="pb-2 font-semibold text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 font-mono tabular-nums">
                <tr>
                  <td className="py-2 font-sans text-[#0F172A]">Original Price</td>
                  <td className="py-2 text-right text-[#64748B]">—</td>
                  <td className="py-2 text-right text-[#64748B]">—</td>
                  <td className="py-2 text-right font-semibold text-[#0F172A]">
                    {formatAmount(calc.base)}
                  </td>
                </tr>
                {calc.steps.map((s, idx) => (
                  <tr key={idx}>
                    <td className="py-2 font-sans text-[#475569]">{s.label}</td>
                    <td className="py-2 text-right text-[#475569]">-{s.pct}%</td>
                    <td className="py-2 text-right text-[#16A34A]">
                      -{formatAmount(s.deducted)}
                    </td>
                    <td className="py-2 text-right font-semibold text-[#0F172A]">
                      {formatAmount(s.after)}
                    </td>
                  </tr>
                ))}
                {calc.taxRate > 0 && (
                  <tr>
                    <td className="py-2 font-sans text-[#475569]">Sales Tax</td>
                    <td className="py-2 text-right text-[#475569]">+{calc.taxRate}%</td>
                    <td className="py-2 text-right text-[#475569]">
                      +{formatAmount(calc.taxAmount)}
                    </td>
                    <td className="py-2 text-right font-bold text-[#2563EB]">
                      {formatAmount(calc.grandTotal)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={handleCopy} className="btn-secondary text-xs">
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Summary
            </button>
            <button type="button" onClick={handleReset} className="btn-secondary text-xs">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
