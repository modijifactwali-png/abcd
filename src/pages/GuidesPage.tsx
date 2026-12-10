import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  GUIDES,
  GUIDE_CATEGORIES,
  GUIDE_MAP,
  type GuideArticle,
  type GuideCategory,
} from '../data/guidesData';
import { CATEGORY_MAP, TOOL_MAP } from '../data/toolsCatalog';
import { Link } from '../lib/router';
import { useSEO } from '../lib/seo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ToolIcon } from '../components/ToolIcon';
import { AdSlot } from '../components/AdSlot';

export function GuidesIndexPage() {
  const [selectedCategory, setSelectedCategory] = useState<'All' | GuideCategory>('All');

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Guides & Tutorials', path: '/guides/' },
  ];

  useSEO({
    title: 'Practical Guides & Tutorials — Exams, PDFs, Images, Video & Finance | Toolixoo',
    description:
      'Read original, plain-English guides on SSC negative marking, compressing photos to 100KB, secure browser-local PDF handling, loan EMI math, video formats, and JSON debugging.',
    path: '/guides/',
    breadcrumbs,
  });

  const filteredGuides =
    selectedCategory === 'All'
      ? GUIDES
      : GUIDES.filter((g) => g.category === selectedCategory);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs items={breadcrumbs} />

      <header className="mb-8 border-b border-slate-200 pb-7">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Toolixoo Editorial Library
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
          Practical Guides &amp; Step-by-Step Tutorials
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#475569]">
          Original, clearly researched articles covering competitive exam scoring, government form photo rules, private PDF workflows, loan EMI and GST math, video codecs, and developer best practices.
        </p>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {(['All', ...GUIDE_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            const count =
              cat === 'All'
                ? GUIDES.length
                : GUIDES.filter((g) => g.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : 'border-slate-200 bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {filteredGuides.map((guide) => (
          <article
            key={guide.slug}
            className="surface-card-interactive group flex flex-col rounded-2xl p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span className="font-semibold text-[#2563EB]">{guide.category}</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {guide.readMinutes} min read
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold leading-snug text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
              <Link to={guide.path}>{guide.title}</Link>
            </h2>

            <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#475569]">
              {guide.excerpt}
            </p>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
              <span className="text-[#64748B]">Updated {guide.updatedDate}</span>
              <Link
                to={guide.path}
                className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
              >
                Read Guide
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <AdSlot placement="categoryContent" />
    </div>
  );
}

export function GuideDetailPage({ slug }: { slug: string }) {
  const guide: GuideArticle | undefined = GUIDE_MAP[slug];
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (!guide) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0F172A]">Guide Not Found</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          The article you requested may have moved. Browse all our practical guides below.
        </p>
        <Link to="/guides/" className="btn-primary mt-6 inline-flex">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Guides &amp; Tutorials
        </Link>
      </div>
    );
  }

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Guides', path: '/guides/' },
    { name: guide.title, path: guide.path },
  ];

  useSEO({
    title: guide.seoTitle,
    description: guide.seoDescription,
    path: guide.path,
    breadcrumbs,
    articleSchema: {
      headline: guide.title,
      description: guide.seoDescription,
      datePublished: guide.publishedDate,
      dateModified: guide.updatedDate,
      authorName: guide.author,
      section: guide.category,
    },
    faqs: guide.faqs,
  });

  const relatedTools = guide.relatedTools
    .map((toolSlug) => TOOL_MAP[toolSlug])
    .filter(Boolean);

  const otherGuides = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs items={breadcrumbs} showBackButton backFallback="/guides/" />

      <header className="mb-8 border-b border-slate-200 pb-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#64748B]">
          <span className="font-bold text-[#2563EB]">{guide.category}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1">
            <UserCheck className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
            {guide.author}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Updated {guide.updatedDate}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1 font-mono">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {guide.readMinutes} min read
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:leading-[1.15]">
          {guide.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">{guide.excerpt}</p>
      </header>

      {/* Key Takeaways Box */}
      <section
        aria-label="Key takeaways"
        className="mb-8 rounded-2xl border border-blue-200 bg-blue-50/50 p-5 sm:p-6"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
          <ShieldCheck className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          Key Takeaways
        </h2>
        <ul className="mt-3 space-y-2">
          {guide.keyTakeaways.map((point, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-[#334155]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
                aria-hidden="true"
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Main Article Body */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:p-10 space-y-9">
        {guide.sections.map((section) => (
          <section key={section.id} id={section.id} className="space-y-3.5">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              {section.heading}
            </h2>
            {section.paragraphs.map((p, idx) => (
              <p key={idx} className="text-[15px] leading-relaxed text-[#334155]">
                {p}
              </p>
            ))}
            {section.bullets && section.bullets.length > 0 && (
              <ul className="list-disc pl-5 space-y-2 text-[15px] leading-relaxed text-[#334155]">
                {section.bullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
            {section.callout && (
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  {section.callout.title}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                  {section.callout.body}
                </p>
              </div>
            )}
          </section>
        ))}
      </div>

      <AdSlot placement="longContent" />

      {/* Related Free Tools */}
      {relatedTools.length > 0 && (
        <section className="mt-10 border-t border-slate-200 pt-9">
          <h2 className="text-xl font-bold text-[#0F172A]">
            Try the Free Browser Tools Mentioned in This Guide
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {relatedTools.map((tool) => (
              <Link
                key={tool.slug}
                to={tool.path}
                className="surface-card-interactive group flex items-start gap-3.5 rounded-xl p-4"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                  <ToolIcon name={tool.iconName} className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {CATEGORY_MAP[tool.category].name}
                  </p>
                  <h3 className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                    {tool.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {tool.shortDescription}
                  </p>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-slate-300 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Article FAQs */}
      {guide.faqs.length > 0 && (
        <section className="mt-10 border-t border-slate-200 pt-9">
          <h2 className="text-xl font-bold text-[#0F172A]">Frequently Asked Questions</h2>
          <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {guide.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F172A] hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180 text-[#2563EB]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm leading-relaxed text-[#475569]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* More Guides */}
      <section className="mt-10 border-t border-slate-200 pt-9">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-[#0F172A]">More Practical Guides</h2>
          <Link
            to="/guides/"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
          >
            All Guides
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {otherGuides.map((g) => (
            <Link
              key={g.slug}
              to={g.path}
              className="surface-card-interactive group flex flex-col rounded-xl p-4"
            >
              <span className="text-[11px] font-semibold text-[#2563EB]">{g.category}</span>
              <h3 className="mt-1.5 text-sm font-bold leading-snug text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                {g.title}
              </h3>
              <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                Read ({g.readMinutes} min)
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
