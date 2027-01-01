import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, ShieldCheck, Sparkles, SlidersHorizontal } from 'lucide-react';
import { CATEGORY_MAP, TOOL_MAP, type ToolMeta } from '../data/toolsCatalog';
import { TOOL_SEO_CONTENT } from '../data/seoContent';
import { GUIDES } from '../data/guidesData';
import { PRESET_PAGES } from '../data/presetPagesData';
import { Link } from '../lib/router';
import { useSEO } from '../lib/seo';
import { recordRecentTool } from '../lib/platform';
import { Breadcrumbs } from './Breadcrumbs';
import { ToolBadgeIcon } from './ToolIcon';
import { AdSlot } from './AdSlot';
import { SITE_CONFIG } from '../config/siteConfig';
import { useAdvertisingAllowed, useMediaQuery } from '../lib/adsterra';

interface ToolPageLayoutProps {
  tool: ToolMeta;
  children: React.ReactNode;
}

export function ToolPageLayout({ tool, children }: ToolPageLayoutProps) {
  const category = CATEGORY_MAP[tool.category];
  const isAiTool = tool.category === 'ai-tools';
  const seo = TOOL_SEO_CONTENT[tool.slug];
  const seoTitle = seo?.seoTitle ?? tool.seoTitle;
  const seoDescription = seo?.seoDescription ?? tool.seoDescription;
  const pageH1 = seoTitle.replace(/\s*\|\s*Toolixoo\s*$/i, '').trim() || tool.name;
  const whatIs = seo?.whatIs ?? tool.whatIs;
  const whyUse = seo?.whyUse ?? tool.whyUse;
  const faqs = seo?.faqs ?? tool.faqs;
  const relatedTools = tool.relatedSlugs
    .map((slug) => TOOL_MAP[slug])
    .filter(Boolean);
  const matchingGuides = GUIDES.filter((g) => g.relatedTools.includes(tool.slug)).slice(0, 3);
  const matchingPresets = PRESET_PAGES.filter((p) => p.parentToolSlug === tool.slug);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    recordRecentTool(tool.slug);
    setOpenFaq(0);
  }, [tool.slug]);

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: category.name, path: category.path },
    { name: tool.name, path: tool.path },
  ];

  useSEO({
    title: seoTitle,
    description: seoDescription,
    path: tool.path,
    breadcrumbs,
    toolSchema: {
      name: `${tool.name} — Toolixoo`,
      description: seoDescription,
      category: category.name,
      features: tool.features,
    },
    faqs,
  });

  const advertisingAllowed = useAdvertisingAllowed();
  const isWideDesktop = useMediaQuery('(min-width: 1280px)');
  const showDesktopSidebar =
    SITE_CONFIG.adsterra.enabled && advertisingAllowed && isWideDesktop;

  return (
    <div
      className={`mx-auto px-4 py-7 sm:px-6 sm:py-10 lg:px-8 ${
        showDesktopSidebar
          ? 'max-w-[1280px] xl:flex xl:items-start xl:justify-center xl:gap-6'
          : 'max-w-5xl'
      }`}
    >
      <article className="min-w-0 flex-1 max-w-5xl">
        {/* A. Back button + Breadcrumb navigation */}
        <Breadcrumbs items={breadcrumbs} showBackButton backFallback={category.path} />

      {/* B. Tool heading with relevant icon, category context, and clear intro */}
      <header className="mb-7">
        <div className="flex items-start gap-4">
          <ToolBadgeIcon
            slug={tool.slug}
            category={tool.category}
            iconName={tool.iconName}
            size="lg"
            className="mt-0.5"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#64748B]">
              <Link to={category.path} className="text-[#2563EB] hover:underline">
                {category.name}
              </Link>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{isAiTool ? 'AI-powered utility' : 'Browser-local utility'}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>Free access</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl lg:text-4xl">
              {pageH1}
            </h1>
            <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#475569] sm:text-base">
              {tool.intro}
            </p>
          </div>
        </div>
      </header>

      {/* C. Prominent dashboard-style main tool workspace */}
      <section
        aria-label={`${tool.name} workspace`}
        className="surface-card overflow-hidden rounded-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-[#F8FAFC] px-5 py-3 text-xs text-[#64748B] sm:px-7">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
            {isAiTool ? (
              <>
                <Sparkles className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                Stateless AI processing — prompts and outputs are never stored on our servers
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                Runs 100% locally in your browser — files and inputs never leave your device
              </>
            )}
          </span>
          <span className="text-[11px] font-medium text-[#64748B]">
            No sign-up · No watermarks
          </span>
        </div>
        <div className="p-5 sm:p-7">{children}</div>
      </section>

      {/* Reserved safe AdSense slot AFTER primary tool controls */}
      <AdSlot placement="toolAfterMain" />

      {/* D. Comprehensive, unique tool-specific SEO documentation */}
      <div className="mt-14 space-y-12 border-t border-slate-200 pt-12">
        {/* What is this tool & Why use this tool */}
        <section
          aria-labelledby="what-is-heading"
          className="grid gap-8 md:grid-cols-2"
        >
          <div>
            <h2 id="what-is-heading" className="text-xl font-bold text-[#0F172A]">
              What Is {tool.name}?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {whatIs}
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Why Use {tool.name}?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {whyUse}
            </p>
          </div>
        </section>

        {/* Step-by-step instructions */}
        <section aria-labelledby="how-to-use-heading" className="border-t border-slate-200 pt-10">
          <h2 id="how-to-use-heading" className="text-xl font-bold text-[#0F172A]">
            How to Use {tool.name}
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {tool.instructions.map((step, index) => (
              <li
                key={index}
                className="flex gap-3.5 rounded-lg border border-slate-200 bg-white p-4"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 text-xs font-bold text-[#2563EB] tabular-nums">
                  {index + 1}
                </span>
                <p className="text-sm leading-relaxed text-[#475569]">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Key features & Real-world use cases */}
        <section className="grid gap-8 border-t border-slate-200 pt-10 md:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Key Features &amp; Benefits
            </h2>
            <ul className="mt-4 space-y-2.5">
              {tool.features.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#475569]"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
                    aria-hidden="true"
                  />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Real-World Use Cases
            </h2>
            <ul className="mt-4 space-y-2.5">
              {tool.useCases.map((useCase, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#475569]"
                >
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span>{useCase}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works + Supported formats & limitations */}
        <section className="grid gap-8 border-t border-slate-200 pt-10 md:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">How It Works</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {tool.howItWorks}
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Supported Formats &amp; Limitations
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#475569]">
              {tool.supportedAndLimitations.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-400" aria-hidden="true">
                    —
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Reserved AdSense slot for long content sections */}
        <AdSlot placement="longContent" />

        {/* E. Tool-specific FAQ accordion */}
        <section aria-labelledby="tool-faq-heading" className="border-t border-slate-200 pt-10">
          <h2 id="tool-faq-heading" className="text-xl font-bold text-[#0F172A]">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              const panelId = `tool-faq-panel-${idx}`;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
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
                    <div id={panelId} className="px-5 pb-4 text-sm leading-relaxed text-[#475569]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Responsive horizontal banner (728x90 Desktop / 320x50 Mobile & Tablet) */}
        <AdSlot placement="responsiveBanner" />

        {/* F. Related tools with internal links */}
        {relatedTools.length > 0 && (
          <section aria-labelledby="related-tools-heading" className="border-t border-slate-200 pt-10">
            <div className="flex items-center justify-between gap-4">
              <h2 id="related-tools-heading" className="text-xl font-bold text-[#0F172A]">
                Related Tools
              </h2>
              <Link
                to={category.path}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                All {category.name}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {relatedTools.map((rel) => (
                <Link
                  key={rel.slug}
                  to={rel.path}
                  className="surface-card-interactive group flex flex-col rounded-xl p-5"
                >
                  <div className="flex items-center gap-3">
                    <ToolBadgeIcon
                      slug={rel.slug}
                      category={rel.category}
                      iconName={rel.iconName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                        {rel.name}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        {CATEGORY_MAP[rel.category].name}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 flex-1 text-xs leading-relaxed text-[#64748B]">
                    {rel.shortDescription}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                    Open Tool
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* G. Quick Target-Size & Exam Presets (contextual internal links) */}
        {matchingPresets.length > 0 && (
          <section aria-labelledby="tool-presets-heading" className="border-t border-slate-200 pt-10">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <h2 id="tool-presets-heading" className="text-xl font-bold text-[#0F172A]">
                Quick Target-Size &amp; Exam Presets
              </h2>
            </div>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Jump straight into a pre-configured preset tailored to specific size caps or exam rules.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {matchingPresets.map((preset) => (
                <Link
                  key={preset.slug}
                  to={preset.path}
                  className="surface-card-interactive inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:text-[#2563EB]"
                >
                  <span>{preset.name}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* H. Contextual Practical Guides (editorial internal linking) */}
        {matchingGuides.length > 0 && (
          <section aria-labelledby="tool-guides-heading" className="border-t border-slate-200 pt-10">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                <h2 id="tool-guides-heading" className="text-xl font-bold text-[#0F172A]">
                  Helpful Step-by-Step Guides
                </h2>
              </div>
              <Link
                to="/guides/"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                All Guides
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {matchingGuides.map((guide) => (
                <Link
                  key={guide.slug}
                  to={guide.path}
                  className="surface-card-interactive group flex flex-col rounded-xl p-5"
                >
                  <span className="text-[11px] font-semibold text-[#2563EB]">
                    {guide.category} · {guide.readMinutes} min read
                  </span>
                  <h3 className="mt-1.5 text-sm font-bold leading-snug text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                    {guide.title}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#64748B]">
                    {guide.excerpt}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                    Read Guide
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      </article>

      {showDesktopSidebar && (
        <div className="hidden xl:block xl:w-[178px] xl:shrink-0 xl:sticky xl:top-24">
          <AdSlot placement="desktopSidebar" />
        </div>
      )}
    </div>
  );
}
