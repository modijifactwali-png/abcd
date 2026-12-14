import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';
import { CATEGORIES, CATEGORY_MAP, TOOL_MAP, TOOLS } from '../data/toolsCatalog';
import { TOOL_SEO_CONTENT } from '../data/seoContent';
import { GUIDES } from '../data/guidesData';
import { PRESET_PAGES, PRESET_PAGE_MAP } from '../data/presetPagesData';

const ORIGIN = 'https://toolixoo.com';
const LOGO_URL = `${ORIGIN}/pwa-512x512.png`;
const BUILD_DATE = new Date().toISOString().slice(0, 10);

interface StaticRouteSpec {
  routePath: string; // e.g. '/image-to-pdf/'
  title: string;
  description: string;
  ogType?: 'website' | 'article';
  priority: string;
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  jsonLdGraph: Record<string, unknown>[];
  mainHtml: string;
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsonLd(graph: Record<string, unknown>[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(
    /</g,
    '\\u003c'
  );
}

function baseOrgGraph(): Record<string, unknown>[] {
  return [
    {
      '@type': 'Organization',
      '@id': `${ORIGIN}/#organization`,
      name: 'Toolixoo',
      url: `${ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: LOGO_URL,
        width: 512,
        height: 512,
      },
      description:
        'Free privacy-conscious online tools and practical digital guides platform for everyday tasks.',
    },
    {
      '@type': 'WebSite',
      '@id': `${ORIGIN}/#website`,
      name: 'Toolixoo',
      url: `${ORIGIN}/`,
      inLanguage: 'en-US',
      publisher: { '@id': `${ORIGIN}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${ORIGIN}/all-tools/?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

function breadcrumbNode(items: Array<{ name: string; path: string }>): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${ORIGIN}${item.path}`,
    })),
  };
}

function buildAllRouteSpecs(): StaticRouteSpec[] {
  const routes: StaticRouteSpec[] = [];

  // 1. All Tool Pages (131)
  for (const tool of TOOLS) {
    const category = CATEGORY_MAP[tool.category];
    const seo = TOOL_SEO_CONTENT[tool.slug];
    const title = seo?.seoTitle ?? tool.seoTitle;
    const description = seo?.seoDescription ?? tool.seoDescription;
    const pageH1 = title.replace(/\s*\|\s*Toolixoo\s*$/i, '').trim() || tool.name;
    const whatIs = seo?.whatIs ?? tool.whatIs;
    const whyUse = seo?.whyUse ?? tool.whyUse;
    const faqs = seo?.faqs ?? tool.faqs;
    const canonicalUrl = `${ORIGIN}${tool.path}`;

    const graph: Record<string, unknown>[] = [
      ...baseOrgGraph(),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: category.name, path: category.path },
        { name: tool.name, path: tool.path },
      ]),
      {
        '@type': 'SoftwareApplication',
        name: `${tool.name} — Toolixoo`,
        description,
        applicationCategory: 'UtilitiesApplication',
        applicationSubCategory: category.name,
        operatingSystem: 'All',
        browserRequirements: 'Requires JavaScript and a modern HTML5 browser',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        url: canonicalUrl,
        featureList: tool.features.join('; '),
        publisher: { '@id': `${ORIGIN}/#organization` },
      },
      ...(faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: f.answer,
                },
              })),
            },
          ]
        : []),
    ];

    const relatedLinks = tool.relatedSlugs
      .map((slug) => TOOL_MAP[slug])
      .filter(Boolean)
      .map((rel) => `<li><a href="${escHtml(rel.path)}">${escHtml(rel.name)}</a> — ${escHtml(rel.shortDescription)}</li>`)
      .join('\n          ');

    const presetLinks = PRESET_PAGES.filter((p) => p.parentToolSlug === tool.slug)
      .map((p) => `<li><a href="${escHtml(p.path)}">${escHtml(p.name)}</a> — ${escHtml(p.badge)}</li>`)
      .join('\n          ');

    const guideLinks = GUIDES.filter((g) => g.relatedTools.includes(tool.slug))
      .slice(0, 3)
      .map((g) => `<li><a href="${escHtml(g.path)}">${escHtml(g.title)}</a> — ${escHtml(g.excerpt)}</li>`)
      .join('\n          ');

    const mainHtml = `
        <nav aria-label="Breadcrumb" style="font-size:13px;margin-bottom:12px;">
          <a href="/">Home</a> &rsaquo; <a href="${escHtml(category.path)}">${escHtml(category.name)}</a> &rsaquo; <span>${escHtml(tool.name)}</span>
        </nav>
        <h1>${escHtml(pageH1)}</h1>
        <p>${escHtml(tool.intro)}</p>
        <h2>How to Use ${escHtml(tool.name)}</h2>
        <ol>
          ${tool.instructions.map((step) => `<li>${escHtml(step)}</li>`).join('\n          ')}
        </ol>
        <h2>Key Features</h2>
        <ul>
          ${tool.features.map((feat) => `<li>${escHtml(feat)}</li>`).join('\n          ')}
        </ul>
        ${whatIs ? `<h2>What Is ${escHtml(tool.name)}?</h2><p>${escHtml(whatIs)}</p>` : ''}
        ${whyUse ? `<h2>Why Use Toolixoo ${escHtml(tool.name)}?</h2><p>${escHtml(whyUse)}</p>` : ''}
        ${
          tool.supportedAndLimitations.length > 0
            ? `<h2>Supported Formats &amp; Limitations</h2><ul>\n          ${tool.supportedAndLimitations
                .map((item) => `<li>${escHtml(item)}</li>`)
                .join('\n          ')}\n        </ul>`
            : ''
        }
        ${
          faqs.length > 0
            ? `<h2>Frequently Asked Questions</h2>\n        ${faqs
                .map((f) => `<h3>${escHtml(f.question)}</h3><p>${escHtml(f.answer)}</p>`)
                .join('\n        ')}`
            : ''
        }
        ${relatedLinks ? `<h2>Related Tools</h2><ul>\n          ${relatedLinks}\n        </ul>` : ''}
        ${presetLinks ? `<h2>Quick Target-Size &amp; Exam Presets</h2><ul>\n          ${presetLinks}\n        </ul>` : ''}
        ${guideLinks ? `<h2>Helpful Step-by-Step Guides</h2><ul>\n          ${guideLinks}\n        </ul>` : ''}
      `.trim();

    routes.push({
      routePath: tool.path,
      title,
      description,
      ogType: 'website',
      priority: tool.popular ? '0.9' : '0.8',
      changefreq: 'monthly',
      jsonLdGraph: graph,
      mainHtml,
    });
  }

  // 1B. All Dedicated Exam & Target-Size Preset Landing Pages (14)
  for (const preset of PRESET_PAGES) {
    const category = CATEGORY_MAP[preset.category];
    const parentTool = TOOL_MAP[preset.parentToolSlug];
    const canonicalUrl = `${ORIGIN}${preset.path}`;

    const graph: Record<string, unknown>[] = [
      ...baseOrgGraph(),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: category.name, path: category.path },
        { name: preset.name, path: preset.path },
      ]),
      {
        '@type': 'SoftwareApplication',
        name: `${preset.name} — Toolixoo`,
        description: preset.seoDescription,
        applicationCategory: 'UtilitiesApplication',
        applicationSubCategory: category.name,
        operatingSystem: 'All',
        browserRequirements: 'Requires JavaScript and a modern HTML5 browser',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        url: canonicalUrl,
        featureList: preset.features.join('; '),
        publisher: { '@id': `${ORIGIN}/#organization` },
      },
      ...(preset.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: preset.faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: f.answer,
                },
              })),
            },
          ]
        : []),
    ];

    const relatedLinks = preset.relatedPresetSlugs
      .map((s) => PRESET_PAGE_MAP[s])
      .filter(Boolean)
      .map((rel) => `<li><a href="${escHtml(rel.path)}">${escHtml(rel.name)}</a> — ${escHtml(rel.badge)}</li>`)
      .join('\n          ');

    const mainHtml = `
        <nav aria-label="Breadcrumb" style="font-size:13px;margin-bottom:12px;">
          <a href="/">Home</a> &rsaquo; <a href="${escHtml(category.path)}">${escHtml(category.name)}</a> &rsaquo; <span>${escHtml(preset.name)}</span>
        </nav>
        <h1>${escHtml(preset.h1)}</h1>
        <p>${escHtml(preset.intro)}</p>
        <h2>Quick Specifications</h2>
        <ul>
          ${preset.quickSpecs.map((s) => `<li><strong>${escHtml(s.label)}:</strong> ${escHtml(s.value)}</li>`).join('\n          ')}
        </ul>
        <h2>How to Use ${escHtml(preset.name)}</h2>
        <ol>
          ${preset.instructions.map((step) => `<li>${escHtml(step)}</li>`).join('\n          ')}
        </ol>
        <h2>Key Features</h2>
        <ul>
          ${preset.features.map((feat) => `<li>${escHtml(feat)}</li>`).join('\n          ')}
        </ul>
        ${
          preset.faqs.length > 0
            ? `<h2>Frequently Asked Questions</h2>\n        ${preset.faqs
                .map((f) => `<h3>${escHtml(f.question)}</h3><p>${escHtml(f.answer)}</p>`)
                .join('\n        ')}`
            : ''
        }
        ${parentTool ? `<p>Need full controls? Open <a href="${escHtml(parentTool.path)}">${escHtml(parentTool.name)}</a>.</p>` : ''}
        ${relatedLinks ? `<h2>Related Quick Presets</h2><ul>\n          ${relatedLinks}\n        </ul>` : ''}
      `.trim();

    routes.push({
      routePath: preset.path,
      title: preset.seoTitle,
      description: preset.seoDescription,
      ogType: 'website',
      priority: '0.85',
      changefreq: 'monthly',
      jsonLdGraph: graph,
      mainHtml,
    });
  }

  // 2. All Category Pages (9, including /ai-tools/)
  for (const cat of CATEGORIES) {
    const catTools = TOOLS.filter((t) => t.category === cat.id);
    const graph: Record<string, unknown>[] = [
      ...baseOrgGraph(),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: cat.name, path: cat.path },
      ]),
      {
        '@type': 'ItemList',
        name: cat.name,
        numberOfItems: catTools.length,
        itemListElement: catTools.map((t, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: t.name,
          url: `${ORIGIN}${t.path}`,
        })),
      },
    ];

    const mainHtml = `
        <nav aria-label="Breadcrumb" style="font-size:13px;margin-bottom:12px;">
          <a href="/">Home</a> &rsaquo; <span>${escHtml(cat.name)}</span>
        </nav>
        <h1>Free Online ${escHtml(cat.name)}</h1>
        <p>${escHtml(cat.longDescription)}</p>
        <h2>All ${escHtml(cat.name)} (${catTools.length})</h2>
        <ul>
          ${catTools
            .map(
              (t) =>
                `<li><a href="${escHtml(t.path)}">${escHtml(t.name)}</a> — ${escHtml(t.shortDescription)}</li>`
            )
            .join('\n          ')}
        </ul>
      `.trim();

    routes.push({
      routePath: cat.path,
      title: cat.seoTitle,
      description: cat.seoDescription,
      ogType: 'website',
      priority: '0.9',
      changefreq: 'weekly',
      jsonLdGraph: graph,
      mainHtml,
    });
  }

  // 3. All Editorial Guides (14)
  for (const guide of GUIDES) {
    const canonicalUrl = `${ORIGIN}${guide.path}`;
    const graph: Record<string, unknown>[] = [
      ...baseOrgGraph(),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Guides & Tutorials', path: '/guides/' },
        { name: guide.title, path: guide.path },
      ]),
      {
        '@type': 'Article',
        headline: guide.title,
        description: guide.seoDescription,
        datePublished: guide.publishedDate,
        dateModified: guide.updatedDate,
        articleSection: guide.category,
        inLanguage: 'en-US',
        image: LOGO_URL,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
        author: { '@type': 'Organization', name: guide.author, url: `${ORIGIN}/about/` },
        publisher: { '@id': `${ORIGIN}/#organization` },
      },
      ...(guide.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: guide.faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: f.answer,
                },
              })),
            },
          ]
        : []),
    ];

    const sectionsHtml = guide.sections
      .map((sec) => {
        const paras = sec.paragraphs.map((p) => `<p>${escHtml(p)}</p>`).join('\n        ');
        const bullets = sec.bullets?.length
          ? `<ul>${sec.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>`
          : '';
        return `<h2>${escHtml(sec.heading)}</h2>\n        ${paras}\n        ${bullets}`;
      })
      .join('\n        ');

    const guideToolsHtml = guide.relatedTools
      .map((slug) => TOOL_MAP[slug])
      .filter(Boolean)
      .map((t) => `<li><a href="${escHtml(t.path)}">${escHtml(t.name)}</a> — ${escHtml(t.shortDescription)}</li>`)
      .join('\n          ');

    const mainHtml = `
        <nav aria-label="Breadcrumb" style="font-size:13px;margin-bottom:12px;">
          <a href="/">Home</a> &rsaquo; <a href="/guides/">Guides &amp; Tutorials</a> &rsaquo; <span>${escHtml(guide.title)}</span>
        </nav>
        <h1>${escHtml(guide.title)}</h1>
        <p>${escHtml(guide.excerpt)}</p>
        ${sectionsHtml}
        ${guideToolsHtml ? `<h2>Free Tools Mentioned in This Guide</h2><ul>\n          ${guideToolsHtml}\n        </ul>` : ''}
        ${
          guide.faqs.length > 0
            ? `<h2>Frequently Asked Questions</h2>\n        ${guide.faqs
                .map((f) => `<h3>${escHtml(f.question)}</h3><p>${escHtml(f.answer)}</p>`)
                .join('\n        ')}`
            : ''
        }
      `.trim();

    routes.push({
      routePath: guide.path,
      title: guide.seoTitle,
      description: guide.seoDescription,
      ogType: 'article',
      priority: '0.8',
      changefreq: 'monthly',
      jsonLdGraph: graph,
      mainHtml,
    });
  }

  // 4. Directory, Guides Index & Info Pages
  const staticPages: Array<{
    routePath: string;
    title: string;
    description: string;
    h1: string;
    bodyHtml: string;
    crumbName: string;
    priority: string;
    changefreq: 'weekly' | 'monthly' | 'yearly';
  }> = [
    {
      routePath: '/all-tools/',
      title: `All ${TOOLS.length} Free Online Tools — Fast & No Login | Toolixoo`,
      description: `Explore all ${TOOLS.length} free online tools on Toolixoo—Image, PDF, Video, AI, Calculator, Text, Social, and Developer tools. Fast, private, and no login.`,
      h1: `All ${TOOLS.length} Free Online Tools`,
      crumbName: 'All Tools',
      priority: '0.9',
      changefreq: 'weekly',
      bodyHtml: `<ul>${TOOLS.map((t) => `<li><a href="${escHtml(t.path)}">${escHtml(t.name)}</a> — ${escHtml(t.shortDescription)}</li>`).join('')}</ul>`,
    },
    {
      routePath: '/guides/',
      title: 'Free Practical Guides — PDFs, Images & Exams | Toolixoo',
      description:
        'Read clear, step-by-step guides on resizing photos, JPG to PNG conversion, essay word limits, PDF merging, audio extraction, and JSON—free on Toolixoo.',
      h1: 'Practical Guides & Step-by-Step Tutorials',
      crumbName: 'Guides & Tutorials',
      priority: '0.85',
      changefreq: 'weekly',
      bodyHtml: `<ul>${GUIDES.map((g) => `<li><a href="${escHtml(g.path)}">${escHtml(g.title)}</a> — ${escHtml(g.excerpt)}</li>`).join('')}</ul>`,
    },
    {
      routePath: '/about/',
      title: 'About Toolixoo — Free Browser-Local & AI Tools',
      description: `Discover how Toolixoo builds ${TOOLS.length} free browser-local utilities, AI productivity tools, and practical guides—fast, private, and no login.`,
      h1: 'About Toolixoo',
      crumbName: 'About Us',
      priority: '0.5',
      changefreq: 'yearly',
      bodyHtml: `<p>Toolixoo is an independent, privacy-first suite of ${TOOLS.length} free online utilities, AI productivity tools, and practical digital guides built to help students, professionals, and creators finish everyday work safely without sign-up walls.</p>`,
    },
    {
      routePath: '/contact/',
      title: 'Contact Toolixoo — Feedback, Corrections & Support',
      description:
        'Contact Toolixoo for new tool ideas, bug reports, guide corrections, or privacy questions. Reach our team directly for fast, helpful support.',
      h1: 'Contact Toolixoo',
      crumbName: 'Contact',
      priority: '0.5',
      changefreq: 'yearly',
      bodyHtml:
        '<p>Reach the Toolixoo editorial and engineering team at support@toolixoo.com for tool requests, bug reports, exam preset updates, or privacy questions.</p>',
    },
    {
      routePath: '/faq/',
      title: 'Toolixoo FAQ — Privacy, Speed & Free Online Tools',
      description: `Get quick answers about Toolixoo's ${TOOLS.length} free browser-local and AI tools, privacy guarantees, supported PDF, image, video, and audio formats, and no-login access.`,
      h1: 'Frequently Asked Questions',
      crumbName: 'FAQ',
      priority: '0.6',
      changefreq: 'monthly',
      bodyHtml:
        '<p>Answers to common questions about browser-local file processing, stateless AI tools, privacy, supported formats, and free access on Toolixoo.</p>',
    },
    {
      routePath: '/privacy-policy/',
      title: 'Privacy Policy — Local Browser Processing | Toolixoo',
      description:
        "Read Toolixoo's Privacy Policy covering 100% browser-local file processing, cookies, Google AdSense disclosures, opt-out controls, and privacy rights.",
      h1: 'Privacy Policy',
      crumbName: 'Privacy Policy',
      priority: '0.4',
      changefreq: 'yearly',
      bodyHtml:
        '<p>Toolixoo processes images, PDFs, videos, text, and calculator inputs locally inside your browser so your files never leave your device.</p>',
    },
    {
      routePath: '/terms/',
      title: 'Terms of Service — Free Online Tools | Toolixoo',
      description:
        "Review Toolixoo's Terms of Service covering free tool usage, authorized file processing, intellectual property, and browser-based availability.",
      h1: 'Terms of Service',
      crumbName: 'Terms of Service',
      priority: '0.4',
      changefreq: 'yearly',
      bodyHtml:
        '<p>Clear terms governing your access to and use of Toolixoo browser-based online utilities and published guides.</p>',
    },
    {
      routePath: '/disclaimer/',
      title: 'Disclaimer — Calculators & Online Tools | Toolixoo',
      description:
        'Read the Toolixoo Disclaimer covering calculator accuracy, exam marking scheme verification, browser file processing, and third-party notices.',
      h1: 'Disclaimer',
      crumbName: 'Disclaimer',
      priority: '0.4',
      changefreq: 'yearly',
      bodyHtml:
        '<p>Important notices regarding calculator outputs, official exam marking schemes, browser file processing, and third-party services on Toolixoo.</p>',
    },
  ];

  for (const page of staticPages) {
    routes.push({
      routePath: page.routePath,
      title: page.title,
      description: page.description,
      ogType: 'website',
      priority: page.priority,
      changefreq: page.changefreq,
      jsonLdGraph: [
        ...baseOrgGraph(),
        breadcrumbNode([
          { name: 'Home', path: '/' },
          { name: page.crumbName, path: page.routePath },
        ]),
      ],
      mainHtml: `<h1>${escHtml(page.h1)}</h1>\n        ${page.bodyHtml}`,
    });
  }

  return routes;
}

function renderRouteHtml(template: string, spec: StaticRouteSpec): string {
  const canonicalUrl = `${ORIGIN}${spec.routePath}`;
  const safeTitle = escHtml(spec.title);
  const safeDesc = escHtml(spec.description);
  const ogType = spec.ogType ?? 'website';

  let html = template;

  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    () => `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    () => `<link rel="canonical" href="${escHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/,
    () => `<meta property="og:type" content="${ogType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    () => `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    () => `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    () => `<meta property="og:url" content="${escHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
    () => `<meta property="og:image:alt" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    () => `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    () => `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<script\s+type="application\/ld\+json"\s+id="toolixoo-jsonld-static">[\s\S]*?<\/script>/,
    () => `<script type="application/ld+json" id="toolixoo-jsonld-static">${safeJsonLd(spec.jsonLdGraph)}</script>`
  );
  html = html.replace(
    /<main\b[^>]*>[\s\S]*?<\/main>/,
    () => `<main style="max-width:1120px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.6;">\n        ${spec.mainHtml}\n      </main>`
  );

  return html;
}

function buildSitemapXml(specs: StaticRouteSpec[]): string {
  const seen = new Set<string>();
  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    { loc: `${ORIGIN}/`, lastmod: BUILD_DATE, changefreq: 'weekly', priority: '1.0' },
  ];
  seen.add(`${ORIGIN}/`);

  for (const spec of specs) {
    const loc = `${ORIGIN}${spec.routePath}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    entries.push({
      loc,
      lastmod: BUILD_DATE,
      changefreq: spec.changefreq,
      priority: spec.priority,
    });
  }

  const body = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escHtml(e.loc)}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function generateStaticSeoRoutesPlugin(rootDir: string): Plugin {
  return {
    name: 'generate-static-seo-routes',
    apply: 'build',
    closeBundle(error?: Error): void {
      if (error) return;
      const distDir = path.resolve(rootDir, 'dist');
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const template = fs.readFileSync(indexPath, 'utf-8');
      const specs = buildAllRouteSpecs();

      for (const spec of specs) {
        const cleanSegs = spec.routePath.replace(/^\/+|\/+$/g, '');
        if (!cleanSegs) continue;
        const targetDir = path.join(distDir, cleanSegs);
        fs.mkdirSync(targetDir, { recursive: true });
        const html = renderRouteHtml(template, spec);
        fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
      }

      // Always keep dist/sitemap.xml 100% synced with every generated indexable route
      const sitemapXml = buildSitemapXml(specs);
      fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
    },
  };
}
