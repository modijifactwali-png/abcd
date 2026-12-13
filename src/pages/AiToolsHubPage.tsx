import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from '../lib/router';
import { TOOLS, type ToolMeta, type ToolSlug } from '../data/toolsCatalog';
import { ToolBadgeIcon } from '../components/ToolIcon';
import { useSEO } from '../lib/seo';

type AiFilterTab = 'all' | 'documents' | 'writing' | 'career';

const AI_TOOL_TAGS: Partial<Record<ToolSlug, AiFilterTab>> = {
  'chat-with-pdf': 'documents',
  'ai-meeting-notes': 'documents',
  'ai-text-summarizer': 'documents',
  'ai-email-writer': 'writing',
  'ai-grammar-checker': 'writing',
  'ai-resume-builder': 'career',
};

const FEATURED_SLUGS: ToolSlug[] = ['chat-with-pdf', 'ai-resume-builder', 'ai-email-writer'];

const AI_HUB_FAQS = [
  {
    question: 'Are Toolixoo AI Tools free to use without creating an account?',
    answer: 'Yes. Every tool inside the Toolixoo AI Hub opens directly in your browser with no sign-up walls or subscriptions.',
  },
  {
    question: 'How is my document and text privacy handled when using AI Tools?',
    answer: 'PDF text extraction and resume PDF generation run locally in your browser. Only the text prompt you explicitly submit is sent over HTTPS to our stateless AI backend for generation—we do not store your documents or build user profiles.',
  },
  {
    question: 'Can Chat with PDF handle multi-page files with page references?',
    answer: 'Yes. Chat with PDF extracts text page-by-page locally and instructs the AI to cite exact source pages like [Page 3] in every answer and summary.',
  },
  {
    question: 'Which tools run 100% offline vs with AI?',
    answer: 'All non-AI PDF, Image, Video, Audio, Developer, and Calculator tools on Toolixoo run 100% locally in your browser. Only tools inside the AI Tools Hub connect to our server-side AI endpoint when you click Generate or Ask.',
  },
];

export function AiToolsHubPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AiFilterTab>('all');

  const aiTools = useMemo(() => TOOLS.filter((t) => t.category === 'ai-tools'), []);

  const featuredTools = useMemo(
    () => FEATURED_SLUGS.map((s) => aiTools.find((t) => t.slug === s)).filter((t): t is ToolMeta => Boolean(t)),
    [aiTools]
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return aiTools.filter((t) => {
      const matchesTab = filter === 'all' || AI_TOOL_TAGS[t.slug] === filter;
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q));
      return matchesTab && matchesQuery;
    });
  }, [aiTools, query, filter]);

  useSEO({
    title: 'AI Tools Hub — Free AI PDF Chat, Resume Builder, Summarizer & Writer | Toolixoo',
    description:
      'Use Toolixoo AI Tools Hub for Chat with PDF, AI Resume Builder, AI Email Writer, AI Meeting Notes, AI Text Summarizer, and AI Grammar Assistant. Fast, clean, and no sign-up required.',
    path: '/ai-tools/',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'AI Tools Hub', path: '/ai-tools/' },
    ],
    faqs: AI_HUB_FAQS,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Link to="/" className="hover:text-[var(--text-primary)]">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-[var(--text-primary)]">AI Tools Hub</span>
      </nav>

      {/* Hero Section */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface-elevated)] p-7 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-lg border border-blue-500/25 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
          <Sparkles className="h-3.5 w-3.5" />
          Toolixoo AI Productivity Suite
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          AI Tools Hub for Documents, Writing & Workflows
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          Summarize dense reports, chat with multi-page PDFs with page citations, craft ATS-ready resumes, draft
          polished emails, and convert raw meeting transcripts into structured action items—all inside one distraction-free
          workspace.
        </p>

        {/* Search & Filter */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search AI tools (PDF chat, resume, email, grammar, summary…)"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All AI Tools'],
                ['documents', 'Docs & Notes'],
                ['writing', 'Writing & Email'],
                ['career', 'Career & Resume'],
              ] as [AiFilterTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  filter === id
                    ? 'bg-blue-600 text-white'
                    : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured AI Tools */}
      {!query && filter === 'all' && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">Featured AI Workflows</h2>
            <span className="text-xs font-medium text-[var(--text-muted)]">Most used</span>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {featuredTools.map((tool) => (
              <Link
                key={tool.slug}
                to={tool.path}
                className="group flex flex-col justify-between rounded-2xl border border-blue-500/25 bg-[var(--surface-elevated)] p-5 transition hover:-translate-y-0.5 hover:border-blue-500/60 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <ToolBadgeIcon slug={tool.slug} category={tool.category} iconName={tool.iconName} size="md" />
                    <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                      Featured
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{tool.shortDescription}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  Launch tool <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* All / Filtered AI Tools Grid */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {query || filter !== 'all' ? `Matching AI Tools (${filteredTools.length})` : 'Recently Added AI Tools'}
          </h2>
          <span className="text-xs text-[var(--text-muted)]">{aiTools.length} tools available</span>
        </div>

        {filteredTools.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-8 text-center text-sm text-[var(--text-muted)]">
            No AI tools match "{query}". Try clearing your search or switching category filters.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => (
              <Link
                key={tool.slug}
                to={tool.path}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 transition hover:-translate-y-0.5 hover:border-blue-500/50 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <ToolBadgeIcon slug={tool.slug} category={tool.category} iconName={tool.iconName} size="md" />
                    <span className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      New
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{tool.shortDescription}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)]/60 pt-3 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <span>Open AI Tool</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Privacy & Workflow Trust Block */}
      <section className="mt-12 grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-6 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Stateless Privacy</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              No account required. Prompts are processed statelessly over HTTPS and never stored in a database.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Export-Ready Outputs</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Download ATS PDFs, Markdown meeting minutes, or copy structured answers with one click.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Hybrid Local + AI Speed</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Heavy file parsing and PDF export happen right on your device for instant responsiveness.
            </p>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="mt-12">
        <h2 className="mb-4 text-lg font-bold text-[var(--text-primary)]">Frequently Asked Questions</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {AI_HUB_FAQS.map((item) => (
            <div key={item.question} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{item.question}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{item.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
