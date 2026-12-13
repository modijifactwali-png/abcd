import { useEffect, useState } from 'react';
import { Search, Menu, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { useShortcutHint } from '../lib/platform';
import { BrandLogo } from './BrandLogo';
import { ThemeSwitcher } from './ThemeSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onOpenSearch: () => void;
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'All Tools', path: '/all-tools/' },
  { label: 'AI Tools', path: '/ai-tools/' },
  { label: 'Image Tools', path: '/image-tools/' },
  { label: 'PDF Tools', path: '/pdf-tools/' },
  { label: 'Video Tools', path: '/video-tools/' },
  { label: 'Calculators', path: '/calculators/' },
  { label: 'Guides', path: '/guides/' },
];

export function Header({ onOpenSearch }: HeaderProps) {
  const { pathname } = useRouter();
  const shortcut = useShortcutHint();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenSearch();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [onOpenSearch]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand mark */}
        <Link
          to="/"
          className="inline-flex items-center shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 transition-opacity hover:opacity-90"
          aria-label="Toolixoo Home"
        >
          <BrandLogo />
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-6"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.path === '/guides/'
                ? pathname.startsWith('/guides/')
                : item.path === '/ai-tools/'
                  ? pathname.startsWith('/ai-tools/')
                  : pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#2563EB] text-[#2563EB]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Install App, animated theme switcher, search trigger & mobile toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />
          <ThemeSwitcher />

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={`Search tools (${shortcut.label})`}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 sm:px-3 text-sm font-medium text-[#475569] hover:border-slate-300 hover:bg-white hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden xl:inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-mono text-slate-500">
              {shortcut.label}
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#0F172A] hover:bg-slate-50 lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.path === '/guides/'
                  ? pathname.startsWith('/guides/')
                  : item.path === '/ai-tools/'
                    ? pathname.startsWith('/ai-tools/')
                    : pathname === item.path;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    aria-current={isActive ? 'page' : undefined}
                    className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-[#2563EB]'
                        : 'text-[#334155] hover:bg-slate-50 hover:text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="pt-1 border-t border-slate-100">
              <Link
                to="/social-media-tools/"
                className="block rounded-lg px-3 py-2 text-sm text-[#475569] hover:bg-slate-50"
              >
                Social Media Tools
              </Link>
              <Link
                to="/other-tools/"
                className="block rounded-lg px-3 py-2 text-sm text-[#475569] hover:bg-slate-50"
              >
                Utility Tools
              </Link>
              <Link
                to="/text-tools/"
                className="block rounded-lg px-3 py-2 text-sm text-[#475569] hover:bg-slate-50"
              >
                Text Tools
              </Link>
              <Link
                to="/developer-tools/"
                className="block rounded-lg px-3 py-2 text-sm text-[#475569] hover:bg-slate-50"
              >
                Developer Tools
              </Link>
              <Link
                to="/about/"
                className="block rounded-lg px-3 py-2 text-sm text-[#475569] hover:bg-slate-50"
              >
                About Toolixoo
              </Link>
              <PWAInstallButton variant="mobile-menu" />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
