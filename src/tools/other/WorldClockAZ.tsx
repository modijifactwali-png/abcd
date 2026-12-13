import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Globe, Moon, Search, Star, Sun, X } from 'lucide-react';
import {
  formatTimeZoneSnapshot,
  WORLD_COUNTRIES_AZ,
  type CountryTimezone,
  type WorldRegion,
} from '../../data/worldCountriesTimezones';

const PINNED_STORAGE_KEY = 'toolixoo_world_clock_pins_v1';
const DEFAULT_PINS = ['in', 'us-ny', 'gb', 'ae', 'jp', 'au-syd'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const REGIONS: Array<'All' | 'Pinned' | WorldRegion> = [
  'All',
  'Pinned',
  'Asia',
  'Europe',
  'Americas',
  'Africa',
  'Oceania',
];

function loadInitialPins(): string[] {
  try {
    const raw = window.localStorage.getItem(PINNED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PINS;
}

export function WorldClockTool() {
  const [now, setNow] = useState(() => new Date());
  const [use24h, setUse24h] = useState(false);
  const [query, setQuery] = useState('');
  const [letter, setLetter] = useState<string>('ALL');
  const [region, setRegion] = useState<'All' | 'Pinned' | WorldRegion>('All');
  const [pinnedIds, setPinnedIds] = useState<string[]>(loadInitialPins);

  // Real-time 1-second ticking clock synchronized cleanly
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedIds));
    } catch {
      // ignore storage errors
    }
  }, [pinnedIds]);

  const togglePin = (id: string) => {
    setPinnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
  };

  const localTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);

  const localSnap = formatTimeZoneSnapshot(now, localTz, use24h, true);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const c of WORLD_COUNTRIES_AZ) {
      set.add(c.country[0].toUpperCase());
    }
    return set;
  }, []);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = WORLD_COUNTRIES_AZ.filter((item) => {
      if (region === 'Pinned' && !pinnedIds.includes(item.id)) return false;
      if (region !== 'All' && region !== 'Pinned' && item.region !== region) return false;
      if (letter !== 'ALL' && !item.country.toUpperCase().startsWith(letter)) return false;
      if (q) {
        return (
          item.country.toLowerCase().includes(q) ||
          item.capital.toLowerCase().includes(q) ||
          item.code.toLowerCase().includes(q) ||
          item.tz.toLowerCase().includes(q)
        );
      }
      return true;
    });

    // When showing default unfiltered list, show pinned countries first, then strictly A-Z
    if (letter === 'ALL' && !q && region === 'All') {
      const pinned = list.filter((c) => pinnedIds.includes(c.id));
      const rest = list.filter((c) => !pinnedIds.includes(c.id));
      return [...pinned, ...rest];
    }
    return list;
  }, [query, letter, region, pinnedIds]);

  const renderCard = (item: CountryTimezone) => {
    const snap = formatTimeZoneSnapshot(now, item.tz, use24h, true);
    const isDay = snap.hour24 >= 6 && snap.hour24 < 19;
    const isPinned = pinnedIds.includes(item.id);

    return (
      <div
        key={item.id}
        className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
          isPinned
            ? 'border-blue-500/35 bg-[var(--surface-elevated)]'
            : 'border-[var(--border)] bg-[var(--surface-elevated)] hover:border-slate-400/50 dark:hover:border-slate-600'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                {item.code}
              </span>
              <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">{item.country}</h3>
            </div>
            <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
              {item.capital} · {snap.tzShort}
            </p>
          </div>
          <button
            type="button"
            onClick={() => togglePin(item.id)}
            aria-label={isPinned ? `Unpin ${item.country}` : `Pin ${item.country}`}
            title={isPinned ? 'Unpin from top' : 'Pin to top'}
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isPinned
                ? 'text-amber-500 hover:text-amber-600'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Star className={`h-4 w-4 ${isPinned ? 'fill-amber-500' : ''}`} />
          </button>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <div>
            <p className="font-mono text-2xl font-extrabold tracking-tight tabular-nums text-[var(--text-primary)]">
              {snap.time}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{snap.day}</p>
          </div>
          <div
            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
              isDay ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-500 dark:text-indigo-400'
            }`}
          >
            {isDay ? <Sun className="h-3.5 w-3.5" aria-hidden="true" /> : <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{isDay ? 'Day' : 'Night'}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Live Local Device Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Your Local Time · {localTz} ({localSnap.tzShort})
            </p>
            <p className="font-mono text-2xl font-extrabold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-3xl">
              {localSnap.time}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
            {localSnap.day} · {WORLD_COUNTRIES_AZ.length} Countries A–Z
          </span>
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-1">
            <button
              type="button"
              onClick={() => setUse24h(false)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !use24h
                  ? 'bg-blue-600 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              12-Hour
            </button>
            <button
              type="button"
              onClick={() => setUse24h(true)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                use24h
                  ? 'bg-blue-600 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              24-Hour
            </button>
          </div>
        </div>
      </div>

      {/* Search + Region Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search A–Z country, capital, or timezone (e.g. India, Tokyo, Brazil)..."
            aria-label="Search country or city"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] pl-10 pr-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                region === r
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-2xs border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              {r === 'Pinned' ? `Pinned (${pinnedIds.length})` : r}
            </button>
          ))}
        </div>
      </div>

      {/* A–Z Alphabet Jump Filter Strip */}
      <div
        role="group"
        aria-label="Filter countries alphabetically A to Z"
        className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2"
      >
        <button
          type="button"
          onClick={() => setLetter('ALL')}
          className={`h-8 rounded-lg px-2.5 text-xs font-bold transition-colors cursor-pointer ${
            letter === 'ALL'
              ? 'bg-blue-600 text-white'
              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]'
          }`}
        >
          A–Z All
        </button>
        {ALPHABET.map((ch) => {
          const hasCountries = availableLetters.has(ch);
          const isActive = letter === ch;
          return (
            <button
              key={ch}
              type="button"
              disabled={!hasCountries}
              onClick={() => setLetter(ch)}
              className={`h-8 w-8 rounded-lg font-mono text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white cursor-pointer'
                  : hasCountries
                    ? 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)] cursor-pointer'
                    : 'text-[var(--text-muted)] opacity-35 cursor-not-allowed'
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
          Showing <strong className="font-mono tabular-nums text-[var(--text-primary)]">{filteredCountries.length}</strong>{' '}
          {filteredCountries.length === 1 ? 'country' : 'countries'} with live real-time seconds
        </span>
        {(query || letter !== 'ALL' || region !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLetter('ALL');
              setRegion('All');
            }}
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Country Live Clock Grid */}
      {filteredCountries.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">No matching countries found</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Try clearing your search or selecting &ldquo;A–Z All&rdquo; to view all {WORLD_COUNTRIES_AZ.length} countries.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCountries.map(renderCard)}
        </div>
      )}
    </div>
  );
}
