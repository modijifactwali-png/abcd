import { ArrowLeft, ChevronRight } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import type { BreadcrumbItem } from '../lib/seo';

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  showBackButton?: boolean;
  backFallback?: string;
}

export function Breadcrumbs({
  items,
  showBackButton = false,
  backFallback = '/',
}: BreadcrumbsProps) {
  const { goBack } = useRouter();

  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2.5">
      {showBackButton && (
        <>
          <button
            type="button"
            onClick={() => goBack(backFallback)}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer"
            aria-label="Go back to previous page"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
        </>
      )}

      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[#64748B]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.path} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  className="h-3.5 w-3.5 text-slate-400 shrink-0"
                  aria-hidden="true"
                />
              )}
              {isLast ? (
                <span aria-current="page" className="font-medium text-[#0F172A]">
                  {item.name}
                </span>
              ) : (
                <Link
                  to={item.path}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
