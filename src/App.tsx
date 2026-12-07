import { useEffect, useState } from 'react';
import { CATEGORIES, TOOLS } from './data/toolsCatalog';
import { RouterProvider, useRouter } from './lib/router';
import { ToastProvider } from './lib/toast';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { HomePage } from './pages/HomePage';
import { AllToolsPage } from './pages/AllToolsPage';
import { CategoryPage } from './pages/CategoryPage';
import { ToolPage } from './pages/ToolPage';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  TermsPage,
  DisclaimerPage,
  FaqPage,
} from './pages/InfoPages';
import { NotFoundPage } from './pages/NotFoundPage';

const CATEGORY_PATH_MAP = new Map(CATEGORIES.map((c) => [c.path, c.id]));
const TOOL_PATH_MAP = new Map(TOOLS.map((t) => [t.path, t.slug]));

const RETIRED_ROUTE_REDIRECTS: Record<string, string> = {
  '/jpg-to-pdf/': '/image-to-pdf/',
  '/youtube-title-generator/': '/social-media-tools/',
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

    const categoryId = CATEGORY_PATH_MAP.get(pathname);
    if (categoryId) return <CategoryPage categoryId={categoryId} />;

    const toolSlug = TOOL_PATH_MAP.get(pathname);
    if (toolSlug) return <ToolPage slug={toolSlug} />;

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
        {renderRoute()}
      </main>

      <Footer />

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </RouterProvider>
  );
}
