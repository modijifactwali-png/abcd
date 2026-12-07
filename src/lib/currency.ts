import { useEffect, useState } from 'react';

export type CurrencyCode = 'USD' | 'INR' | 'GBP' | 'EUR' | 'CAD' | 'AUD';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'USD', symbol: '$', label: 'USD ($)', locale: 'en-US' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)', locale: 'en-IN' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', locale: 'en-GB' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', locale: 'en-IE' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', locale: 'en-AU' },
];

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyOption> = CURRENCY_OPTIONS.reduce(
  (acc, opt) => {
    acc[opt.code] = opt;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyOption>
);

const CURRENCY_STORAGE_KEY = 'toolixoo_currency';
const CURRENCY_EVENT = 'toolixoo:currency-changed';

export function getStoredCurrencyCode(): CurrencyCode {
  if (typeof window === 'undefined') return 'USD';
  try {
    const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (raw && raw in CURRENCY_MAP) {
      return raw as CurrencyCode;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'USD';
}

export function setStoredCurrencyCode(code: CurrencyCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    window.dispatchEvent(new CustomEvent(CURRENCY_EVENT, { detail: code }));
  } catch {
    // Ignore storage access errors
  }
}

export function useCurrency() {
  const [code, setCode] = useState<CurrencyCode>(() => getStoredCurrencyCode());

  useEffect(() => {
    const sync = () => setCode(getStoredCurrencyCode());
    window.addEventListener(CURRENCY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CURRENCY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const updateCurrency = (next: CurrencyCode) => {
    setCode(next);
    setStoredCurrencyCode(next);
  };

  const currency = CURRENCY_MAP[code];

  const formatAmount = (value: number, decimals = 2): string => {
    if (!Number.isFinite(value)) return `${currency.symbol}0.00`;
    const isNeg = value < 0;
    const absVal = Math.abs(value);
    const formatted = absVal.toLocaleString(currency.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${isNeg ? '-' : ''}${currency.symbol}${formatted}`;
  };

  return {
    code,
    currency,
    setCurrency: updateCurrency,
    formatAmount,
  };
}
