import { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, RotateCcw, AlertCircle } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type UnitCategoryKey =
  | 'length'
  | 'weight'
  | 'temperature'
  | 'speed'
  | 'area'
  | 'volume'
  | 'time'
  | 'storage';

interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  /** Factor to convert 1 unit -> SI base unit (unused for temperature) */
  toBase?: number;
}

const UNIT_CATEGORIES: Record<
  UnitCategoryKey,
  { name: string; defaultFrom: string; defaultTo: string; units: UnitDef[] }
> = {
  length: {
    name: 'Length',
    defaultFrom: 'm',
    defaultTo: 'ft',
    units: [
      { id: 'mm', label: 'Millimeter', symbol: 'mm', toBase: 0.001 },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', toBase: 0.01 },
      { id: 'm', label: 'Meter', symbol: 'm', toBase: 1 },
      { id: 'km', label: 'Kilometer', symbol: 'km', toBase: 1000 },
      { id: 'in', label: 'Inch', symbol: 'in', toBase: 0.0254 },
      { id: 'ft', label: 'Foot', symbol: 'ft', toBase: 0.3048 },
      { id: 'yd', label: 'Yard', symbol: 'yd', toBase: 0.9144 },
      { id: 'mi', label: 'Mile', symbol: 'mi', toBase: 1609.344 },
      { id: 'nmi', label: 'Nautical Mile', symbol: 'nmi', toBase: 1852 },
    ],
  },
  weight: {
    name: 'Weight',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'mg', label: 'Milligram', symbol: 'mg', toBase: 0.000001 },
      { id: 'g', label: 'Gram', symbol: 'g', toBase: 0.001 },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', toBase: 1 },
      { id: 't', label: 'Metric Ton', symbol: 't', toBase: 1000 },
      { id: 'oz', label: 'Ounce', symbol: 'oz', toBase: 0.028349523125 },
      { id: 'lb', label: 'Pound', symbol: 'lb', toBase: 0.45359237 },
      { id: 'st', label: 'Stone (UK)', symbol: 'st', toBase: 6.35029318 },
    ],
  },
  temperature: {
    name: 'Temperature',
    defaultFrom: 'c',
    defaultTo: 'f',
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C' },
      { id: 'f', label: 'Fahrenheit', symbol: '°F' },
      { id: 'k', label: 'Kelvin', symbol: 'K' },
    ],
  },
  speed: {
    name: 'Speed',
    defaultFrom: 'kmh',
    defaultTo: 'mph',
    units: [
      { id: 'ms', label: 'Meters per second', symbol: 'm/s', toBase: 1 },
      { id: 'kmh', label: 'Kilometers per hour', symbol: 'km/h', toBase: 1 / 3.6 },
      { id: 'mph', label: 'Miles per hour', symbol: 'mph', toBase: 0.44704 },
      { id: 'kn', label: 'Knot', symbol: 'kn', toBase: 1852 / 3600 },
      { id: 'fts', label: 'Feet per second', symbol: 'ft/s', toBase: 0.3048 },
    ],
  },
  area: {
    name: 'Area',
    defaultFrom: 'sqm',
    defaultTo: 'sqft',
    units: [
      { id: 'sqcm', label: 'Square Centimeter', symbol: 'cm²', toBase: 0.0001 },
      { id: 'sqm', label: 'Square Meter', symbol: 'm²', toBase: 1 },
      { id: 'ha', label: 'Hectare', symbol: 'ha', toBase: 10000 },
      { id: 'sqkm', label: 'Square Kilometer', symbol: 'km²', toBase: 1_000_000 },
      { id: 'sqin', label: 'Square Inch', symbol: 'in²', toBase: 0.00064516 },
      { id: 'sqft', label: 'Square Foot', symbol: 'ft²', toBase: 0.09290304 },
      { id: 'sqyd', label: 'Square Yard', symbol: 'yd²', toBase: 0.83612736 },
      { id: 'ac', label: 'Acre', symbol: 'ac', toBase: 4046.8564224 },
      { id: 'sqmi', label: 'Square Mile', symbol: 'mi²', toBase: 2_589_988.110336 },
    ],
  },
  volume: {
    name: 'Volume',
    defaultFrom: 'l',
    defaultTo: 'gal_us',
    units: [
      { id: 'ml', label: 'Milliliter', symbol: 'mL', toBase: 0.001 },
      { id: 'l', label: 'Liter', symbol: 'L', toBase: 1 },
      { id: 'm3', label: 'Cubic Meter', symbol: 'm³', toBase: 1000 },
      { id: 'tsp', label: 'US Teaspoon', symbol: 'tsp', toBase: 0.00492892159375 },
      { id: 'tbsp', label: 'US Tablespoon', symbol: 'tbsp', toBase: 0.01478676478125 },
      { id: 'floz', label: 'US Fluid Ounce', symbol: 'fl oz', toBase: 0.0295735295625 },
      { id: 'cup', label: 'US Cup', symbol: 'cup', toBase: 0.2365882365 },
      { id: 'pt', label: 'US Pint', symbol: 'pt', toBase: 0.473176473 },
      { id: 'qt', label: 'US Quart', symbol: 'qt', toBase: 0.946352946 },
      { id: 'gal_us', label: 'US Gallon', symbol: 'gal (US)', toBase: 3.785411784 },
      { id: 'gal_uk', label: 'Imperial Gallon (UK)', symbol: 'gal (UK)', toBase: 4.54609 },
    ],
  },
  time: {
    name: 'Time',
    defaultFrom: 'hr',
    defaultTo: 'min',
    units: [
      { id: 'ms', label: 'Millisecond', symbol: 'ms', toBase: 0.001 },
      { id: 's', label: 'Second', symbol: 's', toBase: 1 },
      { id: 'min', label: 'Minute', symbol: 'min', toBase: 60 },
      { id: 'hr', label: 'Hour', symbol: 'hr', toBase: 3600 },
      { id: 'day', label: 'Day', symbol: 'd', toBase: 86400 },
      { id: 'wk', label: 'Week', symbol: 'wk', toBase: 604800 },
      { id: 'yr', label: 'Year (365d)', symbol: 'yr', toBase: 31_536_000 },
    ],
  },
  storage: {
    name: 'Digital Storage',
    defaultFrom: 'gb',
    defaultTo: 'mb',
    units: [
      { id: 'bit', label: 'Bit', symbol: 'b', toBase: 0.125 },
      { id: 'byte', label: 'Byte', symbol: 'B', toBase: 1 },
      { id: 'kb', label: 'Kilobyte (1024 B)', symbol: 'KB', toBase: 1024 },
      { id: 'mb', label: 'Megabyte (1024 KB)', symbol: 'MB', toBase: 1024 ** 2 },
      { id: 'gb', label: 'Gigabyte (1024 MB)', symbol: 'GB', toBase: 1024 ** 3 },
      { id: 'tb', label: 'Terabyte (1024 GB)', symbol: 'TB', toBase: 1024 ** 4 },
      { id: 'pb', label: 'Petabyte (1024 TB)', symbol: 'PB', toBase: 1024 ** 5 },
    ],
  },
};

function convertValue(
  category: UnitCategoryKey,
  value: number,
  fromId: string,
  toId: string
): number {
  if (fromId === toId) return value;
  if (category === 'temperature') {
    let celsius = value;
    if (fromId === 'f') celsius = (value - 32) * (5 / 9);
    else if (fromId === 'k') celsius = value - 273.15;

    if (toId === 'c') return celsius;
    if (toId === 'f') return celsius * (9 / 5) + 32;
    return celsius + 273.15;
  }

  const units = UNIT_CATEGORIES[category].units;
  const fromUnit = units.find((u) => u.id === fromId);
  const toUnit = units.find((u) => u.id === toId);
  if (!fromUnit?.toBase || !toUnit?.toBase) return NaN;
  const baseVal = value * fromUnit.toBase;
  return baseVal / toUnit.toBase;
}

function formatConverted(num: number): string {
  if (!Number.isFinite(num)) return '—';
  if (num === 0) return '0';
  const abs = Math.abs(num);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-6)) {
    return num.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return Number(num.toPrecision(10)).toLocaleString('en-US', {
    maximumFractionDigits: 8,
  });
}

export function UnitConverterTool() {
  const { showToast } = useToast();
  const [category, setCategory] = useState<UnitCategoryKey>('length');
  const [fromUnit, setFromUnit] = useState<string>(UNIT_CATEGORIES.length.defaultFrom);
  const [toUnit, setToUnit] = useState<string>(UNIT_CATEGORIES.length.defaultTo);
  const [inputVal, setInputVal] = useState<string>('1');

  const activeCategory = UNIT_CATEGORIES[category];

  const handleCategoryChange = (next: UnitCategoryKey) => {
    setCategory(next);
    setFromUnit(UNIT_CATEGORIES[next].defaultFrom);
    setToUnit(UNIT_CATEGORIES[next].defaultTo);
    setInputVal('1');
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const conversion = useMemo(() => {
    if (inputVal.trim() === '') return { status: 'empty' as const };
    const n = Number(inputVal);
    if (!Number.isFinite(n)) {
      return { status: 'error' as const, error: 'Enter a valid number to convert.' };
    }

    let warning: string | null = null;
    if (category === 'temperature') {
      const k = convertValue('temperature', n, fromUnit, 'k');
      if (k < 0) {
        warning = 'This value is below absolute zero (0 K / -273.15 °C).';
      }
    }

    const resultNum = convertValue(category, n, fromUnit, toUnit);
    const allUnits = activeCategory.units.map((u) => ({
      unit: u,
      value: convertValue(category, n, fromUnit, u.id),
    }));

    return {
      status: 'ok' as const,
      inputNum: n,
      resultNum,
      formatted: formatConverted(resultNum),
      warning,
      allUnits,
    };
  }, [category, inputVal, fromUnit, toUnit, activeCategory.units]);

  const fromDef = activeCategory.units.find((u) => u.id === fromUnit)!;
  const toDef = activeCategory.units.find((u) => u.id === toUnit)!;

  const handleCopy = async () => {
    if (conversion.status !== 'ok') return;
    const text = `${inputVal} ${fromDef.symbol} = ${conversion.formatted} ${toDef.symbol}`;
    const ok = await copyTextToClipboard(text);
    if (ok) showToast('Conversion copied');
  };

  return (
    <div className="space-y-6">
      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1.5">
        {(Object.keys(UNIT_CATEGORIES) as UnitCategoryKey[]).map((key) => {
          const active = category === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleCategoryChange(key)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
              }`}
            >
              {UNIT_CATEGORIES[key].name}
            </button>
          );
        })}
      </div>

      {/* Converter controls */}
      <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-4">
          <label htmlFor="unit-value" className="block text-xs font-semibold text-[#0F172A]">
            Value
          </label>
          <input
            id="unit-value"
            type="number"
            step="any"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="unit-from" className="block text-xs font-semibold text-[#0F172A]">
            From
          </label>
          <select
            id="unit-from"
            value={fromUnit}
            onChange={(e) => setFromUnit(e.target.value)}
            className="input-field mt-1.5 text-sm"
          >
            {activeCategory.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap from and to units"
            className="btn-secondary w-full py-2.5"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            Swap
          </button>
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="unit-to" className="block text-xs font-semibold text-[#0F172A]">
            To
          </label>
          <select
            id="unit-to"
            value={toUnit}
            onChange={(e) => setToUnit(e.target.value)}
            className="input-field mt-1.5 text-sm"
          >
            {activeCategory.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Result */}
      {conversion.status === 'error' ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{conversion.error}</span>
        </div>
      ) : conversion.status === 'empty' ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-6 text-center text-sm text-[#64748B]">
          Enter a numeric value above to convert between {activeCategory.name.toLowerCase()} units.
        </div>
      ) : (
        <div className="space-y-5">
          {conversion.warning && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              {conversion.warning}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5">
            <div>
              <p className="text-xs text-[#64748B]">
                {inputVal} {fromDef.label} equals
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-[#2563EB] tabular-nums break-all">
                {conversion.formatted}{' '}
                <span className="text-lg font-semibold text-[#0F172A]">{toDef.symbol}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleCopy} className="btn-secondary text-xs">
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </button>
              <button
                type="button"
                onClick={() => setInputVal('1')}
                className="btn-secondary text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {/* All units reference breakdown */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#475569]">
              All {activeCategory.name} Equivalents
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {conversion.allUnits.map(({ unit, value }) => (
                <div
                  key={unit.id}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs ${
                    unit.id === toUnit
                      ? 'border-[#2563EB]/40 bg-blue-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <span className="text-[#475569] truncate mr-2">{unit.label}</span>
                  <span className="font-mono font-semibold text-[#0F172A] tabular-nums shrink-0">
                    {formatConverted(value)} {unit.symbol}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
