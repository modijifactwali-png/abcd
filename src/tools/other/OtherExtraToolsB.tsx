import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Flag, Pause, Play, RotateCcw, Plus, X } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 7. Stopwatch
 * ==========================================================================*/
function formatMs(ms: number): string {
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const mins = Math.floor(totalSec / 60) % 60;
  const hrs = Math.floor(totalSec / 3600);
  const prefix = hrs > 0 ? `${String(hrs).padStart(2, '0')}:` : '';
  return `${prefix}${String(mins).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function StopwatchTool() {
  const { showToast } = useToast();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [laps, setLaps] = useState<{ num: number; split: number; total: number }[]>([]);
  const startRef = useRef<number>(0);
  const baseRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    startRef.current = performance.now();
    let raf = 0;
    const tick = () => {
      setElapsed(baseRef.current + (performance.now() - startRef.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const toggle = () => {
    if (running) {
      baseRef.current = baseRef.current + (performance.now() - startRef.current);
      setElapsed(baseRef.current);
      setRunning(false);
    } else {
      setRunning(true);
    }
  };

  const reset = () => {
    setRunning(false);
    baseRef.current = 0;
    setElapsed(0);
    setLaps([]);
  };

  const addLap = () => {
    const prevTotal = laps.length > 0 ? laps[0].total : 0;
    setLaps((prev) => [{ num: prev.length + 1, split: elapsed - prevTotal, total: elapsed }, ...prev]);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center space-y-6">
        <p className="text-5xl sm:text-6xl font-bold font-mono tabular-nums text-[#0F172A] tracking-tight">
          {formatMs(elapsed)}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggle}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : elapsed > 0 ? 'Resume' : 'Start'}
          </button>
          <button
            type="button"
            disabled={!running}
            onClick={addLap}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F1F5F9] disabled:opacity-40 text-sm font-semibold text-[#0F172A] cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            Lap
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F1F5F9] text-sm font-semibold text-[#475569] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      {laps.length > 0 && (
        <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">Recorded Laps ({laps.length})</span>
            <button
              type="button"
              onClick={async () => {
                const text = laps.map((l) => `Lap ${l.num}: Split ${formatMs(l.split)} | Total ${formatMs(l.total)}`).join('\n');
                await copyTextToClipboard(text);
                showToast('Lap times copied.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Laps
            </button>
          </div>
          <div className="divide-y divide-[#E2E8F0] bg-[#FFFFFF] max-h-64 overflow-y-auto font-mono tabular-nums text-sm">
            {laps.map((lap) => (
              <div key={lap.num} className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#64748B]">Lap {lap.num}</span>
                <span className="text-[#0F172A]">+{formatMs(lap.split)}</span>
                <span className="font-semibold text-[#0F172A]">{formatMs(lap.total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 8. Countdown Timer
 * ==========================================================================*/
function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Ignore autoplay restriction if audio cannot play
  }
}

export function CountdownTimerTool() {
  const { showToast } = useToast();
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('5');
  const [seconds, setSeconds] = useState('0');
  const [totalMs, setTotalMs] = useState(5 * 60 * 1000);
  const [leftMs, setLeftMs] = useState(5 * 60 * 1000);
  const [running, setRunning] = useState(false);
  const endRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, endRef.current - Date.now());
      setLeftMs(rem);
      if (rem <= 0) {
        setRunning(false);
        playGentleChime();
        showToast('Countdown complete!', 'success');
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [running, showToast]);

  const applyInputs = (h: string, m: string, s: string) => {
    setHours(h);
    setMinutes(m);
    setSeconds(s);
    const ms = ((parseInt(h || '0', 10) || 0) * 3600 + (parseInt(m || '0', 10) || 0) * 60 + (parseInt(s || '0', 10) || 0)) * 1000;
    setRunning(false);
    setTotalMs(ms);
    setLeftMs(ms);
  };

  const toggle = () => {
    if (running) {
      setRunning(false);
    } else if (leftMs > 0) {
      endRef.current = Date.now() + leftMs;
      setRunning(true);
    }
  };

  const secsLeft = Math.ceil(leftMs / 1000);
  const dispH = Math.floor(secsLeft / 3600);
  const dispM = Math.floor((secsLeft % 3600) / 60);
  const dispS = secsLeft % 60;
  const pct = totalMs > 0 ? Math.min(100, ((totalMs - leftMs) / totalMs) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { label: '1 min', m: '1' },
          { label: '5 min', m: '5' },
          { label: '10 min', m: '10' },
          { label: '15 min', m: '15' },
          { label: '25 min (Pomodoro)', m: '25' },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyInputs('0', p.m, '0')}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3 max-w-md">
        <div>
          <label htmlFor="ct-h" className="block text-xs font-medium text-[#64748B] mb-1">Hours</label>
          <input id="ct-h" type="number" min="0" max="99" value={hours} onChange={(e) => applyInputs(e.target.value, minutes, seconds)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
        </div>
        <div>
          <label htmlFor="ct-m" className="block text-xs font-medium text-[#64748B] mb-1">Minutes</label>
          <input id="ct-m" type="number" min="0" max="59" value={minutes} onChange={(e) => applyInputs(hours, e.target.value, seconds)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
        </div>
        <div>
          <label htmlFor="ct-s" className="block text-xs font-medium text-[#64748B] mb-1">Seconds</label>
          <input id="ct-s" type="number" min="0" max="59" value={seconds} onChange={(e) => applyInputs(hours, minutes, e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono tabular-nums" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center space-y-5">
        <p className="text-5xl sm:text-6xl font-bold font-mono tabular-nums text-[#0F172A]">
          {String(dispH).padStart(2, '0')}:{String(dispM).padStart(2, '0')}:{String(dispS).padStart(2, '0')}
        </p>
        <div className="max-w-md mx-auto h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
          <div className="h-full bg-[#2563EB] transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-center gap-3">
          <button type="button" disabled={leftMs <= 0} onClick={toggle} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-sm font-semibold cursor-pointer">
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start Timer'}
          </button>
          <button type="button" onClick={() => applyInputs(hours, minutes, seconds)} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] text-sm font-semibold text-[#475569] cursor-pointer">
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. World Clock
 * ==========================================================================*/
interface CityZone {
  city: string;
  country: string;
  tz: string;
}

const ALL_CITIES: CityZone[] = [
  { city: 'New York', country: 'USA', tz: 'America/New_York' },
  { city: 'Los Angeles', country: 'USA', tz: 'America/Los_Angeles' },
  { city: 'Chicago', country: 'USA', tz: 'America/Chicago' },
  { city: 'Toronto', country: 'Canada', tz: 'America/Toronto' },
  { city: 'London', country: 'UK', tz: 'Europe/London' },
  { city: 'Paris', country: 'France', tz: 'Europe/Paris' },
  { city: 'Berlin', country: 'Germany', tz: 'Europe/Berlin' },
  { city: 'Dubai', country: 'UAE', tz: 'Asia/Dubai' },
  { city: 'Mumbai', country: 'India', tz: 'Asia/Kolkata' },
  { city: 'Singapore', country: 'Singapore', tz: 'Asia/Singapore' },
  { city: 'Tokyo', country: 'Japan', tz: 'Asia/Tokyo' },
  { city: 'Sydney', country: 'Australia', tz: 'Australia/Sydney' },
  { city: 'Auckland', country: 'New Zealand', tz: 'Pacific/Auckland' },
  { city: 'São Paulo', country: 'Brazil', tz: 'America/Sao_Paulo' },
];

export function WorldClockTool() {
  const [now, setNow] = useState(() => new Date());
  const [use24h, setUse24h] = useState(false);
  const [selectedTzs, setSelectedTzs] = useState<string[]>([
    'America/New_York',
    'Europe/London',
    'Asia/Kolkata',
    'Asia/Tokyo',
    'Australia/Sydney',
    'America/Los_Angeles',
  ]);
  const [addTz, setAddTz] = useState('Europe/Paris');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const availableToAdd = ALL_CITIES.filter((c) => !selectedTzs.includes(c.tz));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          <button type="button" onClick={() => setUse24h(false)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${!use24h ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>12-Hour</button>
          <button type="button" onClick={() => setUse24h(true)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${use24h ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>24-Hour</button>
        </div>

        {availableToAdd.length > 0 && (
          <div className="flex items-center gap-2">
            <select aria-label="Add city" value={availableToAdd.some((c) => c.tz === addTz) ? addTz : availableToAdd[0].tz} onChange={(e) => setAddTz(e.target.value)} className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#0F172A]">
              {availableToAdd.map((c) => (
                <option key={c.tz} value={c.tz}>{c.city}, {c.country}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const target = availableToAdd.some((c) => c.tz === addTz) ? addTz : availableToAdd[0].tz;
                setSelectedTzs((prev) => [...prev, target]);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add City
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {selectedTzs.map((tz) => {
          const info = ALL_CITIES.find((c) => c.tz === tz) ?? { city: tz, country: '', tz };
          const timeStr = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: !use24h,
          }).format(now);
          const dateStr = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          }).format(now);

          return (
            <div key={tz} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">{info.city}</h3>
                  <p className="text-xs text-[#64748B]">{info.country} · {tz}</p>
                </div>
                {selectedTzs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${info.city}`}
                    onClick={() => setSelectedTzs((prev) => prev.filter((z) => z !== tz))}
                    className="text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="mt-4">
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">{timeStr}</p>
                <p className="text-xs text-[#64748B] mt-0.5">{dateStr}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 10. Binary Converter
 * ==========================================================================*/
export function BinaryConverterTool() {
  const { showToast } = useToast();
  const [mode, setMode] = useState<'text-to-bin' | 'bin-to-text' | 'number-base'>('text-to-bin');
  const [textInput, setTextInput] = useState('Hello');
  const [binInput, setBinInput] = useState('01001000 01100101 01101100 01101100 01101111');
  const [decNumber, setDecNumber] = useState('255');

  const textResult = useMemo(() => {
    if (mode === 'text-to-bin') {
      const bytes = new TextEncoder().encode(textInput);
      return {
        status: 'ok' as const,
        output: Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join(' '),
      };
    }
    if (mode === 'bin-to-text') {
      const clean = binInput.trim();
      if (!clean) return { status: 'ok' as const, output: '' };
      const groups = clean.split(/\s+/);
      if (groups.some((g) => !/^[01]{1,8}$/.test(g))) {
        return { status: 'error' as const, error: 'Enter valid 8-bit binary groups separated by spaces (e.g. 01000001).' };
      }
      const bytes = Uint8Array.from(groups, (g) => parseInt(g, 2));
      return { status: 'ok' as const, output: new TextDecoder().decode(bytes) };
    }
    return { status: 'ok' as const, output: '' };
  }, [mode, textInput, binInput]);

  const baseResult = useMemo(() => {
    const n = parseInt(decNumber.trim(), 10);
    if (!decNumber.trim()) return { status: 'empty' as const };
    if (!Number.isSafeInteger(n) || n < 0) return { status: 'error' as const, error: 'Enter a non-negative integer.' };
    return {
      status: 'ok' as const,
      binary: n.toString(2),
      octal: n.toString(8),
      decimal: n.toString(10),
      hex: n.toString(16).toUpperCase(),
    };
  }, [decNumber]);

  return (
    <div className="space-y-5">
      <div className="inline-flex flex-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        <button type="button" onClick={() => setMode('text-to-bin')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'text-to-bin' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Text → Binary</button>
        <button type="button" onClick={() => setMode('bin-to-text')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'bin-to-text' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Binary → Text</button>
        <button type="button" onClick={() => setMode('number-base')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'number-base' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Decimal / Bin / Hex / Oct</button>
      </div>

      {mode !== 'number-base' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bc-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
              {mode === 'text-to-bin' ? 'Plain Text' : 'Binary Bytes (space-separated)'}
            </label>
            <textarea
              id="bc-in"
              rows={7}
              value={mode === 'text-to-bin' ? textInput : binInput}
              onChange={(e) => (mode === 'text-to-bin' ? setTextInput(e.target.value) : setBinInput(e.target.value))}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A]"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="bc-out" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Converted Result</label>
              {textResult.status === 'ok' && (
                <button type="button" onClick={() => copyTextToClipboard(textResult.output).then(() => showToast('Copied.', 'success'))} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer">
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              )}
            </div>
            {textResult.status === 'error' ? (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626]">{textResult.error}</div>
            ) : (
              <textarea id="bc-out" rows={7} readOnly value={textResult.output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm font-mono text-[#0F172A]" />
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="bc-dec" className="block text-sm font-medium text-[#0F172A] mb-1.5">Decimal Integer</label>
            <input id="bc-dec" type="number" min="0" value={decNumber} onChange={(e) => setDecNumber(e.target.value)} className="w-full max-w-xs rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
          </div>
          {baseResult.status === 'error' && <p className="text-sm text-[#DC2626]">{baseResult.error}</p>}
          {baseResult.status === 'ok' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: 'Binary (Base 2)', val: baseResult.binary },
                { label: 'Hexadecimal (Base 16)', val: baseResult.hex },
                { label: 'Octal (Base 8)', val: baseResult.octal },
                { label: 'Decimal (Base 10)', val: baseResult.decimal },
              ].map((r) => (
                <div key={r.label} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#64748B]">{r.label}</p>
                    <p className="text-base font-bold font-mono text-[#0F172A] break-all">{r.val}</p>
                  </div>
                  <button type="button" onClick={() => copyTextToClipboard(r.val).then(() => showToast(`${r.label} copied.`, 'success'))} className="text-xs font-semibold text-[#2563EB] shrink-0 cursor-pointer">
                    Copy
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 11. Roman Numeral Converter
 * ==========================================================================*/
const ROMAN_PAIRS: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

function toRoman(num: number): string {
  let n = num;
  let res = '';
  for (const [val, sym] of ROMAN_PAIRS) {
    while (n >= val) {
      res += sym;
      n -= val;
    }
  }
  return res;
}

function fromRoman(str: string): number | null {
  const s = str.trim().toUpperCase();
  if (!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s) || !s) return null;
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = map[s[i]];
    const next = map[s[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}

export function RomanNumeralConverterTool() {
  const { showToast } = useToast();
  const [arabic, setArabic] = useState('2026');
  const [roman, setRoman] = useState('MMXXVI');

  const handleArabic = (val: string) => {
    setArabic(val);
    const n = parseInt(val, 10);
    if (Number.isInteger(n) && n >= 1 && n <= 3999) {
      setRoman(toRoman(n));
    }
  };

  const handleRoman = (val: string) => {
    const upper = val.toUpperCase();
    setRoman(upper);
    const parsed = fromRoman(upper);
    if (parsed !== null) setArabic(String(parsed));
  };

  const arabicNum = parseInt(arabic, 10);
  const arabicValid = Number.isInteger(arabicNum) && arabicNum >= 1 && arabicNum <= 3999;
  const romanValid = fromRoman(roman) !== null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="rn-arabic" className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Standard Number (1–3999)</label>
            <button type="button" onClick={() => copyTextToClipboard(arabic).then(() => showToast('Number copied.', 'success'))} className="text-xs font-semibold text-[#2563EB] cursor-pointer">Copy</button>
          </div>
          <input id="rn-arabic" type="number" min="1" max="3999" value={arabic} onChange={(e) => handleArabic(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-3 text-xl font-bold font-mono tabular-nums text-[#0F172A]" />
          {!arabicValid && arabic && <p className="text-xs text-[#DC2626]">Enter a whole number between 1 and 3999.</p>}
        </div>

        <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="rn-roman" className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Roman Numeral</label>
            <button type="button" onClick={() => copyTextToClipboard(roman).then(() => showToast('Roman numeral copied.', 'success'))} className="text-xs font-semibold text-[#1D4ED8] cursor-pointer">Copy</button>
          </div>
          <input id="rn-roman" type="text" value={roman} onChange={(e) => handleRoman(e.target.value)} className="w-full rounded-xl border border-[#BFDBFE] bg-[#FFFFFF] px-3.5 py-3 text-xl font-bold font-mono tracking-wider text-[#0F172A]" />
          {!romanValid && roman && <p className="text-xs text-[#DC2626]">Not a standard Roman numeral (use I, V, X, L, C, D, M).</p>}
        </div>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center font-mono text-xs">
        {[['I', '1'], ['V', '5'], ['X', '10'], ['L', '50'], ['C', '100'], ['D', '500'], ['M', '1000']].map(([s, v]) => (
          <div key={s} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5">
            <div className="text-base font-bold text-[#0F172A]">{s}</div>
            <div className="text-[#64748B]">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
