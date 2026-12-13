import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  Lock,
  Zap,
  CheckCircle2,
  ChevronDown,
  X,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_MAP,
  TOOL_MAP,
  TOOLS,
  getToolsByCategory,
  searchTools,
  type CategoryId,
  type ToolSlug,
} from '../data/toolsCatalog';
import { GUIDES } from '../data/guidesData';
import { PRESET_PAGES } from '../data/presetPagesData';
import { Link, useRouter } from '../lib/router';
import { useSEO } from '../lib/seo';
import { useRecentToolSlugs, useShortcutHint } from '../lib/platform';
import { CategoryBadgeIcon, ToolBadgeIcon } from '../components/ToolIcon';
import { AdSlot } from '../components/AdSlot';

interface PriorityGroup {
  categoryId: CategoryId;
  headline: string;
  summary: string;
  featuredSlugs: ToolSlug[];
}

const ALL_CATEGORY_CARDS: PriorityGroup[] = [
  {
    categoryId: 'ai-tools',
    headline: 'AI Tools Hub',
    summary: 'Chat with multi-page PDFs with page citations, build ATS resumes, draft emails, summarize text, and polish grammar.',
    featuredSlugs: [
      'chat-with-pdf',
      'ai-resume-builder',
      'ai-email-writer',
      'ai-meeting-notes',
      'ai-text-summarizer',
      'ai-grammar-checker',
    ],
  },
  {
    categoryId: 'image-tools',
    headline: 'Image Tools',
    summary: 'Compress images to 100KB, convert HEIC/SVG, extract text with OCR, make collages, edit photos, and remove backgrounds.',
    featuredSlugs: [
      'image-compressor',
      'image-editor',
      'image-background-remover',
      'heic-to-jpg',
      'image-to-text-ocr',
      'photo-collage-maker',
    ],
  },
  {
    categoryId: 'pdf-tools',
    headline: 'PDF Tools',
    summary: 'Convert Word, Excel, PowerPoint, HTML, and images to or from PDF, plus merge, compress, OCR, and watermark locally.',
    featuredSlugs: [
      'image-to-pdf',
      'pdf-merger',
      'pdf-compressor',
      'pdf-converter',
      'pdf-ocr',
      'pdf-watermark-tool',
    ],
  },
  {
    categoryId: 'video-tools',
    headline: 'Video & Audio Tools',
    summary: 'Trim videos on a filmstrip timeline, upscale to 4K, remove subtitles, extract MP3/WAV audio, compress, and edit audio.',
    featuredSlugs: [
      'video-trimmer',
      'video-upscaler',
      'video-subtitle-remover',
      'extract-audio-from-video',
      'video-compressor',
      'video-converter',
      'audio-trimmer',
    ],
  },
  {
    categoryId: 'calculators',
    headline: 'Calculators',
    summary: 'Calculate exam negative marking scores, monthly loan EMIs, percentages, GST totals, SIP returns, BMI, and exact ages.',
    featuredSlugs: [
      'negative-marking-calculator',
      'loan-emi-calculator',
      'percentage-calculator',
      'gst-calculator',
      'age-calculator',
      'sip-calculator',
      'bmi-calculator',
    ],
  },
  {
    categoryId: 'social-media-tools',
    headline: 'Social Media Tools',
    summary: 'Draft YouTube descriptions and tags, estimate creator RPM, polish Instagram bios and captions, and check engagement.',
    featuredSlugs: [
      'youtube-description-generator',
      'youtube-rpm-calculator',
      'instagram-bio-generator',
      'instagram-caption-generator',
      'hashtag-generator',
      'youtube-hashtag-generator',
      'instagram-engagement-rate-calculator',
    ],
  },
  {
    categoryId: 'other-tools',
    headline: 'Utility Tools',
    summary: 'Create PDF invoices, plan global time zone meetings, generate QR codes and passwords, convert units, and pick colors.',
    featuredSlugs: [
      'invoice-generator',
      'time-zone-meeting-planner',
      'qr-code-generator',
      'password-generator',
      'unit-converter',
      'color-picker',
      'favicon-generator',
    ],
  },
  {
    categoryId: 'text-tools',
    headline: 'Text Tools',
    summary: 'Test your typing speed (WPM), count words and characters, convert cases, compare text diffs, and clean duplicates.',
    featuredSlugs: [
      'typing-speed-test',
      'word-counter',
      'case-converter',
      'remove-duplicate-lines',
      'character-counter',
      'text-comparison-tool',
      'find-and-replace',
    ],
  },
  {
    categoryId: 'developer-tools',
    headline: 'Developer Tools',
    summary: 'Preview HTML/CSS/JS in Android & iOS frames, format JSON, SQL, and XML, convert CSV, decode Base64, and check contrast.',
    featuredSlugs: [
      'html-preview-editor',
      'json-formatter',
      'csv-to-json',
      'sql-formatter',
      'xml-formatter',
      'base64-encoder-decoder',
      'color-contrast-checker',
    ],
  },
];

const HIGH_INTENT_TASKS: Array<{
  title: string;
  subtitle: string;
  slug: ToolSlug;
}> = [
  {
    title: 'Compress Image to 100KB',
    subtitle: 'Hit 50KB, 100KB, or 200KB upload limits with binary-search JPEG/WebP compression.',
    slug: 'image-compressor',
  },
  {
    title: 'Resize Image Without Losing Quality',
    subtitle: 'Set exact pixel dimensions or presets with locked aspect ratios and crisp rendering.',
    slug: 'image-resizer',
  },
  {
    title: 'Merge PDF Files Online Free',
    subtitle: 'Combine invoices, forms, and reports in order with zero watermarks or uploads.',
    slug: 'pdf-merger',
  },
  {
    title: 'Compress PDF to Smaller Size',
    subtitle: 'Choose Light lossless optimization or Balanced/Strong compression in your browser.',
    slug: 'pdf-compressor',
  },
  {
    title: 'Calculate Percentage Online',
    subtitle: 'Solve X% of Y, percentage increase, decrease, and difference with visible formulas.',
    slug: 'percentage-calculator',
  },
  {
    title: 'Monthly Loan EMI Calculator',
    subtitle: 'Estimate monthly payments, total interest, and a full yearly amortization schedule.',
    slug: 'loan-emi-calculator',
  },
  {
    title: 'Format JSON Online',
    subtitle: 'Pretty-print, minify, and validate JSON syntax with exact line and column errors.',
    slug: 'json-formatter',
  },
  {
    title: 'Convert Base64 to Text',
    subtitle: 'Decode Base64 strings and encode UTF-8 text with full Unicode and URL-safe support.',
    slug: 'base64-encoder-decoder',
  },
  {
    title: 'Remove Duplicate Lines Online',
    subtitle: 'Deduplicate email lists, keywords, or logs cleanly while keeping order or sorting A–Z.',
    slug: 'remove-duplicate-lines',
  },
];

const RECENTLY_ADDED_SLUGS: ToolSlug[] = [
  'chat-with-pdf',
  'ai-resume-builder',
  'pdf-ocr',
  'heic-to-jpg',
  'video-trimmer',
  'invoice-generator',
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Find Your Tool Instantly',
    description:
      `Browse all ${CATEGORIES.length} productivity categories or search any task by name, format, or keyword with zero sign-up barriers.`,
  },
  {
    step: '02',
    title: 'Process Locally in Browser',
    description:
      'Drop files, paste data, or enter figures. HTML5 Canvas, MediaRecorder, Web Audio, pdf-lib, PDF.js, and Web Crypto execute everything on your own device.',
  },
  {
    step: '03',
    title: 'Verify & Export Clean Output',
    description:
      'Review live previews, byte savings, or transparent formulas, then copy or download clean files with zero watermarks.',
  },
];

const HOME_FAQS = [
  {
    question: 'Are my photos, videos, PDFs, and text uploaded to Toolixoo servers?',
    answer:
      'Every non-AI image, video, audio, PDF, calculator, developer, and business tool on Toolixoo runs 100% locally inside your browser—your files never leave your device. Tools inside the AI Tools Hub send only the text prompt you explicitly submit over HTTPS to our stateless AI backend without storing documents or accounts.',
  },
  {
    question: 'Is Toolixoo free to use without creating an account?',
    answer:
      `Yes. All ${TOOLS.length} tools on Toolixoo are completely free to use with no sign-up walls, credit cards, trial watermarks, or forced software downloads.`,
  },
  {
    question: 'How can I compress an image to 100KB without ruining sharpness?',
    answer:
      'Open the Image Compressor, switch to Target File Size mode, and select the 100KB preset. Toolixoo searches for the highest JPEG or WebP quality that fits cleanly at or under 100KB.',
  },
  {
    question: 'Do the calculators and formatters show how results are computed?',
    answer:
      'Yes. Our financial and math calculators display clear formulas and breakdowns (such as yearly loan amortization schedules and percentage steps), and our JSON Validator reports exact syntax error lines and columns.',
  },
];

export function HomePage() {
  const { navigate } = useRouter();
  const shortcut = useShortcutHint();
  const { recentSlugs, clearRecent } = useRecentToolSlugs();
  const [heroQuery, setHeroQuery] = useState('');
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [activeCapsule, setActiveCapsule] = useState<'all' | CategoryId>('all');
  const [spotlightCategory, setSpotlightCategory] = useState<CategoryId | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const spotlightTimerRef = useRef<number | null>(null);

  const filteredHeroTools = useMemo(
    () => (heroQuery.trim() ? searchTools(heroQuery).slice(0, 8) : []),
    [heroQuery]
  );

  const recentTools = useMemo(
    () => recentSlugs.map((slug) => TOOL_MAP[slug]).filter(Boolean),
    [recentSlugs]
  );

  const categoryCapsuleItems = useMemo(
    () => [
      { id: 'all' as const, label: 'All Tools', count: TOOLS.length },
      ...ALL_CATEGORY_CARDS.map((group) => ({
        id: group.categoryId,
        label: group.headline,
        count: getToolsByCategory(group.categoryId).length,
      })),
    ],
    []
  );

  useEffect(() => {
    return () => {
      if (spotlightTimerRef.current) {
        window.clearTimeout(spotlightTimerRef.current);
      }
    };
  }, []);

  const handleCategoryCapsuleClick = (target: 'all' | CategoryId) => {
    setActiveCapsule(target);

    if (spotlightTimerRef.current) {
      window.clearTimeout(spotlightTimerRef.current);
    }

    const elId = target === 'all' ? 'all-categories-section' : `category-box-${target}`;
    const targetEl = document.getElementById(elId);

    if (targetEl) {
      const headerOffset = 88;
      const top = targetEl.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }

    if (target !== 'all') {
      // Retrigger spotlight animation cleanly even when clicking the same capsule twice
      setSpotlightCategory(null);
      window.requestAnimationFrame(() => {
        setSpotlightCategory(target);
      });
      spotlightTimerRef.current = window.setTimeout(() => {
        setSpotlightCategory(null);
      }, 2000);
    } else {
      setSpotlightCategory(null);
    }
  };

  useEffect(() => {
    setActiveResultIndex(0);
  }, [heroQuery]);

  useSEO({
    title: 'Free Online PDF, Image, Video & Utility Tools | Toolixoo',
    description: `Use ${TOOLS.length} free, fast online tools on Toolixoo—compress images to 100KB, merge or shrink PDFs, edit videos, and calculate scores instantly with no sign-up.`,
    path: '/',
    faqs: HOME_FAQS,
  });

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredHeroTools.length > 0) {
      const target = filteredHeroTools[activeResultIndex] || filteredHeroTools[0];
      navigate(target.path);
    } else if (!heroQuery.trim()) {
      navigate('/all-tools/');
    }
  };

  const handleHeroKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filteredHeroTools.length) {
      if (e.key === 'Escape' && heroQuery) {
        setHeroQuery('');
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveResultIndex((prev) => (prev + 1) % filteredHeroTools.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveResultIndex((prev) => (prev - 1 + filteredHeroTools.length) % filteredHeroTools.length);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setHeroQuery('');
    }
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl lg:text-[3.15rem] lg:leading-[1.12]">
            Fast, Private Online Tools for Images, PDFs &amp; Everyday Work.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#475569] sm:text-lg">
            Compress images to 100KB, turn images into PDFs, merge and shrink PDFs, calculate loan EMIs and percentages, and format JSON—processed locally in your browser with zero file uploads.
          </p>

          {/* Clean, unified Hero Search Bar */}
          <div className="relative mx-auto mt-8 max-w-2xl">
            <form onSubmit={handleHeroSearchSubmit} role="search" aria-label="Search tools">
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white p-1.5 pl-3.5 shadow-sm transition-all focus-within:border-[#2563EB] focus-within:ring-4 focus-within:ring-[#2563EB]/12 hover:border-slate-400">
                <Search
                  className="h-5 w-5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  inputMode="search"
                  autoComplete="off"
                  spellCheck={false}
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  onKeyDown={handleHeroKeyDown}
                  placeholder="Search tools: image to PDF, compress 100KB, loan EMI, JSON..."
                  aria-label="Search for a tool"
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm sm:text-base text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                />
                {heroQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeroQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="submit"
                  className="btn-primary h-10 px-4 sm:px-5 text-sm rounded-lg"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Live instant search dropdown */}
            {heroQuery.trim() && (
              <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-xl">
                {filteredHeroTools.length === 0 ? (
                  <div className="p-6 text-center">
                    <p className="text-sm font-semibold text-[#0F172A]">
                      No matching tools for &ldquo;{heroQuery}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Try searching for Image to PDF, Image Compressor, Merge PDF, Loan EMI, Percentage, JSON, or Base64.
                    </p>
                  </div>
                ) : (
                  <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto p-1.5" role="listbox" aria-label="Matching tools">
                    {filteredHeroTools.map((tool, idx) => {
                      const isActive = idx === activeResultIndex;
                      return (
                        <li key={tool.slug} role="option" aria-selected={isActive}>
                          <Link
                            to={tool.path}
                            onMouseEnter={() => setActiveResultIndex(idx)}
                            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                              isActive ? 'bg-blue-50/75' : 'hover:bg-slate-50'
                            }`}
                          >
                            <ToolBadgeIcon
                              slug={tool.slug}
                              category={tool.category}
                              iconName={tool.iconName}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#0F172A] truncate">
                                {tool.name}
                              </p>
                              <p className="text-xs text-[#64748B] truncate">
                                {CATEGORY_MAP[tool.category].name} · {tool.shortDescription}
                              </p>
                            </div>
                            <ArrowRight
                              className={`h-4 w-4 shrink-0 ${
                                isActive ? 'text-[#2563EB]' : 'text-slate-400'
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
            )}
          </div>

          {/* Animated Category Capsules Navigation (smooth scroll + spotlight below) */}
          <nav
            aria-label="Jump to tool category"
            className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-2.5"
          >
            {categoryCapsuleItems.map((item, idx) => {
              const isActive = activeCapsule === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  data-active={isActive}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: idx * 0.025,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleCategoryCapsuleClick(item.id)}
                  className="category-capsule-btn relative inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer overflow-hidden"
                >
                  {isActive && (
                    <motion.span
                      layoutId="hero-category-capsule-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#2563EB]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                  <span className="category-capsule-count relative z-10 inline-flex min-w-[1.35rem] items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums">
                    {item.count}
                  </span>
                </motion.button>
              );
            })}
          </nav>

          {/* Calm, authoritative trust guarantees */}
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-4 border-t border-slate-100 pt-7 text-left sm:grid-cols-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">100% Browser-Local</p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                  Files never leave your device.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">No Account Needed</p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                  Open any tool and finish immediately.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Zero Upload Wait</p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                  Instant local processing on desktop &amp; mobile.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">No Watermarks</p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                  Clean exports and transparent formulas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* RECENTLY USED QUICK-ACCESS (shown only when user has local tool history) */}
        {recentTools.length > 0 && (
          <section aria-labelledby="recent-tools-heading" className="pt-10 pb-2">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                <h2
                  id="recent-tools-heading"
                  className="text-sm font-bold tracking-tight text-[#0F172A]"
                >
                  Recently Used on This Device
                </h2>
              </div>
              <button
                type="button"
                onClick={clearRecent}
                className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                Clear history
              </button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentTools.map((tool) => (
                <Link
                  key={tool.slug}
                  to={tool.path}
                  className="surface-card-interactive group flex items-center gap-3 rounded-xl px-4 py-3"
                >
                  <ToolBadgeIcon
                    slug={tool.slug}
                    category={tool.category}
                    iconName={tool.iconName}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2563EB] truncate transition-colors">
                      {tool.name}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {CATEGORY_MAP[tool.category].name}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* DEDICATED AI TOOLS HUB BANNER */}
        <section aria-labelledby="ai-hub-spotlight-heading" className="pt-12">
          <div className="surface-card flex flex-col gap-5 rounded-2xl border border-blue-500/20 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                New · Dedicated AI Productivity Suite
              </div>
              <h2
                id="ai-hub-spotlight-heading"
                className="mt-1.5 text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl"
              >
                Explore the Toolixoo AI Tools Hub
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                Chat with multi-page PDFs with page citations, build ATS-friendly resumes, draft emails, extract meeting action items, summarize reports, and polish grammar—free with zero sign-up.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/ai-tools/" className="btn-primary whitespace-nowrap">
                Open AI Tools Hub
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/ai-tools/chat-with-pdf/" className="btn-secondary whitespace-nowrap">
                Try Chat with PDF
              </Link>
            </div>
          </div>
        </section>

        {/* ALL TOOL CATEGORIES IN UNIFIED BOXED LAYOUT */}
        <section
          id="all-categories-section"
          aria-labelledby="core-categories-heading"
          className="scroll-mt-20 py-14"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">
                All Tool Categories
              </p>
              <h2
                id="core-categories-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
              >
                Explore All {CATEGORIES.length} Tool Categories
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#64748B]">
                Launch our top AI, image, PDF, video, audio, calculator, social media, business, text, and developer tools directly—organized by category.
              </p>
            </div>
            <Link
              to="/all-tools/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              Browse full directory ({TOOLS.length} tools)
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* All 9 Categories: Clean 3x3 Desktop Grid */}
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {ALL_CATEGORY_CARDS.map((group) => {
              const cat = CATEGORY_MAP[group.categoryId];
              const totalCount = getToolsByCategory(group.categoryId).length;
              const isHighlighted = spotlightCategory === group.categoryId;

              return (
                <div
                  key={group.categoryId}
                  id={`category-box-${group.categoryId}`}
                  className={`surface-card scroll-mt-24 flex flex-col rounded-xl p-6 transition-all duration-300 ${
                    isHighlighted ? 'category-card-spotlight' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <CategoryBadgeIcon
                      categoryId={group.categoryId}
                      iconName={cat.iconName}
                      size="md"
                    />
                    <span className="text-xs font-medium text-[#64748B] tabular-nums">
                      {totalCount} tools
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-bold text-[#0F172A]">
                    <Link to={cat.path} className="hover:text-[#2563EB] transition-colors">
                      {group.headline}
                    </Link>
                  </h3>
                  <p className="mt-2 line-clamp-2 min-h-[2.75rem] text-sm leading-relaxed text-[#64748B]">
                    {group.summary}
                  </p>

                  {/* Direct flagship tool shortcuts */}
                  <ul className="mt-5 flex-1 divide-y divide-slate-100 border-t border-slate-100">
                    {group.featuredSlugs.map((slug) => {
                      const tool = TOOL_MAP[slug];
                      if (!tool) return null;
                      return (
                        <li key={slug}>
                          <Link
                            to={tool.path}
                            className="group flex items-center justify-between gap-2 py-2.5 text-sm font-medium text-[#0F172A] hover:text-[#2563EB] transition-colors"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <ToolBadgeIcon
                                slug={tool.slug}
                                category={tool.category}
                                iconName={tool.iconName}
                                size="xs"
                              />
                              <span className="truncate">{tool.name}</span>
                            </span>
                            <ArrowRight
                              className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:translate-x-0.5 group-hover:text-[#2563EB] transition-all"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>

                  <Link
                    to={cat.path}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                  >
                    Explore all {cat.name}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* HIGH-INTENT QUICK TASKS (9 CORE WORKFLOWS) */}
        <section aria-labelledby="popular-tasks-heading" className="border-t border-slate-200 py-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="popular-tasks-heading"
                className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
              >
                Most Requested Online Tasks
              </h2>
              <p className="mt-1.5 text-sm text-[#64748B]">
                Launch our nine most-used browser workflows directly in one click.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {HIGH_INTENT_TASKS.map((item) => {
              const tool = TOOL_MAP[item.slug];
              if (!tool) return null;
              return (
                <Link
                  key={item.slug}
                  to={tool.path}
                  className="surface-card-interactive group flex flex-col rounded-xl p-5"
                >
                  <div className="flex items-center gap-3">
                    <ToolBadgeIcon
                      slug={tool.slug}
                      category={tool.category}
                      iconName={tool.iconName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#2563EB]">
                        {CATEGORY_MAP[tool.category].name}
                      </p>
                      <h3 className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors truncate">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-3 flex-1 text-xs leading-relaxed text-[#64748B]">
                    {item.subtitle}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                    Open {tool.name}
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* POPULAR INDIAN EXAM & TARGET-SIZE QUICK PRESETS (PROGRAMMATIC SEO HUB) */}
        <section aria-labelledby="quick-presets-heading" className="border-t border-slate-200 py-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">
                Ready-to-Use Form &amp; Exam Presets
              </p>
              <h2
                id="quick-presets-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]"
              >
                Popular Exam, Passport &amp; Target-KB Presets
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#64748B]">
                Launch pre-configured tools for exact portal limits (20KB, 50KB, 100KB, 200KB, 500KB), SSC/PAN/Passport photo sizing, and SSC CGL, NEET, JEE, and UPSC negative marking calculators.
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {PRESET_PAGES.map((preset) => (
              <Link
                key={preset.slug}
                to={preset.path}
                className="surface-card-interactive group flex flex-col justify-between rounded-xl p-4"
              >
                <div>
                  <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#1D4ED8]">
                    {preset.badge}
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                    {preset.name}
                  </h3>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                  Launch Preset
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* RECENTLY ADDED TOOLS */}
        <section aria-labelledby="recent-added-heading" className="border-t border-slate-200 py-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="recent-added-heading"
                className="text-2xl font-bold tracking-tight text-[#0F172A]"
              >
                Recently Added Tools
              </h2>
              <p className="mt-1.5 text-sm text-[#64748B]">
                Our newest browser-local utilities for document preparation, media compression, and privacy hygiene.
              </p>
            </div>
            <Link
              to="/all-tools/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              View all {TOOLS.length} tools
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {RECENTLY_ADDED_SLUGS.map((slug) => {
              const tool = TOOL_MAP[slug];
              if (!tool) return null;
              return (
                <Link
                  key={slug}
                  to={tool.path}
                  className="surface-card-interactive group flex flex-col rounded-xl p-5"
                >
                  <div className="flex items-center gap-3">
                    <ToolBadgeIcon
                      slug={tool.slug}
                      category={tool.category}
                      iconName={tool.iconName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#64748B]">
                        {CATEGORY_MAP[tool.category].name}
                      </p>
                      <h3 className="truncate text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                        {tool.name}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-3 flex-1 text-xs leading-relaxed text-[#64748B]">
                    {tool.shortDescription}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                    Open Tool
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* HOW IT WORKS (3-STEP OFFICE WORKFLOW) */}
        <section aria-labelledby="how-it-works-home-heading" className="border-t border-slate-200 py-14">
          <div className="max-w-2xl">
            <h2
              id="how-it-works-home-heading"
              className="text-2xl font-bold tracking-tight text-[#0F172A]"
            >
              How Toolixoo Works
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Finish routine image, PDF, calculation, and formatting tasks in three clean steps—without installing software or uploading files.
            </p>
          </div>

          <ol className="mt-7 grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <li
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 font-mono text-xs font-bold text-[#2563EB] tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* PRACTICAL GUIDES & TUTORIALS (ORIGINAL EDITORIAL LIBRARY) */}
        <section aria-labelledby="featured-guides-heading" className="border-t border-slate-200 py-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">
                Editorial Guides &amp; Tutorials
              </p>
              <h2
                id="featured-guides-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]"
              >
                Practical How-To Guides
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#64748B]">
                Original, plain-English guides covering SSC &amp; competitive exam negative marking, 100KB form photo rules, private PDF workflows, loan EMI math, and video formats.
              </p>
            </div>
            <Link
              to="/guides/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              Read all {GUIDES.length} guides
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {GUIDES.slice(0, 6).map((guide) => (
              <article
                key={guide.slug}
                className="surface-card-interactive group flex flex-col rounded-xl p-5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                  <span className="font-semibold text-[#2563EB]">{guide.category}</span>
                  <span className="font-mono tabular-nums">{guide.readMinutes} min read</span>
                </div>
                <h3 className="mt-2.5 text-sm font-bold leading-snug text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  <Link to={guide.path}>{guide.title}</Link>
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-[#64748B]">
                  {guide.excerpt}
                </p>
                <Link
                  to={guide.path}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]"
                >
                  Read Guide
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Reserved safe AdSense slot inside homepage content area */}
        <AdSlot placement="homepageContent" />

        {/* TRUST & METHODOLOGY SECTION */}
        <section aria-labelledby="trust-heading" className="border-t border-slate-200 py-16">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#2563EB]">
                Built for Reliability
              </p>
              <h2 id="trust-heading" className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                Why People Trust Toolixoo
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                Many free online tool sites upload your private documents to remote servers, clutter screens with fake download buttons, or hide behind surprise paywalls. Toolixoo is built on standard browser technology so you stay in control of your files and data.
              </p>
              <div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold text-[#2563EB]">
                <Link to="/privacy-policy/" className="hover:underline">
                  Read Privacy Policy →
                </Link>
                <Link to="/about/" className="hover:underline">
                  About Our Approach →
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-[#0F172A]">Local Browser Execution</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  Image compression uses the HTML5 Canvas API, PDF tools run on pdf-lib and Mozilla PDF.js, and password generation uses Web Crypto—directly inside your tab.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-[#0F172A]">Verifiable Math &amp; Diagnostics</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  Financial calculators display exact formulas and amortization tables, while developer validators pinpoint syntax issues by line and column.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-[#0F172A]">Honest Limits &amp; Clear Errors</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  Every tool clearly explains supported formats, file limits, and trade-offs (such as lossless vs. lossy compression) in plain English.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-[#0F172A]">Consistent, Clutter-Free UI</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  No sign-up walls, no watermarks on exported files, and fast keyboard navigation (
                  <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-[10px] font-mono text-slate-600">
                    {shortcut.label}
                  </kbd>
                  ) across all {CATEGORIES.length} categories.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* HOMEPAGE FAQS */}
        <section aria-labelledby="home-faq-heading" className="border-t border-slate-200 py-16">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="home-faq-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
                Frequently Asked Questions
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                Straightforward answers about file privacy, accuracy, and free access.
              </p>
              <Link
                to="/faq/"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
              >
                Read full FAQ
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="lg:col-span-8">
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {HOME_FAQS.map((faq, idx) => {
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
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Start with our most trusted browser tools
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#64748B]">
            Compress images to 100KB, merge or shrink PDFs, verify loan EMIs, or browse all {TOOLS.length} free utilities—zero sign-up required.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/image-compressor/" className="btn-primary px-6 py-3">
              Compress Image to 100KB
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/pdf-merger/" className="btn-secondary px-6 py-3">
              Merge PDF Files
            </Link>
            <Link to="/all-tools/" className="btn-secondary px-6 py-3">
              Browse All {TOOLS.length} Tools
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
