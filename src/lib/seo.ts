import { useEffect } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface SEOOptions {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  breadcrumbs?: BreadcrumbItem[];
  toolSchema?: {
    name: string;
    description: string;
    category: string;
    features?: string[];
  };
  articleSchema?: {
    headline: string;
    description: string;
    datePublished: string;
    dateModified: string;
    authorName: string;
    section: string;
  };
  faqs?: Array<{ question: string; answer: string }>;
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function useSEO(options: SEOOptions) {
  useEffect(() => {
    const origin = SITE_CONFIG.productionUrl;
    const cleanPath = options.path.startsWith('/') ? options.path : `/${options.path}`;
    const canonicalUrl = `${origin}${cleanPath}`;
    const ogImageUrl = `${origin}/pwa-512x512.png`;

    document.title = options.title;
    setMeta('name', 'description', options.description);
    setMeta(
      'name',
      'robots',
      options.noindex
        ? 'noindex, follow'
        : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
    );
    setCanonical(canonicalUrl);

    // OpenGraph metadata
    setMeta('property', 'og:type', options.articleSchema ? 'article' : 'website');
    setMeta('property', 'og:locale', 'en_US');
    setMeta('property', 'og:site_name', SITE_CONFIG.brandName);
    setMeta('property', 'og:title', options.title);
    setMeta('property', 'og:description', options.description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', ogImageUrl);
    setMeta('property', 'og:image:width', '512');
    setMeta('property', 'og:image:height', '512');
    setMeta('property', 'og:image:alt', options.title);

    // Twitter / X Card metadata
    setMeta('name', 'twitter:card', 'summary');
    setMeta('name', 'twitter:title', options.title);
    setMeta('name', 'twitter:description', options.description);
    setMeta('name', 'twitter:image', ogImageUrl);

    // Structured Data (JSON-LD) — strictly accurate, zero fake ratings or reviews
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: SITE_CONFIG.brandName,
        url: `${origin}/`,
        logo: {
          '@type': 'ImageObject',
          url: ogImageUrl,
          width: 512,
          height: 512,
        },
        description: SITE_CONFIG.description,
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: SITE_CONFIG.brandName,
        url: `${origin}/`,
        inLanguage: 'en-US',
        description: SITE_CONFIG.description,
        publisher: {
          '@id': `${origin}/#organization`,
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${origin}/all-tools/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ];

    if (options.breadcrumbs && options.breadcrumbs.length > 0) {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: options.breadcrumbs.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.name,
          item: `${origin}${crumb.path}`,
        })),
      });
    }

    if (options.toolSchema) {
      const appSchema: Record<string, unknown> = {
        '@type': 'SoftwareApplication',
        name: options.toolSchema.name,
        description: options.toolSchema.description,
        applicationCategory: 'UtilitiesApplication',
        applicationSubCategory: options.toolSchema.category,
        operatingSystem: 'All',
        browserRequirements: 'Requires JavaScript and a modern HTML5 browser',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        url: canonicalUrl,
        publisher: {
          '@id': `${origin}/#organization`,
        },
      };

      if (options.toolSchema.features && options.toolSchema.features.length > 0) {
        appSchema.featureList = options.toolSchema.features.join('; ');
      }

      graph.push(appSchema);
    }

    if (options.articleSchema) {
      graph.push({
        '@type': 'Article',
        headline: options.articleSchema.headline,
        description: options.articleSchema.description,
        datePublished: options.articleSchema.datePublished,
        dateModified: options.articleSchema.dateModified,
        articleSection: options.articleSchema.section,
        inLanguage: 'en-US',
        image: ogImageUrl,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
        author: {
          '@type': 'Organization',
          name: options.articleSchema.authorName,
          url: `${origin}/about/`,
        },
        publisher: {
          '@id': `${origin}/#organization`,
        },
      });
    }

    if (options.faqs && options.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: options.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      });
    }

    // Reuse the single static JSON-LD script block so the DOM never contains duplicate schema graphs
    const scriptId = 'toolixoo-jsonld-static';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const legacyDynamic = document.getElementById('toolixoo-jsonld-dynamic');
    if (legacyDynamic) {
      legacyDynamic.remove();
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    });
  }, [
    options.title,
    options.description,
    options.path,
    options.noindex,
    options.breadcrumbs,
    options.toolSchema,
    options.articleSchema,
    options.faqs,
  ]);
}
