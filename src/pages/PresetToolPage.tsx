import { Suspense, lazy, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { CATEGORY_MAP, TOOL_MAP } from '../data/toolsCatalog';
import { PRESET_PAGE_MAP, type PresetPageDef } from '../data/presetPagesData';
import { Link } from '../lib/router';
import { useSEO } from '../lib/seo';
import { ToolBadgeIcon } from '../components/ToolIcon';
import { AdSlot } from '../components/AdSlot';
import { SITE_CONFIG } from '../config/siteConfig';
import { useAdvertisingAllowed, useMediaQuery } from '../lib/adsterra';

const ImageCompressorTool = lazy(() =>
  import('../tools/image/ImageCompressorTool').then((m) => ({ default: m.ImageCompressorTool }))
);
const PassportPhotoMakerTool = lazy(() =>
  import('../tools/image/PassportPhotoMakerTool').then((m) => ({ default: m.PassportPhotoMakerTool }))
);
const PdfCompressorTool = lazy(() =>
  import('../tools/pdf/PdfExtraToolsA').then((m) => ({ default: m.PdfCompressorTool }))
);
const NegativeMarkingCalculatorTool = lazy(() =>
  import('../tools/calculators/NegativeMarkingCalculatorTool').then((m) => ({
    default: m.NegativeMarkingCalculatorTool,
  }))
);

interface PresetToolPageProps {
  preset: PresetPageDef;
}

export function PresetToolPage({ preset }: PresetToolPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const category = CATEGORY_MAP[preset.category];
  const parentTool = TOOL_MAP[preset.parentToolSlug];
  const relatedPresets = preset.relatedPresetSlugs
    .map((s) => PRESET_PAGE_MAP[s])
    .filter(Boolean);

  useSEO({
    title: preset.seoTitle,
    description: preset.seoDescription,
    path: preset.path,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: category.name, path: category.path },
      { name: preset.name, path: preset.path },
    ],
    toolSchema: {
      name: `${preset.name} — Toolixoo`,
      category: category.name,
      description: preset.seoDescription,
      features: preset.features,
    },
    faqs: preset.faqs,
  });

  const renderEngine = () => {
    switch (preset.engine.kind) {
      case 'image-kb':
        return (
          <ImageCompressorTool
            key={preset.slug}
            initialMode="target-kb"
            initialTargetKb={preset.engine.targetKb}
            initialFormat="image/jpeg"
            presetLabel={preset.engine.presetLabel}
          />
        );
      case 'exam-photo':
        return (
          <PassportPhotoMakerTool
            key={preset.slug}
            initialPresetId={preset.engine.initialPresetId}
            allowedPresetIds={preset.engine.allowedPresetIds}
          />
        );
      case 'pdf-kb':
        return (
          <PdfCompressorTool
            key={preset.slug}
            initialLevel={preset.engine.initialLevel}
            targetKbHint={preset.engine.targetKb}
          />
        );
      case 'exam-score':
        return (
          <NegativeMarkingCalculatorTool
            key={preset.slug}
            initialFolder={preset.engine.initialFolder}
            initialPresetId={preset.engine.initialPresetId}
            shareUrlOverride={`https://toolixoo.com${preset.path}`}
          />
        );
    }
  };

  const advertisingAllowed = useAdvertisingAllowed();
  const isWideDesktop = useMediaQuery('(min-width: 1280px)');
  const showDesktopSidebar =
    SITE_CONFIG.adsterra.enabled && advertisingAllowed && isWideDesktop;

  return (
    <div
      className={`mx-auto px-4 py-8 sm:px-6 lg:px-8 ${
        showDesktopSidebar
          ? 'max-w-[1320px] xl:flex xl:items-start xl:justify-center xl:gap-6'
          : 'max-w-6xl'
      }`}
    >
      <div className="min-w-0 flex-1 max-w-6xl">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
        <Link to="/" className="hover:text-[#2563EB] transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <Link to={category.path} className="hover:text-[#2563EB] transition-colors">
          {category.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <span className="font-medium text-[#0F172A]">{preset.name}</span>
      </nav>

      {/* Preset Hero Header */}
      <header className="mb-6">
        <div className="flex items-start gap-3.5">
          {parentTool && (
            <ToolBadgeIcon
              slug={parentTool.slug}
              category={parentTool.category}
              iconName={parentTool.iconName}
              size="lg"
              className="mt-0.5"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8] border border-blue-200/80">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {preset.badge}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                100% Browser-Local · Free · No Login
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              {preset.h1}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569] sm:text-base">
              {preset.intro}
            </p>
          </div>
        </div>

        {/* Quick Specs Reference Bar */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {preset.quickSpecs.map((spec) => (
            <div
              key={spec.label}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
            >
              <p className="text-[11px] font-medium text-[#64748B]">{spec.label}</p>
              <p className="mt-0.5 font-mono text-xs font-bold text-[#0F172A] sm:text-sm">
                {spec.value}
              </p>
            </div>
          ))}
        </div>
      </header>

      {/* Active Pre-Configured Tool Workspace */}
      <section
        aria-label={`${preset.name} interactive workspace`}
        className="surface-card rounded-2xl p-5 sm:p-7"
      >
        <Suspense
          fallback={
            <div className="flex h-56 items-center justify-center text-sm text-[#64748B]">
              Loading {preset.name} workspace...
            </div>
          }
        >
          {renderEngine()}
        </Suspense>
      </section>

      <AdSlot placement="toolAfterMain" />

      {/* Instructions & Key Features */}
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-[#0F172A]">
            How to Use {preset.name}
          </h2>
          <ol className="mt-4 space-y-3">
            {preset.instructions.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-[#475569]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 font-mono text-xs font-bold text-[#2563EB]">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Why Use Toolixoo for {preset.shortLabel}?
          </h2>
          <ul className="mt-4 space-y-3">
            {preset.features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-[#475569]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                <span className="leading-relaxed">{feat}</span>
              </li>
            ))}
          </ul>

          {parentTool && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <Link
                to={parentTool.path}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
              >
                Open full {parentTool.name} with all options
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <AdSlot placement="longContent" />

      {/* FAQs */}
      <section aria-labelledby="preset-faq-heading" className="mt-10">
        <h2 id="preset-faq-heading" className="text-xl font-bold text-[#0F172A]">
          Frequently Asked Questions
        </h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {preset.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#0F172A]">{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-[#2563EB]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-[#475569]">{faq.answer}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Related Presets */}
      {relatedPresets.length > 0 && (
        <section aria-labelledby="related-presets-heading" className="mt-10">
          <h2 id="related-presets-heading" className="text-lg font-bold text-[#0F172A]">
            Related Quick Presets
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {relatedPresets.map((rel) => (
              <Link
                key={rel.slug}
                to={rel.path}
                className="surface-card-interactive group flex flex-col rounded-xl p-4"
              >
                <span className="text-[11px] font-semibold text-[#2563EB]">{rel.badge}</span>
                <h3 className="mt-1 text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  {rel.name}
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#64748B] line-clamp-2">
                  {rel.intro}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                  Open Preset
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <AdSlot placement="responsiveBanner" />
      </div>

      {showDesktopSidebar && (
        <div className="hidden xl:block xl:w-[178px] xl:shrink-0 xl:sticky xl:top-24">
          <AdSlot placement="desktopSidebar" />
        </div>
      )}
    </div>
  );
}
