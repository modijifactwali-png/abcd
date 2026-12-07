import { useCallback, useEffect, useState } from 'react';
import { Copy, RefreshCw, ShieldCheck, AlertCircle } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

const CHARSETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?',
};

const AMBIGUOUS_REGEX = /[Il1O0]/g;

/**
 * Cryptographically secure unbiased integer in [0, maxExclusive)
 * strictly using window.crypto.getRandomValues() with rejection sampling.
 */
function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - (maxUint32 % maxExclusive);
  const buf = new Uint32Array(1);
  while (true) {
    window.crypto.getRandomValues(buf);
    if (buf[0] < limit) {
      return buf[0] % maxExclusive;
    }
  }
}

function generateSecurePassword(options: {
  length: number;
  upper: boolean;
  lower: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}): { password: string; poolSize: number } {
  const activeSets: string[] = [];
  const filterAmbiguous = (s: string) =>
    options.excludeAmbiguous ? s.replace(AMBIGUOUS_REGEX, '') : s;

  if (options.upper) activeSets.push(filterAmbiguous(CHARSETS.upper));
  if (options.lower) activeSets.push(filterAmbiguous(CHARSETS.lower));
  if (options.numbers) activeSets.push(filterAmbiguous(CHARSETS.numbers));
  if (options.symbols) activeSets.push(CHARSETS.symbols);

  const nonEmptySets = activeSets.filter((s) => s.length > 0);
  if (nonEmptySets.length === 0) {
    return { password: '', poolSize: 0 };
  }

  const combined = nonEmptySets.join('');
  const chars: string[] = [];

  // Guarantee at least one character from each enabled class
  for (const set of nonEmptySets) {
    if (chars.length < options.length) {
      chars.push(set[cryptoRandomInt(set.length)]);
    }
  }

  while (chars.length < options.length) {
    chars.push(combined[cryptoRandomInt(combined.length)]);
  }

  // Fisher-Yates shuffle using Web Crypto API
  for (let i = chars.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return { password: chars.join(''), poolSize: combined.length };
}

function evaluateStrength(length: number, poolSize: number) {
  if (poolSize <= 1 || length <= 0) {
    return { bits: 0, label: 'None', color: 'bg-slate-200', textColor: 'text-slate-500', pct: 0 };
  }
  const bits = Math.round(length * Math.log2(poolSize));
  if (bits < 45) {
    return { bits, label: 'Weak', color: 'bg-[#DC2626]', textColor: 'text-[#DC2626]', pct: 25 };
  }
  if (bits < 65) {
    return { bits, label: 'Fair', color: 'bg-[#D97706]', textColor: 'text-[#D97706]', pct: 50 };
  }
  if (bits < 95) {
    return { bits, label: 'Strong', color: 'bg-[#2563EB]', textColor: 'text-[#2563EB]', pct: 78 };
  }
  return { bits, label: 'Very Strong', color: 'bg-[#16A34A]', textColor: 'text-[#16A34A]', pct: 100 };
}

export function PasswordGeneratorTool() {
  const { showToast } = useToast();
  const [length, setLength] = useState(18);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);

  const [password, setPassword] = useState('');
  const [poolSize, setPoolSize] = useState(0);
  const [alternatives, setAlternatives] = useState<string[]>([]);

  const hasAnyCharset = upper || lower || numbers || symbols;

  const regenerate = useCallback(() => {
    const opts = { length, upper, lower, numbers, symbols, excludeAmbiguous };
    const main = generateSecurePassword(opts);
    setPassword(main.password);
    setPoolSize(main.poolSize);
    if (main.poolSize > 0) {
      setAlternatives(
        Array.from({ length: 4 }, () => generateSecurePassword(opts).password)
      );
    } else {
      setAlternatives([]);
    }
  }, [length, upper, lower, numbers, symbols, excludeAmbiguous]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const strength = evaluateStrength(length, poolSize);

  const handleCopy = async (value: string) => {
    if (!value) return;
    const ok = await copyTextToClipboard(value);
    if (ok) showToast('Password copied to clipboard');
  };

  return (
    <div className="space-y-6">
      {!hasAnyCharset && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Select at least one character type below to generate a password.</span>
        </div>
      )}

      {/* Generated password display */}
      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1 overflow-x-auto rounded-lg border border-slate-200 bg-white px-4 py-3.5">
            <p
              className="font-mono text-lg font-semibold tracking-wide text-[#0F172A] break-all select-all"
              aria-live="polite"
            >
              {password || 'Select character sets below'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(password)}
              disabled={!password}
              className="btn-primary py-3 px-4"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy
            </button>
            <button
              type="button"
              onClick={regenerate}
              disabled={!hasAnyCharset}
              aria-label="Generate new password"
              className="btn-secondary py-3 px-3.5"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              New
            </button>
          </div>
        </div>

        {/* Strength meter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#475569]">
              <ShieldCheck className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              Strength: <strong className={strength.textColor}>{strength.label}</strong>
            </span>
            <span className="font-mono text-[#64748B] tabular-nums">
              ~{strength.bits} bits entropy
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all duration-200 ${strength.color}`}
              style={{ width: `${strength.pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="pw-length" className="text-xs font-semibold text-[#0F172A]">
              Password Length
            </label>
            <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums">
              {length} characters
            </span>
          </div>
          <input
            id="pw-length"
            type="range"
            min={8}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="mt-2.5 w-full accent-[#2563EB]"
          />
          <div className="mt-1 flex justify-between font-mono text-[11px] text-[#64748B]">
            <span>8</span>
            <span>16</span>
            <span>32</span>
            <span>64</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { label: 'Uppercase Letters (A–Z)', checked: upper, onChange: setUpper },
            { label: 'Lowercase Letters (a–z)', checked: lower, onChange: setLower },
            { label: 'Numbers (0–9)', checked: numbers, onChange: setNumbers },
            { label: 'Symbols (!@#$%^&*)', checked: symbols, onChange: setSymbols },
          ].map((opt) => (
            <label
              key={opt.label}
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] cursor-pointer hover:border-slate-300"
            >
              <input
                type="checkbox"
                checked={opt.checked}
                onChange={(e) => opt.onChange(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        <label className="flex items-center gap-3 text-xs font-medium text-[#475569] cursor-pointer">
          <input
            type="checkbox"
            checked={excludeAmbiguous}
            onChange={(e) => setExcludeAmbiguous(e.target.checked)}
            className="h-4 w-4 rounded accent-[#2563EB]"
          />
          Exclude visually ambiguous characters (<code className="font-mono">I, l, 1, O, 0</code>)
        </label>
      </div>

      {/* Additional generated candidates */}
      {alternatives.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-[#475569]">
            Alternative Passwords (Web Crypto API)
          </p>
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {alternatives.map((alt, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <span className="truncate font-mono text-xs text-[#334155]">{alt}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(alt)}
                  className="btn-secondary py-1 px-2.5 text-xs shrink-0"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  Copy
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
