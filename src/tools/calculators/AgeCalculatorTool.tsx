import { useMemo, useState } from 'react';
import { Copy, RotateCcw, AlertCircle, CalendarDays } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

function parseIsoUtc(iso: string): { y: number; m: number; d: number; utcMs: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m || dt.getUTCDate() !== d) {
    return null;
  }
  return { y, m, d, utcMs: dt.getTime() };
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function AgeCalculatorTool() {
  const { showToast } = useToast();
  const todayIso = getTodayIso();
  const [dob, setDob] = useState<string>('1996-05-14');
  const [asOf, setAsOf] = useState<string>(todayIso);

  const result = useMemo(() => {
    if (!dob || !asOf) return { status: 'empty' as const };

    const birth = parseIsoUtc(dob);
    const target = parseIsoUtc(asOf);
    if (!birth || !target) {
      return { status: 'error' as const, error: 'Please select valid calendar dates.' };
    }
    if (birth.utcMs > target.utcMs) {
      return {
        status: 'error' as const,
        error: 'Date of birth cannot be after the reference date.',
      };
    }

    let years = target.y - birth.y;
    let months = target.m - birth.m;
    let days = target.d - birth.d;

    if (days < 0) {
      const prevMonthIndex = (target.m - 1 + 12) % 12;
      const prevMonthYear = target.m === 0 ? target.y - 1 : target.y;
      days += daysInMonth(prevMonthYear, prevMonthIndex);
      months -= 1;
    }

    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const totalDays = Math.round((target.utcMs - birth.utcMs) / 86_400_000);
    const totalWeeks = Math.floor(totalDays / 7);
    const remainderDays = totalDays % 7;
    const totalMonthsApprox = years * 12 + months;
    const totalHours = totalDays * 24;

    const birthDateObj = new Date(birth.utcMs);
    const bornWeekday = WEEKDAYS[birthDateObj.getUTCDay()];

    // Next birthday relative to target date
    const isLeapBirth = birth.m === 1 && birth.d === 29;
    let nextYear = target.y;
    const getBirthdayForYear = (yr: number) => {
      const day = isLeapBirth && !isLeapYear(yr) ? 28 : birth.d;
      return Date.UTC(yr, birth.m, day);
    };

    let nextBdayMs = getBirthdayForYear(nextYear);
    if (nextBdayMs <= target.utcMs) {
      nextYear += 1;
      nextBdayMs = getBirthdayForYear(nextYear);
    }

    const daysUntilNext = Math.round((nextBdayMs - target.utcMs) / 86_400_000);
    const isBirthdayToday =
      target.m === birth.m &&
      (target.d === birth.d || (isLeapBirth && !isLeapYear(target.y) && target.d === 28));

    const nextDateObj = new Date(nextBdayMs);
    const nextBdayFormatted = `${WEEKDAYS[nextDateObj.getUTCDay()]}, ${
      MONTHS[nextDateObj.getUTCMonth()]
    } ${nextDateObj.getUTCDate()}, ${nextDateObj.getUTCFullYear()}`;

    return {
      status: 'ok' as const,
      years,
      months,
      days,
      totalDays,
      totalWeeks,
      remainderDays,
      totalMonthsApprox,
      totalHours,
      bornWeekday,
      nextBdayFormatted,
      daysUntilNext,
      isBirthdayToday,
      isLeapBirth,
    };
  }, [dob, asOf]);

  const handleCopy = async () => {
    if (result.status !== 'ok') return;
    const summary = `Age: ${result.years} years, ${result.months} months, ${result.days} days (${result.totalDays.toLocaleString()} total days lived). Next birthday: ${result.nextBdayFormatted} (${result.daysUntilNext} days away).`;
    const ok = await copyTextToClipboard(summary);
    if (ok) showToast('Age summary copied');
  };

  const handleReset = () => {
    setDob('');
    setAsOf(getTodayIso());
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="age-dob" className="block text-xs font-semibold text-[#0F172A]">
            Date of Birth
          </label>
          <input
            id="age-dob"
            type="date"
            value={dob}
            max={asOf || undefined}
            onChange={(e) => setDob(e.target.value)}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="age-as-of" className="block text-xs font-semibold text-[#0F172A]">
            Calculate Age As Of
          </label>
          <input
            id="age-as-of"
            type="date"
            value={asOf}
            onChange={(e) => setAsOf(e.target.value)}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>
      </div>

      {result.status === 'error' ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{result.error}</span>
        </div>
      ) : result.status === 'empty' ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center text-sm text-[#64748B]">
          Select your date of birth above to calculate your exact age and next birthday countdown.
        </div>
      ) : (
        <div className="space-y-5">
          {result.isBirthdayToday && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#16A34A]">
              Happy Birthday! Today marks {result.years} full {result.years === 1 ? 'year' : 'years'}.
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#64748B]">Exact Chronological Age</p>
                <p className="mt-1.5 font-mono text-2xl font-extrabold text-[#0F172A] sm:text-3xl tabular-nums">
                  <span className="text-[#2563EB]">{result.years}</span> years,{' '}
                  <span className="text-[#2563EB]">{result.months}</span> months,{' '}
                  <span className="text-[#2563EB]">{result.days}</span> days
                </p>
                <p className="mt-1.5 text-xs text-[#64748B]">
                  Born on a <strong className="text-[#0F172A]">{result.bornWeekday}</strong>
                  {result.isLeapBirth ? ' · Leap-day birthday (Feb 29)' : ''}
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

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-[#64748B]">Total Days Lived</p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                  {result.totalDays.toLocaleString('en-US')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Total Weeks</p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                  {result.totalWeeks.toLocaleString('en-US')}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  + {result.remainderDays} {result.remainderDays === 1 ? 'day' : 'days'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Total Months</p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                  {result.totalMonthsApprox.toLocaleString('en-US')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Total Hours</p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                  {result.totalHours.toLocaleString('en-US')}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-[#64748B]">Next Birthday</p>
                <p className="text-sm font-bold text-[#0F172A]">{result.nextBdayFormatted}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-xl font-extrabold text-[#2563EB] tabular-nums">
                {result.daysUntilNext}
              </p>
              <p className="text-xs text-[#64748B]">
                {result.daysUntilNext === 1 ? 'day remaining' : 'days remaining'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
