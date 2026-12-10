import { ArrowLeft, Search } from 'lucide-react';
import { TOOLS } from '../data/toolsCatalog';
import { Link } from '../lib/router';
import { useSEO } from '../lib/seo';

export function NotFoundPage({ onOpenSearch }: { onOpenSearch: () => void }) {
  useSEO({
    title: 'Page Not Found (404) — Toolixoo',
    description: 'The page you requested could not be found on Toolixoo.',
    path: '/404/',
    noindex: true,
  });

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-sm font-bold text-[#2563EB]">404</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
        The tool or page URL you entered does not exist or may have moved. Browse all {TOOLS.length} tools or search directly below.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="btn-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Homepage
        </Link>
        <button type="button" onClick={onOpenSearch} className="btn-secondary">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search Tools
        </button>
      </div>
    </div>
  );
}
