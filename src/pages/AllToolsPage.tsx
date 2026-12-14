import { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_MAP,
  TOOLS,
  searchTools,
  type CategoryId,
} from '../data/toolsCatalog';
import { Link } from '../lib/router';
import { useSEO } from '../lib/seo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ToolBadgeIcon } from '../components/ToolIcon';
import { AdSlot } from '../components/AdSlot';

export function AllToolsPage() {
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const [query, setQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') ?? '';
  });

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'All Tools', path: '/all-tools/' },
  ];

  useSEO({
    title: `All ${TOOLS.length} Free Online Tools — Fast & No Login | Toolixoo`,
    description: `Explore all ${TOOLS.length} free online tools on Toolixoo—Image, PDF, Video, Calculator, Text, Social, and Developer tools. Fast, private, and instant with no login.`,
    path: '/all-tools/',
    breadcrumbs,
  });

  const filteredTools = useMemo(() => {
    const byQuery = searchTools(query);
    if (selectedCategory === 'all') return byQuery;
    return byQuery.filter((t) => t.category === selectedCategory);
  }, [query, selectedCategory]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs items={breadcrumbs} />

      <header className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
          All Online Tools
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          Every utility on Toolixoo runs directly in your browser with no account required. Filter by category or search by name and task below.
        </p>
      </header>

      {/* Filter & search controls */}
      <div className="mt-8 space-y-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Filter all ${TOOLS.length} tools...`}
            aria-label="Filter tools"
            className="input-field pl-10 pr-9 text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]'
            }`}
          >
            All ({TOOLS.length})
          </button>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results grid */}
      {filteredTools.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-[#0F172A]">No matching tools found</p>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Try clearing your filter or switching to All Categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
            className="btn-secondary mt-4"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => (
            <Link
              key={tool.slug}
              to={tool.path}
              className="surface-card-interactive group flex flex-col rounded-xl p-6"
            >
              <div className="flex items-center gap-3.5">
                <ToolBadgeIcon
                  slug={tool.slug}
                  category={tool.category}
                  iconName={tool.iconName}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#2563EB]">
                    {CATEGORY_MAP[tool.category].name}
                  </p>
                  <h2 className="text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors truncate">
                    {tool.name}
                  </h2>
                </div>
              </div>
              <p className="mt-3.5 flex-1 text-sm leading-relaxed text-[#64748B]">
                {tool.shortDescription}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                Open Tool
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      )}

      <AdSlot placement="categoryContent" />
    </div>
  );
}
