import React, { useMemo, useState } from 'react';
import { Copy, RotateCcw } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import { useCurrency } from '../../lib/currency';
import { CurrencySelector } from '../../components/CurrencySelector';

function formatNum(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/* ============================================================================
 * 1. BMI Calculator
 * ==========================================================================*/
export function BmiCalculatorTool() {
  const { showToast } = useToast();
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('175');
  const [weightLb, setWeightLb] = useState('154');
  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('9');

  const result = useMemo(() => {
    let wKg = 0;
    let hM = 0;
    if (unit === 'metric') {
      const w = parseFloat(weightKg);
      const h = parseFloat(heightCm);
      if (!weightKg.trim() || !heightCm.trim()) return { status: 'empty' as const };
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
        return { status: 'error' as const, error: 'Enter positive weight and height values.' };
      }
      wKg = w;
      hM = h / 100;
    } else {
      const w = parseFloat(weightLb);
      const ft = parseFloat(heightFt);
      const inc = parseFloat(heightIn || '0');
      if (!weightLb.trim() || !heightFt.trim()) return { status: 'empty' as const };
      if (!Number.isFinite(w) || !Number.isFinite(ft) || !Number.isFinite(inc) || w <= 0 || ft < 0 || inc < 0 || ft * 12 + inc <= 0) {
        return { status: 'error' as const, error: 'Enter valid pounds, feet, and inches.' };
      }
      wKg = w * 0.45359237;
      hM = (ft * 12 + inc) * 0.0254;
    }

    const bmi = wKg / (hM * hM);
    let category = 'Normal weight';
    let colorClass = 'text-[#16A34A]';
    if (bmi < 18.5) {
      category = 'Underweight';
      colorClass = 'text-[#2563EB]';
    } else if (bmi < 25) {
      category = 'Normal weight';
      colorClass = 'text-[#16A34A]';
    } else if (bmi < 30) {
      category = 'Overweight';
      colorClass = 'text-[#D97706]';
    } else {
      category = 'Obesity';
      colorClass = 'text-[#DC2626]';
    }

    const minHealthyKg = 18.5 * hM * hM;
    const maxHealthyKg = 24.9 * hM * hM;
    const markerPct = Math.min(100, Math.max(0, ((bmi - 12) / 28) * 100));

    return {
      status: 'ok' as const,
      bmi,
      category,
      colorClass,
      minHealthy: unit === 'metric' ? `${formatNum(minHealthyKg, 1)} kg` : `${formatNum(minHealthyKg / 0.45359237, 1)} lb`,
      maxHealthy: unit === 'metric' ? `${formatNum(maxHealthyKg, 1)} kg` : `${formatNum(maxHealthyKg / 0.45359237, 1)} lb`,
      markerPct,
    };
  }, [unit, weightKg, heightCm, weightLb, heightFt, heightIn]);

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        {(['metric', 'imperial'] as const).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => setUnit(u)}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              unit === u ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs border border-[#E2E8F0]' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {u === 'metric' ? 'Metric (kg / cm)' : 'Imperial (lb / ft-in)'}
          </button>
        ))}
      </div>

      {unit === 'metric' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bmi-w-kg" className="block text-sm font-medium text-[#0F172A] mb-1.5">Weight (kg)</label>
            <input
              id="bmi-w-kg"
              type="number"
              min="1"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label htmlFor="bmi-h-cm" className="block text-sm font-medium text-[#0F172A] mb-1.5">Height (cm)</label>
            <input
              id="bmi-h-cm"
              type="number"
              min="30"
              step="0.1"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="bmi-w-lb" className="block text-sm font-medium text-[#0F172A] mb-1.5">Weight (lb)</label>
            <input
              id="bmi-w-lb"
              type="number"
              min="1"
              step="0.1"
              value={weightLb}
              onChange={(e) => setWeightLb(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label htmlFor="bmi-h-ft" className="block text-sm font-medium text-[#0F172A] mb-1.5">Height (feet)</label>
            <input
              id="bmi-h-ft"
              type="number"
              min="0"
              step="1"
              value={heightFt}
              onChange={(e) => setHeightFt(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label htmlFor="bmi-h-in" className="block text-sm font-medium text-[#0F172A] mb-1.5">Height (inches)</label>
            <input
              id="bmi-h-in"
              type="number"
              min="0"
              max="11.9"
              step="0.1"
              value={heightIn}
              onChange={(e) => setHeightIn(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
        </div>
      )}

      {result.status === 'error' && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Body Mass Index</p>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-4xl font-bold font-mono tabular-nums text-[#0F172A]">{formatNum(result.bmi, 1)}</span>
                <span className={`text-base font-semibold ${result.colorClass}`}>{result.category}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(`BMI: ${formatNum(result.bmi, 1)} (${result.category})`);
                showToast('BMI summary copied.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Result
            </button>
          </div>

          <div>
            <div className="relative h-3 rounded-full overflow-hidden bg-gradient-to-r from-[#3B82F6] via-[#16A34A] via-50% to-[#DC2626]">
              <div
                className="absolute top-0 bottom-0 w-1 bg-[#0F172A]"
                style={{ left: `calc(${result.markerPct}% - 2px)` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-[#64748B] mt-1.5">
              <span>12</span>
              <span>18.5</span>
              <span>25.0</span>
              <span>30.0</span>
              <span>40+</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
              <p className="text-xs text-[#64748B]">Healthy Weight Range (BMI 18.5–24.9)</p>
              <p className="text-base font-semibold font-mono tabular-nums text-[#0F172A] mt-0.5">
                {result.minHealthy} – {result.maxHealthy}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5">
              <p className="text-xs text-[#64748B]">Note</p>
              <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                BMI is a general screening indicator and does not directly measure body fat or muscle composition.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. Loan EMI Calculator
 * ==========================================================================*/
export function LoanEmiCalculatorTool() {
  const { showToast } = useToast();
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [principal, setPrincipal] = useState('250000');
  const [annualRate, setAnnualRate] = useState('7.5');
  const [tenure, setTenure] = useState('15');
  const [tenureUnit, setTenureUnit] = useState<'years' | 'months'>('years');

  const result = useMemo(() => {
    if (!principal.trim() || !annualRate.trim() || !tenure.trim()) return { status: 'empty' as const };
    const P = parseFloat(principal);
    const annual = parseFloat(annualRate);
    const tVal = parseFloat(tenure);
    if (!Number.isFinite(P) || !Number.isFinite(annual) || !Number.isFinite(tVal) || P <= 0 || annual < 0 || annual > 100 || tVal <= 0) {
      return { status: 'error' as const, error: 'Enter a positive loan amount, interest rate between 0% and 100%, and positive tenure.' };
    }
    const months = Math.max(1, Math.round(tenureUnit === 'years' ? tVal * 12 : tVal));
    if (months > 1200) {
      return { status: 'error' as const, error: 'Loan tenure cannot exceed 100 years (1,200 months).' };
    }
    const r = annual / 12 / 100;
    const growth = r === 0 ? 1 : Math.pow(1 + r, months);
    const emi = r === 0 ? P / months : (P * r * growth) / (growth - 1);
    const totalPayment = emi * months;
    const totalInterest = totalPayment - P;

    if (!Number.isFinite(emi) || !Number.isFinite(totalPayment) || !Number.isFinite(totalInterest)) {
      return { status: 'error' as const, error: 'Values are too large to calculate accurately. Try a lower interest rate or shorter tenure.' };
    }

    const yearly: { year: number; principalPaid: number; interestPaid: number; balance: number }[] = [];
    let balance = P;
    let yrPrincipal = 0;
    let yrInterest = 0;
    for (let m = 1; m <= months; m++) {
      const interest = balance * r;
      const princ = Math.min(balance, emi - interest);
      balance = Math.max(0, balance - princ);
      yrPrincipal += princ;
      yrInterest += interest;
      if (m % 12 === 0 || m === months) {
        yearly.push({
          year: Math.ceil(m / 12),
          principalPaid: yrPrincipal,
          interestPaid: yrInterest,
          balance,
        });
        yrPrincipal = 0;
        yrInterest = 0;
      }
    }

    return {
      status: 'ok' as const,
      emi,
      totalInterest,
      totalPayment,
      months,
      monthlyRatePct: r * 100,
      principalPct: totalPayment > 0 ? Math.min(100, Math.max(0, (P / totalPayment) * 100)) : 100,
      yearly,
    };
  }, [principal, annualRate, tenure, tenureUnit]);

  const handleReset = () => {
    setPrincipal('250000');
    setAnnualRate('7.5');
    setTenure('15');
    setTenureUnit('years');
  };

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="emi-currency" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="emi-principal" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Loan Amount ({currency.symbol})
          </label>
          <input
            id="emi-principal"
            type="number"
            min="1"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="emi-rate" className="block text-sm font-medium text-[#0F172A] mb-1.5">Annual Interest Rate (%)</label>
          <input
            id="emi-rate"
            type="number"
            min="0"
            max="100"
            step="0.05"
            value={annualRate}
            onChange={(e) => setAnnualRate(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="emi-tenure" className="block text-sm font-medium text-[#0F172A] mb-1.5">Loan Tenure</label>
          <div className="flex gap-2">
            <input
              id="emi-tenure"
              type="number"
              min="1"
              max={tenureUnit === 'years' ? 100 : 1200}
              value={tenure}
              onChange={(e) => setTenure(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
            <select
              aria-label="Tenure unit"
              value={tenureUnit}
              onChange={(e) => setTenureUnit(e.target.value as 'years' | 'months')}
              className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2.5 text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            >
              <option value="years">Years</option>
              <option value="months">Months</option>
            </select>
          </div>
        </div>
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Monthly EMI</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.emi)}</p>
              <p className="text-xs text-[#64748B] mt-1">{result.months} monthly payments</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Interest</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.totalInterest)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Payable</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.totalPayment)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-[#475569] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="font-semibold text-[#0F172A]">Formula:</strong>{' '}
              <code className="font-mono text-[#0F172A]">EMI = [P × r × (1 + r)^n] ÷ [(1 + r)^n − 1]</code>
            </span>
            <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
              r = {formatNum(result.monthlyRatePct, 4)}%/mo · n = {result.months}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-[#475569]">
              <span>Principal ({formatNum(result.principalPct, 1)}%)</span>
              <span>Interest ({formatNum(100 - result.principalPct, 1)}%)</span>
            </div>
            <div className="h-3 rounded-full bg-[#E2E8F0] overflow-hidden flex">
              <div className="bg-[#2563EB]" style={{ width: `${result.principalPct}%` }} />
              <div className="bg-[#93C5FD]" style={{ width: `${100 - result.principalPct}%` }} />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(
                  `Monthly EMI (${code}): ${formatAmount(result.emi)} | Total Interest: ${formatAmount(result.totalInterest)} | Total Payable: ${formatAmount(result.totalPayment)}`
                );
                showToast('EMI summary copied.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Summary
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Yearly Amortization Schedule ({code})
            </div>
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FFFFFF] border-b border-[#E2E8F0] text-xs text-[#64748B] sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Year</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Principal Paid</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Interest Paid</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Ending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums text-xs">
                  {result.yearly.map((row) => (
                    <tr key={row.year} className="bg-[#FFFFFF]">
                      <td className="px-4 py-2.5 text-[#0F172A] font-semibold">Year {row.year}</td>
                      <td className="px-4 py-2.5 text-right text-[#0F172A]">{formatAmount(row.principalPaid)}</td>
                      <td className="px-4 py-2.5 text-right text-[#64748B]">{formatAmount(row.interestPaid)}</td>
                      <td className="px-4 py-2.5 text-right text-[#0F172A]">{formatAmount(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. SIP Calculator
 * ==========================================================================*/
export function SipCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [monthly, setMonthly] = useState('500');
  const [rate, setRate] = useState('12');
  const [years, setYears] = useState('10');

  const result = useMemo(() => {
    if (!monthly.trim() || !rate.trim() || !years.trim()) return { status: 'empty' as const };
    const p = parseFloat(monthly);
    const rAnnual = parseFloat(rate);
    const y = parseFloat(years);
    if (!Number.isFinite(p) || !Number.isFinite(rAnnual) || !Number.isFinite(y) || p <= 0 || rAnnual < 0 || rAnnual > 100 || y <= 0 || y > 80) {
      return { status: 'error' as const, error: 'Enter a positive investment amount, return rate between 0% and 100%, and 1–80 years.' };
    }
    const i = rAnnual / 12 / 100;
    const totalMonths = Math.round(y * 12);
    const calcFv = (n: number) => (i === 0 ? p * n : p * ((Math.pow(1 + i, n) - 1) / i) * (1 + i));
    const maturity = calcFv(totalMonths);
    const invested = p * totalMonths;
    const gain = maturity - invested;
    if (!Number.isFinite(maturity) || !Number.isFinite(gain)) {
      return { status: 'error' as const, error: 'Projected value exceeds displayable bounds. Try a lower return rate or shorter duration.' };
    }

    const breakdown: { year: number; invested: number; value: number; gain: number }[] = [];
    for (let yr = 1; yr <= Math.ceil(y); yr++) {
      const m = Math.min(totalMonths, yr * 12);
      const val = calcFv(m);
      const inv = p * m;
      breakdown.push({ year: yr, invested: inv, value: val, gain: val - inv });
    }

    return { status: 'ok' as const, invested, gain, maturity, breakdown };
  }, [monthly, rate, years]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="sip-currency" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="sip-monthly" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Monthly Investment ({currency.symbol})
          </label>
          <input
            id="sip-monthly"
            type="number"
            min="1"
            value={monthly}
            onChange={(e) => setMonthly(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="sip-rate" className="block text-sm font-medium text-[#0F172A] mb-1.5">Expected Annual Return (%)</label>
          <input
            id="sip-rate"
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="sip-years" className="block text-sm font-medium text-[#0F172A] mb-1.5">Time Period (Years)</label>
          <input
            id="sip-years"
            type="number"
            min="1"
            max="80"
            value={years}
            onChange={(e) => setYears(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Invested</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.invested)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">Estimated Returns</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#16A34A] mt-1">{formatAmount(result.gain)}</p>
            </div>
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Total Maturity Value</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.maturity)}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Year-by-Year Growth Projection ({code})
            </div>
            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FFFFFF] border-b border-[#E2E8F0] text-xs text-[#64748B] sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Year</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Invested</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Estimated Gain</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Portfolio Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums text-xs">
                  {result.breakdown.map((row) => (
                    <tr key={row.year} className="bg-[#FFFFFF]">
                      <td className="px-4 py-2.5 font-semibold text-[#0F172A]">Year {row.year}</td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">{formatAmount(row.invested)}</td>
                      <td className="px-4 py-2.5 text-right text-[#16A34A]">{formatAmount(row.gain)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#0F172A]">{formatAmount(row.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. Compound Interest Calculator
 * ==========================================================================*/
export function CompoundInterestCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [principal, setPrincipal] = useState('10000');
  const [monthlyAdd, setMonthlyAdd] = useState('200');
  const [rate, setRate] = useState('8');
  const [years, setYears] = useState('10');
  const [freq, setFreq] = useState('12');

  const result = useMemo(() => {
    if (!principal.trim() || !rate.trim() || !years.trim()) return { status: 'empty' as const };
    const P = parseFloat(principal);
    const pmt = parseFloat(monthlyAdd || '0');
    const ratePct = parseFloat(rate);
    const r = ratePct / 100;
    const t = parseFloat(years);
    const n = parseInt(freq, 10);
    if (!Number.isFinite(P) || !Number.isFinite(pmt) || !Number.isFinite(ratePct) || !Number.isFinite(t) || P < 0 || pmt < 0 || ratePct < 0 || ratePct > 100 || t <= 0 || t > 100) {
      return { status: 'error' as const, error: 'Enter valid non-negative amounts, interest rate (0–100%), and years (1–100).' };
    }
    const compoundPrincipal = P * Math.pow(1 + r / n, n * t);
    const effMonthlyRate = Math.pow(1 + r / n, n / 12) - 1;
    const months = Math.round(t * 12);
    const futureContrib =
      pmt === 0
        ? 0
        : effMonthlyRate === 0
          ? pmt * months
          : pmt * ((Math.pow(1 + effMonthlyRate, months) - 1) / effMonthlyRate);
    const finalBalance = compoundPrincipal + futureContrib;
    const totalContributed = P + pmt * months;
    const totalInterest = finalBalance - totalContributed;
    const apy = (Math.pow(1 + r / n, n) - 1) * 100;

    if (!Number.isFinite(finalBalance) || !Number.isFinite(totalInterest) || !Number.isFinite(apy)) {
      return { status: 'error' as const, error: 'Result exceeds safe numerical bounds. Try a lower interest rate or shorter period.' };
    }

    return { status: 'ok' as const, finalBalance, totalContributed, totalInterest, apy };
  }, [principal, monthlyAdd, rate, years, freq]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="ci-currency" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label htmlFor="ci-p" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Initial Principal ({currency.symbol})
          </label>
          <input id="ci-p" type="number" min="0" value={principal} onChange={(e) => setPrincipal(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="ci-pmt" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Monthly Contribution ({currency.symbol}, Optional)
          </label>
          <input id="ci-pmt" type="number" min="0" value={monthlyAdd} onChange={(e) => setMonthlyAdd(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="ci-r" className="block text-sm font-medium text-[#0F172A] mb-1.5">Annual Interest Rate (%)</label>
          <input id="ci-r" type="number" min="0" max="100" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="ci-t" className="block text-sm font-medium text-[#0F172A] mb-1.5">Years</label>
          <input id="ci-t" type="number" min="1" max="100" value={years} onChange={(e) => setYears(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ci-f" className="block text-sm font-medium text-[#0F172A] mb-1.5">Compounding Frequency</label>
          <select id="ci-f" value={freq} onChange={(e) => setFreq(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]">
            <option value="1">Annually (1x / year)</option>
            <option value="2">Semi-Annually (2x / year)</option>
            <option value="4">Quarterly (4x / year)</option>
            <option value="12">Monthly (12x / year)</option>
            <option value="365">Daily (365x / year)</option>
          </select>
        </div>
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Future Value</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.finalBalance)}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Contributions</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.totalContributed)}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">Interest Earned</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#16A34A] mt-1">{formatAmount(result.totalInterest)}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Effective APY</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatNum(result.apy, 2)}%</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 5. GST Calculator
 * ==========================================================================*/
export function GstCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [amount, setAmount] = useState('1000');
  const [rate, setRate] = useState('18');

  const result = useMemo(() => {
    if (!amount.trim() || !rate.trim()) return { status: 'empty' as const };
    const a = parseFloat(amount);
    const r = parseFloat(rate);
    if (!Number.isFinite(a) || !Number.isFinite(r) || a < 0 || r < 0 || r > 200) {
      return { status: 'error' as const, error: 'Enter a valid non-negative amount and GST percentage (0–200%).' };
    }
    if (mode === 'exclusive') {
      const gst = (a * r) / 100;
      const total = a + gst;
      return { status: 'ok' as const, net: a, gst, cgst: gst / 2, sgst: gst / 2, total };
    }
    const net = a / (1 + r / 100);
    const gst = a - net;
    return { status: 'ok' as const, net, gst, cgst: gst / 2, sgst: gst / 2, total: a };
  }, [mode, amount, rate]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="gst-currency" />

      <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        <button
          type="button"
          onClick={() => setMode('exclusive')}
          className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            mode === 'exclusive' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          Add GST (Exclusive)
        </button>
        <button
          type="button"
          onClick={() => setMode('inclusive')}
          className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
            mode === 'inclusive' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          Remove GST (Inclusive)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="gst-amt" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            {mode === 'exclusive'
              ? `Net Amount Before GST (${currency.symbol})`
              : `Gross Amount Including GST (${currency.symbol})`}
          </label>
          <input id="gst-amt" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="gst-rate" className="block text-sm font-medium text-[#0F172A] mb-1.5">GST Rate (%)</label>
          <input id="gst-rate" type="number" min="0" max="200" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {['5', '10', '12', '15', '18', '28'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRate(preset)}
                className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md border cursor-pointer ${
                  rate === preset ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Base / Net Price</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.net)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total GST ({rate}%)</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">{formatAmount(result.gst)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">CGST / SGST (50/50)</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#0F172A] mt-1">
                {formatAmount(result.cgst)} + {formatAmount(result.sgst)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Gross Total</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.total)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#475569]">
            <strong className="font-semibold text-[#0F172A]">Formula:</strong>{' '}
            <code className="font-mono text-[#0F172A]">
              {mode === 'exclusive'
                ? 'GST = Net × (Rate ÷ 100) · Gross = Net + GST'
                : 'Net = Gross ÷ (1 + Rate ÷ 100) · GST = Gross − Net'}
            </code>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 6. Salary Calculator
 * ==========================================================================*/
type PayBasis = 'hourly' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'annual';

export function SalaryCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [amount, setAmount] = useState('75000');
  const [basis, setBasis] = useState<PayBasis>('annual');
  const [hoursPerWeek, setHoursPerWeek] = useState('40');
  const [daysPerWeek, setDaysPerWeek] = useState('5');
  const [weeksPerYear, setWeeksPerYear] = useState('52');
  const [deductionPct, setDeductionPct] = useState('22');

  const result = useMemo(() => {
    if (!amount.trim()) return { status: 'empty' as const };
    const val = parseFloat(amount);
    const hpw = parseFloat(hoursPerWeek);
    const dpw = parseFloat(daysPerWeek);
    const wpy = parseFloat(weeksPerYear);
    const ded = parseFloat(deductionPct || '0');
    if (
      !Number.isFinite(val) || !Number.isFinite(hpw) || !Number.isFinite(dpw) || !Number.isFinite(wpy) || !Number.isFinite(ded) ||
      val < 0 || hpw <= 0 || dpw <= 0 || wpy <= 0 || ded < 0 || ded > 95
    ) {
      return { status: 'error' as const, error: 'Enter valid positive salary, schedule values, and 0–95% deductions.' };
    }
    const annualHours = hpw * wpy;
    const annualDays = dpw * wpy;

    let annualGross = 0;
    if (basis === 'hourly') annualGross = val * annualHours;
    else if (basis === 'daily') annualGross = val * annualDays;
    else if (basis === 'weekly') annualGross = val * wpy;
    else if (basis === 'biweekly') annualGross = val * (wpy / 2);
    else if (basis === 'monthly') annualGross = val * 12;
    else annualGross = val;

    const netFactor = 1 - ded / 100;
    const rows = [
      { label: 'Hourly', gross: annualGross / annualHours, net: (annualGross * netFactor) / annualHours },
      { label: 'Daily', gross: annualGross / annualDays, net: (annualGross * netFactor) / annualDays },
      { label: 'Weekly', gross: annualGross / wpy, net: (annualGross * netFactor) / wpy },
      { label: 'Bi-Weekly', gross: annualGross / (wpy / 2), net: (annualGross * netFactor) / (wpy / 2) },
      { label: 'Monthly', gross: annualGross / 12, net: (annualGross * netFactor) / 12 },
      { label: 'Annual', gross: annualGross, net: annualGross * netFactor },
    ];
    return { status: 'ok' as const, rows, annualDeduction: annualGross * (ded / 100) };
  }, [amount, basis, hoursPerWeek, daysPerWeek, weeksPerYear, deductionPct]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="salary-currency" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label htmlFor="sal-amt" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Pay Amount ({currency.symbol})
          </label>
          <input id="sal-amt" type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="sal-basis" className="block text-sm font-medium text-[#0F172A] mb-1.5">Pay Period</label>
          <select id="sal-basis" value={basis} onChange={(e) => setBasis(e.target.value as PayBasis)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]">
            <option value="hourly">Hourly</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Bi-Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
        </div>
        <div>
          <label htmlFor="sal-ded" className="block text-sm font-medium text-[#0F172A] mb-1.5">Estimated Tax &amp; Deductions (%)</label>
          <input id="sal-ded" type="number" min="0" max="95" step="0.5" value={deductionPct} onChange={(e) => setDeductionPct(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="sal-hpw" className="block text-sm font-medium text-[#0F172A] mb-1.5">Hours / Week</label>
          <input id="sal-hpw" type="number" min="1" max="168" value={hoursPerWeek} onChange={(e) => setHoursPerWeek(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="sal-dpw" className="block text-sm font-medium text-[#0F172A] mb-1.5">Days / Week</label>
          <input id="sal-dpw" type="number" min="1" max="7" value={daysPerWeek} onChange={(e) => setDaysPerWeek(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]" />
        </div>
        <div>
          <label htmlFor="sal-wpy" className="block text-sm font-medium text-[#0F172A] mb-1.5">Paid Weeks / Year</label>
          <input id="sal-wpy" type="number" min="1" max="52" value={weeksPerYear} onChange={(e) => setWeeksPerYear(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#2563EB]" />
        </div>
      </div>

      {result.status === 'error' && (
        <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
          <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Gross vs. Estimated Net Breakdown ({code})
            </span>
            <button
              type="button"
              onClick={() => {
                setAmount('75000');
                setBasis('annual');
                setHoursPerWeek('40');
                setDaysPerWeek('5');
                setWeeksPerYear('52');
                setDeductionPct('22');
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FFFFFF] border-b border-[#E2E8F0] text-xs text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Period</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Gross Pay</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Estimated Net Pay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums text-sm">
                {result.rows.map((r) => (
                  <tr key={r.label} className="bg-[#FFFFFF]">
                    <td className="px-4 py-3 font-sans font-medium text-[#0F172A]">{r.label}</td>
                    <td className="px-4 py-3 text-right text-[#0F172A]">{formatAmount(r.gross)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#16A34A]">{formatAmount(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
