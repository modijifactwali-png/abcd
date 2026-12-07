import React, { useMemo, useState } from 'react';
import { Copy, RotateCcw } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import { useCurrency, type CurrencyCode } from '../../lib/currency';
import { CurrencySelector } from '../../components/CurrencySelector';

function formatNum(n: number, d = 2): string {
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

/* ============================================================================
 * 7. Tax Calculator (Multi-Country Progressive Income Tax Estimator)
 * ==========================================================================*/
interface TaxBracket {
  upTo: number | null;
  rate: number;
}

interface CountryTaxPreset {
  name: string;
  defaultIncome: string;
  defaultDeduction: string;
  marriedDeduction?: string;
  brackets: TaxBracket[];
  marriedBrackets?: TaxBracket[];
}

const TAX_PRESETS: Record<CurrencyCode, CountryTaxPreset> = {
  USD: {
    name: 'US Federal Brackets',
    defaultIncome: '85000',
    defaultDeduction: '14600',
    marriedDeduction: '29200',
    brackets: [
      { upTo: 11600, rate: 10 },
      { upTo: 47150, rate: 12 },
      { upTo: 100525, rate: 22 },
      { upTo: 191950, rate: 24 },
      { upTo: 243725, rate: 32 },
      { upTo: 609350, rate: 35 },
      { upTo: null, rate: 37 },
    ],
    marriedBrackets: [
      { upTo: 23200, rate: 10 },
      { upTo: 94300, rate: 12 },
      { upTo: 201050, rate: 22 },
      { upTo: 383900, rate: 24 },
      { upTo: 487450, rate: 32 },
      { upTo: 731200, rate: 35 },
      { upTo: null, rate: 37 },
    ],
  },
  INR: {
    name: 'India New Tax Regime Slabs',
    defaultIncome: '1200000',
    defaultDeduction: '75000',
    brackets: [
      { upTo: 300000, rate: 0 },
      { upTo: 700000, rate: 5 },
      { upTo: 1000000, rate: 10 },
      { upTo: 1200000, rate: 15 },
      { upTo: 1500000, rate: 20 },
      { upTo: null, rate: 30 },
    ],
  },
  GBP: {
    name: 'UK Income Tax Bands (England/Wales/NI)',
    defaultIncome: '55000',
    defaultDeduction: '12570',
    brackets: [
      { upTo: 37700, rate: 20 },
      { upTo: 112570, rate: 40 },
      { upTo: null, rate: 45 },
    ],
  },
  EUR: {
    name: 'Eurozone Illustrative Progressive Bands',
    defaultIncome: '60000',
    defaultDeduction: '11600',
    brackets: [
      { upTo: 17000, rate: 14 },
      { upTo: 55000, rate: 30 },
      { upTo: 250000, rate: 42 },
      { upTo: null, rate: 45 },
    ],
  },
  CAD: {
    name: 'Canada Federal Tax Brackets',
    defaultIncome: '90000',
    defaultDeduction: '15705',
    brackets: [
      { upTo: 55867, rate: 15 },
      { upTo: 111733, rate: 20.5 },
      { upTo: 173205, rate: 26 },
      { upTo: 246752, rate: 29 },
      { upTo: null, rate: 33 },
    ],
  },
  AUD: {
    name: 'Australia Resident Tax Brackets',
    defaultIncome: '95000',
    defaultDeduction: '0',
    brackets: [
      { upTo: 18200, rate: 0 },
      { upTo: 45000, rate: 16 },
      { upTo: 135000, rate: 30 },
      { upTo: 190000, rate: 37 },
      { upTo: null, rate: 45 },
    ],
  },
};

export function TaxCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const preset = TAX_PRESETS[code];
  const [grossIncome, setGrossIncome] = useState(preset.defaultIncome);
  const [filingStatus, setFilingStatus] = useState<'single' | 'married'>('single');
  const [deduction, setDeduction] = useState(preset.defaultDeduction);
  const [extraCredits, setExtraCredits] = useState('0');

  const handleCurrencyChange = (next: CurrencyCode) => {
    setCurrency(next);
    const nextPreset = TAX_PRESETS[next];
    setFilingStatus('single');
    setGrossIncome(nextPreset.defaultIncome);
    setDeduction(nextPreset.defaultDeduction);
    setExtraCredits('0');
  };

  const handleStatusChange = (status: 'single' | 'married') => {
    setFilingStatus(status);
    setDeduction(status === 'married' && preset.marriedDeduction ? preset.marriedDeduction : preset.defaultDeduction);
  };

  const result = useMemo(() => {
    if (!grossIncome.trim()) return { status: 'empty' as const };
    const gross = parseFloat(grossIncome);
    const ded = parseFloat(deduction || '0');
    const cred = parseFloat(extraCredits || '0');
    if (!Number.isFinite(gross) || !Number.isFinite(ded) || !Number.isFinite(cred) || gross < 0 || ded < 0 || cred < 0) {
      return { status: 'error' as const, error: 'Enter valid non-negative income, deduction, and credit values.' };
    }
    const taxable = Math.max(0, gross - ded);
    const brackets =
      filingStatus === 'married' && preset.marriedBrackets ? preset.marriedBrackets : preset.brackets;
    let prev = 0;
    let rawTax = 0;
    let marginalRate = brackets[0].rate;
    const breakdown: { range: string; rate: number; taxedAmount: number; tax: number }[] = [];

    for (const b of brackets) {
      const upper = b.upTo ?? Infinity;
      if (taxable > prev) {
        const slice = Math.min(taxable, upper) - prev;
        const tax = slice * (b.rate / 100);
        rawTax += tax;
        marginalRate = b.rate;
        breakdown.push({
          range: b.upTo
            ? `${formatAmount(prev, 0)} – ${formatAmount(b.upTo, 0)}`
            : `Over ${formatAmount(prev, 0)}`,
          rate: b.rate,
          taxedAmount: slice,
          tax,
        });
      }
      if (b.upTo === null || taxable <= b.upTo) break;
      prev = b.upTo;
    }

    const totalTax = Math.max(0, rawTax - cred);
    const netIncome = Math.max(0, gross - totalTax);
    const effectiveRate = gross > 0 ? (totalTax / gross) * 100 : 0;

    return { status: 'ok' as const, taxable, totalTax, netIncome, effectiveRate, marginalRate, breakdown };
  }, [grossIncome, filingStatus, deduction, extraCredits, preset, formatAmount]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={handleCurrencyChange} id="tax-currency" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="tax-gross" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Annual Gross Income ({currency.symbol})
          </label>
          <input id="tax-gross" type="number" min="0" value={grossIncome} onChange={(e) => setGrossIncome(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="tax-status" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Tax Schedule
          </label>
          {preset.marriedBrackets ? (
            <select id="tax-status" value={filingStatus} onChange={(e) => handleStatusChange(e.target.value as 'single' | 'married')} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]">
              <option value="single">US Single</option>
              <option value="married">US Married Filing Jointly</option>
            </select>
          ) : (
            <div className="flex h-[42px] items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#475569] truncate">
              {preset.name}
            </div>
          )}
        </div>
        <div>
          <label htmlFor="tax-ded" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Deductions / Allowance ({currency.symbol})
          </label>
          <input id="tax-ded" type="number" min="0" value={deduction} onChange={(e) => setDeduction(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="tax-cred" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Tax Credits / Rebates ({currency.symbol})
          </label>
          <input id="tax-cred" type="number" min="0" value={extraCredits} onChange={(e) => setExtraCredits(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]" />
        </div>
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Estimated Tax</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.totalTax)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">After-Tax Income</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#16A34A] mt-1">{formatAmount(result.netIncome)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Effective Tax Rate</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.effectiveRate, 2)}%</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Marginal Bracket</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{result.marginalRate}%</p>
            </div>
          </div>

          {result.breakdown.length > 0 && (
            <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
              <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wider text-[#475569]">
                {preset.name} — Taxable Income: {formatAmount(result.taxable)}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FFFFFF] border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Taxable Range</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Rate</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Income in Bracket</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Tax</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums text-xs">
                    {result.breakdown.map((b) => (
                      <tr key={b.range} className="bg-[#FFFFFF]">
                        <td className="px-4 py-2.5 text-[#0F172A]">{b.range}</td>
                        <td className="px-4 py-2.5 text-right text-[#475569]">{b.rate}%</td>
                        <td className="px-4 py-2.5 text-right text-[#0F172A]">{formatAmount(b.taxedAmount)}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-[#0F172A]">{formatAmount(b.tax)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <p className="text-xs text-[#64748B]">
            For planning estimates only; excludes state, provincial, cess/surcharge, or payroll contributions. Consult a qualified tax advisor for official filings.
          </p>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 8. Profit Margin Calculator
 * ==========================================================================*/
export function ProfitMarginCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [mode, setMode] = useState<'margin' | 'target'>('margin');
  const [cost, setCost] = useState('45');
  const [revenue, setRevenue] = useState('75');
  const [targetMargin, setTargetMargin] = useState('40');

  const result = useMemo(() => {
    const c = parseFloat(cost);
    if (!cost.trim()) return { status: 'empty' as const };
    if (!Number.isFinite(c) || c < 0) return { status: 'error' as const, error: 'Enter a valid non-negative cost.' };

    if (mode === 'margin') {
      if (!revenue.trim()) return { status: 'empty' as const };
      const rev = parseFloat(revenue);
      if (!Number.isFinite(rev) || rev <= 0) return { status: 'error' as const, error: 'Enter a positive selling price / revenue.' };
      const profit = rev - c;
      const marginPct = (profit / rev) * 100;
      const markupPct = c > 0 ? (profit / c) * 100 : Infinity;
      return { status: 'ok' as const, cost: c, revenue: rev, profit, marginPct, markupPct };
    }

    if (!targetMargin.trim()) return { status: 'empty' as const };
    const m = parseFloat(targetMargin);
    if (!Number.isFinite(m) || m < 0 || m >= 100) {
      return { status: 'error' as const, error: 'Target gross margin must be between 0% and 99.9%.' };
    }
    const rev = c / (1 - m / 100);
    const profit = rev - c;
    const markupPct = c > 0 ? (profit / c) * 100 : Infinity;
    if (!Number.isFinite(rev) || !Number.isFinite(profit)) {
      return { status: 'error' as const, error: 'Values are too large to calculate accurately.' };
    }
    return { status: 'ok' as const, cost: c, revenue: rev, profit, marginPct: m, markupPct };
  }, [mode, cost, revenue, targetMargin]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="pm-currency" />

      <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        <button type="button" onClick={() => setMode('margin')} className={`px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer ${mode === 'margin' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
          Calculate Margin &amp; Markup
        </button>
        <button type="button" onClick={() => setMode('target')} className={`px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer ${mode === 'target' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
          Find Selling Price from Target Margin
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pm-cost" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Cost Price ({currency.symbol})
          </label>
          <input id="pm-cost" type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        {mode === 'margin' ? (
          <div>
            <label htmlFor="pm-rev" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Selling Price / Revenue ({currency.symbol})
            </label>
            <input id="pm-rev" type="number" min="0" step="0.01" value={revenue} onChange={(e) => setRevenue(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
          </div>
        ) : (
          <div>
            <label htmlFor="pm-target" className="block text-sm font-medium text-[#0F172A] mb-1.5">Target Profit Margin (%)</label>
            <input id="pm-target" type="number" min="0" max="99.9" step="0.1" value={targetMargin} onChange={(e) => setTargetMargin(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
          </div>
        )}
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Gross Margin</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.marginPct, 2)}%</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Gross Profit</p>
            <p className={`text-2xl font-bold font-mono tabular-nums mt-1 ${result.profit >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
              {formatAmount(result.profit)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Selling Price</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.revenue)}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Markup</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">
              {Number.isFinite(result.markupPct) ? `${formatNum(result.markupPct, 2)}%` : '—'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 9. Sales Tax Calculator
 * ==========================================================================*/
export function SalesTaxCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [mode, setMode] = useState<'forward' | 'reverse'>('forward');
  const [price, setPrice] = useState('149.99');
  const [taxRate, setTaxRate] = useState('8.25');

  const result = useMemo(() => {
    if (!price.trim() || !taxRate.trim()) return { status: 'empty' as const };
    const p = parseFloat(price);
    const r = parseFloat(taxRate);
    if (!Number.isFinite(p) || !Number.isFinite(r) || p < 0 || r < 0 || r > 200) {
      return { status: 'error' as const, error: 'Enter a valid non-negative price and tax rate (0–200%).' };
    }
    if (mode === 'forward') {
      const tax = p * (r / 100);
      return { status: 'ok' as const, preTax: p, tax, total: p + tax };
    }
    const preTax = p / (1 + r / 100);
    return { status: 'ok' as const, preTax, tax: p - preTax, total: p };
  }, [mode, price, taxRate]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="st-currency" />

      <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        <button type="button" onClick={() => setMode('forward')} className={`px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer ${mode === 'forward' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
          Add Sales Tax
        </button>
        <button type="button" onClick={() => setMode('reverse')} className={`px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer ${mode === 'reverse' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
          Reverse Sales Tax
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="st-price" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            {mode === 'forward' ? `Pre-Tax Price (${currency.symbol})` : `Total Price Including Tax (${currency.symbol})`}
          </label>
          <input id="st-price" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="st-rate" className="block text-sm font-medium text-[#0F172A] mb-1.5">Sales Tax Rate (%)</label>
          <input id="st-rate" type="number" min="0" max="200" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Pre-Tax Subtotal</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.preTax)}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Sales Tax ({taxRate}%)</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">{formatAmount(result.tax)}</p>
          </div>
          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Final Total</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.total)}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 10. Date Difference Calculator
 * ==========================================================================*/
export function DateDifferenceCalculatorTool() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState(todayIso);
  const [includeEnd, setIncludeEnd] = useState(false);

  const result = useMemo(() => {
    if (!startDate || !endDate) return { status: 'empty' as const };
    const s = new Date(`${startDate}T00:00:00Z`);
    const e = new Date(`${endDate}T00:00:00Z`);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
      return { status: 'error' as const, error: 'Please pick valid start and end dates.' };
    }
    const swapped = s.getTime() > e.getTime();
    const d1 = swapped ? e : s;
    const d2 = new Date((swapped ? s : e).getTime() + (includeEnd ? 86400000 : 0));

    let years = d2.getUTCFullYear() - d1.getUTCFullYear();
    let months = d2.getUTCMonth() - d1.getUTCMonth();
    let days = d2.getUTCDate() - d1.getUTCDate();
    if (days < 0) {
      const prevMonthDays = new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), 0)).getUTCDate();
      days += prevMonthDays;
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const totalDays = Math.round((d2.getTime() - d1.getTime()) / 86400000);
    const weeks = Math.floor(totalDays / 7);
    const remDays = totalDays % 7;

    let weekdays = 0;
    const cursor = new Date(d1.getTime());
    const limit = Math.min(totalDays, 36600);
    for (let i = 0; i < limit; i++) {
      const dow = cursor.getUTCDay();
      if (dow !== 0 && dow !== 6) weekdays++;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return {
      status: 'ok' as const,
      swapped,
      years,
      months,
      days,
      totalDays,
      weeks,
      remDays,
      weekdays: totalDays <= 36600 ? weekdays : null,
      hours: totalDays * 24,
    };
  }, [startDate, endDate, includeEnd]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dd-start" className="block text-sm font-medium text-[#0F172A] mb-1.5">Start Date</label>
          <input id="dd-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="dd-end" className="block text-sm font-medium text-[#0F172A] mb-1.5">End Date</label>
          <input id="dd-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-sm text-[#475569] cursor-pointer">
        <input type="checkbox" checked={includeEnd} onChange={(e) => setIncludeEnd(e.target.checked)} className="rounded border-[#CBD5E1] text-[#2563EB]" />
        Include end date in count (+1 day)
      </label>

      {result.status === 'ok' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Exact Duration</p>
            <p className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1 font-mono tabular-nums">
              {result.years} yr, {result.months} mo, {result.days} d
            </p>
            {result.swapped && <p className="text-xs text-[#64748B] mt-1">Start date is after end date; showing absolute difference.</p>}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs text-[#64748B]">Total Days</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{result.totalDays.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs text-[#64748B]">Weeks + Days</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{result.weeks}w {result.remDays}d</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs text-[#64748B]">Weekdays (Mon–Fri)</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
                {result.weekdays !== null ? result.weekdays.toLocaleString() : '100+ yrs'}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs text-[#64748B]">Total Hours</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{result.hours.toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 11. Time Calculator
 * ==========================================================================*/
export function TimeCalculatorTool() {
  const [mode, setMode] = useState<'math' | 'clock'>('math');
  const [op, setOp] = useState<'add' | 'sub'>('add');
  const [h1, setH1] = useState('2');
  const [m1, setM1] = useState('45');
  const [s1, setS1] = useState('30');
  const [h2, setH2] = useState('1');
  const [m2, setM2] = useState('30');
  const [s2, setS2] = useState('45');
  const [startClock, setStartClock] = useState('09:15');
  const [endClock, setEndClock] = useState('17:45');

  const result = useMemo(() => {
    if (mode === 'math') {
      const t1 = (parseInt(h1 || '0', 10) || 0) * 3600 + (parseInt(m1 || '0', 10) || 0) * 60 + (parseInt(s1 || '0', 10) || 0);
      const t2 = (parseInt(h2 || '0', 10) || 0) * 3600 + (parseInt(m2 || '0', 10) || 0) * 60 + (parseInt(s2 || '0', 10) || 0);
      const diff = op === 'add' ? t1 + t2 : t1 - t2;
      const sign = diff < 0 ? '-' : '';
      const abs = Math.abs(diff);
      const hrs = Math.floor(abs / 3600);
      const mins = Math.floor((abs % 3600) / 60);
      const secs = abs % 60;
      return {
        status: 'ok' as const,
        formatted: `${sign}${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`,
        decimalHours: diff / 3600,
        totalMinutes: diff / 60,
        totalSeconds: diff,
      };
    }
    const [sh, sm] = startClock.split(':').map(Number);
    const [eh, em] = endClock.split(':').map(Number);
    if (!Number.isFinite(sh) || !Number.isFinite(sm) || !Number.isFinite(eh) || !Number.isFinite(em)) {
      return { status: 'error' as const, error: 'Select valid start and end times.' };
    }
    let diffMins = eh * 60 + em - (sh * 60 + sm);
    if (diffMins < 0) diffMins += 24 * 60;
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return {
      status: 'ok' as const,
      formatted: `${hrs}h ${String(mins).padStart(2, '0')}m`,
      decimalHours: diffMins / 60,
      totalMinutes: diffMins,
      totalSeconds: diffMins * 60,
    };
  }, [mode, op, h1, m1, s1, h2, m2, s2, startClock, endClock]);

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        <button type="button" onClick={() => setMode('math')} className={`px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer ${mode === 'math' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
          Add / Subtract Durations
        </button>
        <button type="button" onClick={() => setMode('clock')} className={`px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer ${mode === 'clock' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
          Time Between Clock Hours
        </button>
      </div>

      {mode === 'math' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="tc-h1" className="block text-xs font-medium text-[#64748B] mb-1">Hours 1</label>
              <input id="tc-h1" type="number" min="0" value={h1} onChange={(e) => setH1(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label htmlFor="tc-m1" className="block text-xs font-medium text-[#64748B] mb-1">Minutes 1</label>
              <input id="tc-m1" type="number" min="0" value={m1} onChange={(e) => setM1(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label htmlFor="tc-s1" className="block text-xs font-medium text-[#64748B] mb-1">Seconds 1</label>
              <input id="tc-s1" type="number" min="0" value={s1} onChange={(e) => setS1(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
            </div>
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={() => setOp('add')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold border cursor-pointer ${op === 'add' ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] text-[#475569]'}`}>
              + Add
            </button>
            <button type="button" onClick={() => setOp('sub')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold border cursor-pointer ${op === 'sub' ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] text-[#475569]'}`}>
              − Subtract
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="tc-h2" className="block text-xs font-medium text-[#64748B] mb-1">Hours 2</label>
              <input id="tc-h2" type="number" min="0" value={h2} onChange={(e) => setH2(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label htmlFor="tc-m2" className="block text-xs font-medium text-[#64748B] mb-1">Minutes 2</label>
              <input id="tc-m2" type="number" min="0" value={m2} onChange={(e) => setM2(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label htmlFor="tc-s2" className="block text-xs font-medium text-[#64748B] mb-1">Seconds 2</label>
              <input id="tc-s2" type="number" min="0" value={s2} onChange={(e) => setS2(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tc-start" className="block text-sm font-medium text-[#0F172A] mb-1.5">Start Time</label>
            <input id="tc-start" type="time" value={startClock} onChange={(e) => setStartClock(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="tc-end" className="block text-sm font-medium text-[#0F172A] mb-1.5">End Time</label>
            <input id="tc-end" type="time" value={endClock} onChange={(e) => setEndClock(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono" />
          </div>
        </div>
      )}

      {result.status === 'ok' && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Result Duration</p>
            <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{result.formatted}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Decimal Hours</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.decimalHours, 3)} h</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Minutes</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.totalMinutes, 2)} m</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 12. Average Calculator
 * ==========================================================================*/
export function AverageCalculatorTool() {
  const { showToast } = useToast();
  const [raw, setRaw] = useState('12, 18, 24, 24, 30, 42, 50');

  const result = useMemo(() => {
    const tokens = raw
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return { status: 'empty' as const };
    const nums = tokens.map(Number);
    if (nums.some((n) => !Number.isFinite(n))) {
      return { status: 'error' as const, error: 'Enter only valid numbers separated by commas, spaces, or new lines.' };
    }
    const count = nums.length;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / count;
    const sorted = [...nums].sort((a, b) => a - b);
    const median = count % 2 === 1 ? sorted[(count - 1) / 2] : (sorted[count / 2 - 1] + sorted[count / 2]) / 2;
    const min = sorted[0];
    const max = sorted[count - 1];
    const range = max - min;
    const variance = nums.reduce((acc, n) => acc + Math.pow(n - mean, 2), 0) / count;
    const stdDev = Math.sqrt(variance);

    const freq = new Map<number, number>();
    let maxFreq = 0;
    for (const n of nums) {
      const f = (freq.get(n) ?? 0) + 1;
      freq.set(n, f);
      if (f > maxFreq) maxFreq = f;
    }
    const modes = maxFreq > 1 ? Array.from(freq.entries()).filter(([, f]) => f === maxFreq).map(([k]) => k) : [];

    return { status: 'ok' as const, count, sum, mean, median, modes, min, max, range, stdDev };
  }, [raw]);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="avg-input" className="text-sm font-medium text-[#0F172A]">Numbers (comma, space, or newline separated)</label>
          <button
            type="button"
            onClick={() => setRaw('')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
        <textarea
          id="avg-input"
          rows={4}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="e.g. 10, 20, 30, 40"
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>

      {result.status === 'error' && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Mean (Average)</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.mean, 4)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Median</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.median, 4)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Sum</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.sum, 4)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Count</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{result.count}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-xs text-[#64748B]">Mode</p>
              <p className="text-sm font-semibold font-mono text-[#0F172A] mt-0.5">
                {result.modes.length > 0 ? result.modes.join(', ') : 'None'}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-xs text-[#64748B]">Minimum</p>
              <p className="text-sm font-semibold font-mono text-[#0F172A] mt-0.5">{formatNum(result.min, 4)}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-xs text-[#64748B]">Maximum</p>
              <p className="text-sm font-semibold font-mono text-[#0F172A] mt-0.5">{formatNum(result.max, 4)}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-xs text-[#64748B]">Std. Deviation (Pop)</p>
              <p className="text-sm font-semibold font-mono text-[#0F172A] mt-0.5">{formatNum(result.stdDev, 4)}</p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(
                  `Mean: ${formatNum(result.mean, 4)}, Median: ${formatNum(result.median, 4)}, Sum: ${result.sum}, Count: ${result.count}, Min: ${result.min}, Max: ${result.max}, StdDev: ${formatNum(result.stdDev, 4)}`
                );
                showToast('Statistics copied.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Statistics
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
