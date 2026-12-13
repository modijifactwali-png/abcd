import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight, Clock } from 'lucide-react';
import { CATEGORY_MAP, TOOL_MAP, TOOLS, searchTools } from '../data/toolsCatalog';
import { Link, useRouter } from '../lib/router';
import { useRecentToolSlugs, useShortcutHint } from '../lib/platform';
import { ToolBadgeIcon } from './ToolIcon';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const { navigate } = useRouter();
  const shortcut = useShortcutHint();
  const { recentSlugs, clearRecent } = useRecentToolSlugs();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);

  const results = useMemo(() => searchTools(query), [query]);
  const recentTools = useMemo(
    () => recentSlugs.map((slug) => TOOL_MAP[slug]).filter(Boolean),
    [recentSlugs]
  );

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    setActiveIndex(0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (path: string) => {
    onClose();
    navigate(path);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      const anchor = itemRefs.current[activeIndex]?.querySelector('a');
      if (anchor) {
        anchor.click();
      } else {
        handleSelect(results[activeIndex].path);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 px-4 pt-14 sm:pt-24 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Search tools"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search className="h-5 w-5 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={`Search ${TOOLS.length} tools: image to PDF, 100KB, loan EMI, JSON...`}
            aria-label="Search all tools"
            className="min-w-0 flex-1 bg-transparent text-base text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {/* Compact Recently Used strip when query is empty */}
          {!query.trim() && recentTools.length > 0 && (
            <div className="mb-2 rounded-lg border border-slate-100 bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                  <Clock className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  Recently Used
                </span>
                <button
                  type="button"
                  onClick={clearRecent}
                  className="text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {recentTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    to={tool.path}
                    onClick={onClose}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
                  >
                    <ToolBadgeIcon
                      slug={tool.slug}
                      category={tool.category}
                      iconName={tool.iconName}
                      size="xs"
                    />
                    <span className="truncate">{tool.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">
                No tools found for &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                Try searching for Image to PDF, Image Compressor, PDF Merger, Loan EMI, JSON, or Base64.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="btn-secondary mt-4"
              >
                Clear search
              </button>
            </div>
          ) : (
            <ul role="listbox" aria-label="Tool search results" className="divide-y divide-slate-100">
              {results.map((tool, index) => {
                const isActive = index === activeIndex;
                return (
                  <li
                    key={tool.slug}
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    role="option"
                    aria-selected={isActive}
                  >
                    <Link
                      to={tool.path}
                      onClick={onClose}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`flex w-full items-center gap-3.5 rounded-lg px-3.5 py-3 text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <ToolBadgeIcon
                        slug={tool.slug}
                        category={tool.category}
                        iconName={tool.iconName}
                        size="sm"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#0F172A] truncate">
                            {tool.name}
                          </span>
                          <span className="text-xs text-[#64748B] shrink-0">
                            · {CATEGORY_MAP[tool.category].name}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-[#64748B]">
                          {tool.shortDescription}
                        </span>
                      </span>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isActive ? 'text-[#2563EB] translate-x-0.5' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs text-[#64748B]">
          <span>
            Showing <strong className="font-semibold text-[#0F172A] tabular-nums">{results.length}</strong> of {TOOLS.length} tools
          </span>
          <span className="hidden sm:inline">
            ↑ ↓ navigate · Enter open · <kbd className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] font-mono text-slate-600">{shortcut.label}</kbd> toggle
          </span>
        </div>
      </div>
    </div>
  );
}
