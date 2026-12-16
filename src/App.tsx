import { Suspense, lazy, useEffect, useState } from 'react';
import { CATEGORIES, TOOLS } from './data/toolsCatalog';
import { PRESET_PATH_MAP } from './data/presetPagesData';
import { RouterProvider, useRouter } from './lib/router';
import { ToastProvider } from './lib/toast';
import { ThemeProvider } from './lib/theme';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { CookieConsent } from './components/CookieConsent';
import { HomePage } from './pages/HomePage';

const AllToolsPage = lazy(() =>
  import('./pages/AllToolsPage').then((m) => ({ default: m.AllToolsPage }))
);
const CategoryPage = lazy(() =>
  import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage }))
);
const ToolPage = lazy(() =>
  import('./pages/ToolPage').then((m) => ({ default: m.ToolPage }))
);
const AiToolsHubPage = lazy(() =>
  import('./pages/AiToolsHubPage').then((m) => ({ default: m.AiToolsHubPage }))
);
const PresetToolPage = lazy(() =>
  import('./pages/PresetToolPage').then((m) => ({ default: m.PresetToolPage }))
);
const ImageEditorStudio = lazy(() =>
  import('./tools/image/ImageEditorTool').then((m) => ({ default: m.ImageEditorTool }))
);
const AboutPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.TermsPage }))
);
const DisclaimerPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.DisclaimerPage }))
);
const FaqPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.FaqPage }))
);
const GuidesIndexPage = lazy(() =>
  import('./pages/GuidesPage').then((m) => ({ default: m.GuidesIndexPage }))
);
const GuideDetailPage = lazy(() =>
  import('./pages/GuidesPage').then((m) => ({ default: m.GuideDetailPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const CATEGORY_PATH_MAP = new Map(CATEGORIES.map((c) => [c.path, c.id]));
const TOOL_PATH_MAP = new Map(TOOLS.map((t) => [t.path, t.slug]));

const RETIRED_ROUTE_REDIRECTS: Record<string, string> = {
  // High-intent SEO keyword aliases → canonical tool routes
  '/compress-image/': '/image-compressor/',
  '/image-filters/': '/image-editor/',
  '/photo-editor/': '/image-editor/',
  '/edit-image/': '/image-editor/',
  '/resize-image/': '/image-resizer/',
  '/remove-background/': '/image-background-remover/',
  '/background-remover/': '/image-background-remover/',
  '/bg-remover/': '/image-background-remover/',
  '/convert-image/': '/image-converter/',
  '/crop-image/': '/image-cropper/',
  '/jpg-to-pdf/': '/image-to-pdf/',
  '/png-to-pdf/': '/image-to-pdf/',
  '/images-to-pdf/': '/image-to-pdf/',
  '/merge-pdf/': '/pdf-merger/',
  '/split-pdf/': '/pdf-splitter/',
  '/compress-pdf/': '/pdf-compressor/',
  '/rotate-pdf/': '/pdf-page-rotator/',
  '/protect-pdf/': '/pdf-password-protection/',
  '/pdf-unlocker/': '/pdf-tools/',
  '/unlock-pdf/': '/pdf-tools/',
  '/convert-pdf/': '/pdf-converter/',
  '/word-to-pdf/': '/pdf-converter/',
  '/doc-to-pdf/': '/pdf-converter/',
  '/docx-to-pdf/': '/pdf-converter/',
  '/rtf-to-pdf/': '/pdf-converter/',
  '/pdf-to-word/': '/pdf-converter/',
  '/pdf-to-doc/': '/pdf-converter/',
  '/pdf-to-docx/': '/pdf-converter/',
  '/excel-to-pdf/': '/pdf-converter/',
  '/xlsx-to-pdf/': '/pdf-converter/',
  '/xls-to-pdf/': '/pdf-converter/',
  '/csv-to-pdf/': '/pdf-converter/',
  '/pdf-to-excel/': '/pdf-converter/',
  '/pdf-to-xlsx/': '/pdf-converter/',
  '/pdf-to-csv/': '/pdf-converter/',
  '/ppt-to-pdf/': '/pdf-converter/',
  '/pptx-to-pdf/': '/pdf-converter/',
  '/powerpoint-to-pdf/': '/pdf-converter/',
  '/pdf-to-ppt/': '/pdf-converter/',
  '/pdf-to-pptx/': '/pdf-converter/',
  '/pdf-to-powerpoint/': '/pdf-converter/',
  '/pdf-to-png/': '/pdf-converter/',
  '/html-to-pdf/': '/pdf-converter/',
  '/text-to-pdf/': '/pdf-converter/',
  '/txt-to-pdf/': '/pdf-converter/',
  '/markdown-to-pdf/': '/pdf-converter/',
  '/video-quality-upscaler/': '/video-upscaler/',
  '/upscale-video/': '/video-upscaler/',
  '/video-enhancer/': '/video-upscaler/',
  '/video-subtitle-remover/': '/video-tools/',
  '/remove-video-subtitles/': '/video-tools/',
  '/subtitle-remover/': '/video-tools/',
  '/guides/clean-subtitles-and-upscale-video-quality-guide/': '/guides/',
  '/convert-video/': '/video-converter/',
  '/mp4-to-gif/': '/video-to-gif/',
  '/video-to-audio/': '/extract-audio-from-video/',
  '/video-to-mp3/': '/extract-audio-from-video/',
  '/compress-video/': '/video-compressor/',
  '/remove-audio-from-video/': '/mute-video/',
  '/watermark-video/': '/video-watermark/',
  '/video-speed-changer/': '/change-video-speed/',
  '/negative-marking/': '/negative-marking-calculator/',
  '/exam-marks-calculator/': '/negative-marking-calculator/',
  '/emi-calculator/': '/loan-emi-calculator/',
  '/format-json/': '/json-formatter/',
  '/base64-to-text/': '/base64-encoder-decoder/',
  '/base64-decoder/': '/base64-encoder-decoder/',
  '/base64-encoder/': '/base64-encoder-decoder/',
  '/remove-duplicates/': '/remove-duplicate-lines/',
  '/qr-generator/': '/qr-code-generator/',
  '/chat-with-pdf/': '/ai-tools/chat-with-pdf/',
  '/ai-resume-builder/': '/ai-tools/ai-resume-builder/',
  '/ai-email-writer/': '/ai-tools/ai-email-writer/',
  '/ai-meeting-notes/': '/ai-tools/ai-meeting-notes/',
  '/ai-text-summarizer/': '/ai-tools/ai-text-summarizer/',
  '/ai-grammar-checker/': '/ai-tools/ai-grammar-checker/',
  '/epub-to-pdf/': '/epub-converter/',
  '/sign-pdf/': '/pdf-form-filler/',
  '/heic-converter/': '/heic-to-jpg/',
  '/image-ocr/': '/image-to-text-ocr/',
  '/image-to-svg/': '/image-to-svg-converter/',
  '/trim-video/': '/video-trimmer/',
  '/trim-audio/': '/audio-trimmer/',
  '/merge-audio/': '/audio-merger/',
  '/invoice-maker/': '/invoice-generator/',
  '/meeting-planner/': '/time-zone-meeting-planner/',
  // Retired legacy routes
  '/youtube-title-generator/': '/social-media-tools/',
  '/youtube-thumbnail-downloader/': '/social-media-tools/',
  '/internet-speed-test/': '/other-tools/',
  '/video-audio-downloaders/': '/all-tools/',
  '/youtube-video-downloader/': '/all-tools/',
  '/youtube-audio-downloader/': '/all-tools/',
  '/instagram-video-downloader/': '/all-tools/',
  '/instagram-reels-downloader/': '/all-tools/',
  '/instagram-photo-downloader/': '/all-tools/',
  '/facebook-video-downloader/': '/all-tools/',
  '/facebook-reels-downloader/': '/all-tools/',
  '/tiktok-video-downloader/': '/all-tools/',
  '/tiktok-audio-downloader/': '/all-tools/',
  '/x-twitter-video-downloader/': '/all-tools/',
  '/vimeo-video-downloader/': '/all-tools/',
  '/dailymotion-video-downloader/': '/all-tools/',
  '/pinterest-video-downloader/': '/all-tools/',
  '/reddit-video-downloader/': '/all-tools/',
  '/twitch-clip-downloader/': '/all-tools/',
  '/soundcloud-audio-downloader/': '/all-tools/',
};

function RouteFallback() {
  return (
    <div
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
      <div className="mt-4 h-9 w-72 max-w-full animate-pulse rounded-lg bg-slate-200" />
      <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
      <div className="mt-8 h-72 w-full animate-pulse rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}

function AppShell() {
  const { pathname, navigate } = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);

  const redirectTarget = RETIRED_ROUTE_REDIRECTS[pathname];
  useEffect(() => {
    if (redirectTarget) {
      navigate(redirectTarget, { replace: true });
    }
  }, [redirectTarget, navigate]);

  const renderRoute = () => {
    if (redirectTarget) return null;
    if (pathname === '/') return <HomePage />;
    if (pathname === '/all-tools/') return <AllToolsPage />;
    if (pathname === '/ai-tools/') return <AiToolsHubPage />;

    const categoryId = CATEGORY_PATH_MAP.get(pathname);
    if (categoryId) return <CategoryPage categoryId={categoryId} />;

    const toolSlug = TOOL_PATH_MAP.get(pathname);
    if (toolSlug) return <ToolPage slug={toolSlug} />;

    const presetPage = PRESET_PATH_MAP.get(pathname);
    if (presetPage) return <PresetToolPage preset={presetPage} />;

    if (pathname === '/guides/') return <GuidesIndexPage />;
    if (pathname.startsWith('/guides/')) {
      const slug = pathname.replace(/^\/guides\//, '').replace(/\/$/, '');
      if (slug) return <GuideDetailPage slug={slug} />;
    }

    switch (pathname) {
      case '/about/':
        return <AboutPage />;
      case '/contact/':
        return <ContactPage />;
      case '/privacy-policy/':
        return <PrivacyPolicyPage />;
      case '/terms/':
        return <TermsPage />;
      case '/disclaimer/':
        return <DisclaimerPage />;
      case '/faq/':
        return <FaqPage />;
      default:
        return <NotFoundPage onOpenSearch={() => setSearchOpen(true)} />;
    }
  };

  if (!redirectTarget && pathname === '/image-editor/') {
    return (
      <div className="h-dvh w-full overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
        <Suspense fallback={<RouteFallback />}>
          <ImageEditorStudio fullscreen />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#2563EB] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Header onOpenSearch={() => setSearchOpen(true)} />

      <main id="main-content" className="flex-1">
        <Suspense fallback={<RouteFallback />}>{renderRoute()}</Suspense>
      </main>

      <Footer />

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <CookieConsent />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}
