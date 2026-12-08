import { ArrowRight } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_MAP,
  getToolsByCategory,
  type CategoryId,
} from '../data/toolsCatalog';
import { Link } from '../lib/router';
import { useSEO } from '../lib/seo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ToolIcon } from '../components/ToolIcon';
import { AdSlot } from '../components/AdSlot';

export function CategoryPage({ categoryId }: { categoryId: CategoryId }) {
  const category = CATEGORY_MAP[categoryId];
  const tools = getToolsByCategory(categoryId);
  const otherCategories = CATEGORIES.filter((c) => c.id !== categoryId);

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: category.name, path: category.path },
  ];

  useSEO({
    title: category.seoTitle,
    description: category.seoDescription,
    path: category.path,
    breadcrumbs,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs items={breadcrumbs} />

      <header className="max-w-3xl">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <ToolIcon name={category.iconName} className="h-5 w-5" />
          </span>
          <span className="text-xs font-semibold text-[#64748B] tabular-nums">
            {tools.length} {tools.length === 1 ? 'free tool' : 'free tools'} · Browser-based
          </span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
          {category.name}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          {category.longDescription}
        </p>
      </header>

      {/* Category Tools Grid */}
      <section aria-label={`${category.name} list`} className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Link
            key={tool.slug}
            to={tool.path}
            className="surface-card-interactive group flex flex-col rounded-xl p-6"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#2563EB] group-hover:bg-blue-50 transition-colors">
                <ToolIcon name={tool.iconName} className="h-5 w-5" />
              </span>
              <h2 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                {tool.name}
              </h2>
            </div>
            <p className="mt-3.5 flex-1 text-sm leading-relaxed text-[#64748B]">
              {tool.shortDescription}
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
              Open Tool
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        ))}
      </section>

      <AdSlot placement="categoryContent" />

      {/* Explore other categories */}
      <section aria-labelledby="other-categories-heading" className="mt-16 border-t border-slate-200 pt-12">
        <h2 id="other-categories-heading" className="text-xl font-bold text-[#0F172A]">
          Explore Other Categories
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {otherCategories.map((cat) => (
            <Link
              key={cat.id}
              to={cat.path}
              className="surface-card-interactive group flex items-center gap-3.5 rounded-xl p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                <ToolIcon name={cat.iconName} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                  {getToolsByCategory(cat.id).length} tools
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
