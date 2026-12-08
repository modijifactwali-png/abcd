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
    const origin =
      window.location.origin && !window.location.origin.includes('localhost')
        ? window.location.origin
        : SITE_CONFIG.productionUrl;
    const cleanPath = options.path.startsWith('/') ? options.path : `/${options.path}`;
    const canonicalUrl = `${origin}${cleanPath}`;

    document.title = options.title;
    setMeta('name', 'description', options.description);
    setMeta('name', 'robots', options.noindex ? 'noindex, follow' : 'index, follow');
    setCanonical(canonicalUrl);

    // OpenGraph metadata
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:locale', 'en_US');
    setMeta('property', 'og:site_name', SITE_CONFIG.brandName);
    setMeta('property', 'og:title', options.title);
    setMeta('property', 'og:description', options.description);
    setMeta('property', 'og:url', canonicalUrl);

    // Twitter Card metadata
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', options.title);
    setMeta('name', 'twitter:description', options.description);

    // Structured Data (JSON-LD) — strictly accurate, zero fake ratings or reviews
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: SITE_CONFIG.brandName,
        url: `${origin}/`,
        description: SITE_CONFIG.description,
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: SITE_CONFIG.brandName,
        url: `${origin}/`,
        inLanguage: 'en',
        description: SITE_CONFIG.description,
        publisher: {
          '@id': `${origin}/#organization`,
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
        url: canonicalUrl,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: {
          '@id': `${origin}/#organization`,
        },
      };

      if (options.toolSchema.features && options.toolSchema.features.length > 0) {
        appSchema.featureList = options.toolSchema.features.join('; ');
      }

      graph.push(appSchema);
    }

    if (options.faqs && options.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: options.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    const scriptId = 'toolixoo-jsonld-dynamic';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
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
    options.faqs,
  ]);
}
