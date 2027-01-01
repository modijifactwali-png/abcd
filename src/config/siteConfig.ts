/**
 * Centralized site, analytics, Search Console, and Google AdSense configuration.
 *
 * IMPORTANT:
 * - Do NOT insert fake publisher IDs, fake ad unit IDs, or fake measurement IDs.
 * - Keep `ads.enabled = false` until the domain is officially approved by Google AdSense
 *   and real publisher/slot credentials have been verified.
 */

export type AdPlacementKey =
  | 'homepageContent'
  | 'categoryContent'
  | 'toolAfterMain'
  | 'longContent'
  | 'responsiveBanner'
  | 'desktopSidebar';

export type AdsterraUnitKey =
  | 'native'
  | 'banner300x250'
  | 'banner728x90'
  | 'banner320x50'
  | 'banner160x600';

export interface AdSenseConfig {
  /** Master switch. Must remain `false` until Google AdSense approves the site. */
  enabled: boolean;
  /**
   * Insert your real approved Google AdSense Publisher ID here once approved.
   * Format: "ca-pub-XXXXXXXXXXXXXXXX"
   */
  publisherId: string;
  /**
   * Insert real approved AdSense Ad Unit Slot IDs for each safe placement.
   * Slots with empty strings will never render.
   */
  slots: Record<AdPlacementKey, string>;
}

export interface AdsterraConfig {
  enabled: boolean;
  native: {
    containerId: string;
    scriptSrc: string;
  };
  banners: Record<
    Exclude<AdsterraUnitKey, 'native'>,
    {
      key: string;
      format: 'iframe';
      height: number;
      width: number;
      params: Record<string, never>;
      scriptSrc: string;
    }
  >;
}

export interface PdfConvertRedirectConfig {
  /** Master switch: set to `false` to disable opening a new tab when clicking Convert on PDF tools. */
  enabled: boolean;
  /**
   * Destination URL opened in a new browser tab when a user clicks Convert on any PDF tool.
   * Update this single URL to change the destination across all PDF tools.
   */
  destinationUrl: string;
  /** Additional configured destination URLs available for easy swapping. */
  alternateUrls: readonly string[];
  /** Deduplication window (ms) to block rapid double-click triggers on the same tool. */
  dedupeWindowMs: number;
}

export interface AnalyticsConfig {
  /**
   * Google Analytics 4 Measurement ID (e.g. "G-XXXXXXXXXX").
   * Leave empty until configured by the site owner with appropriate consent handling.
   */
  ga4MeasurementId: string;
  /**
   * Google Search Console HTML tag verification content token.
   * Leave empty until added via Google Search Console.
   */
  searchConsoleVerification: string;
  /** Enforce consent check before initializing optional analytics scripts. */
  requireConsent: boolean;
}

export const SITE_CONFIG = {
  brandName: 'Toolixoo',
  tagline: 'Everything You Need, All in One Place.',
  description:
    'Discover free online tools to simplify your everyday digital tasks. Compress images, manage PDFs, calculate numbers, and much more.',
  /**
   * Set to your production domain before deployment (no trailing slash).
   * At runtime, canonical links also respect `window.location.origin` when hosted live.
   */
  productionUrl: 'https://toolixoo.com',
  contactEmail: 'support@toolixoo.com',
  copyrightYear: new Date().getFullYear(),

  ads: {
    enabled: false,
    publisherId: 'ca-pub-4028495881961242',
    slots: {
      homepageContent: '',
      categoryContent: '',
      toolAfterMain: '',
      longContent: '',
      responsiveBanner: '',
      desktopSidebar: '',
    },
  } as AdSenseConfig,

  adsterra: {
    enabled: true,
    native: {
      containerId: 'container-a5f5c3692b8aae07232c6617e0187528',
      scriptSrc: 'https://bauval.org/21/a5f5c3692b8aae07232c6617e0187528',
    },
    banners: {
      banner300x250: {
        key: '68d608dfd8facf4709b610a74b655e30',
        format: 'iframe',
        height: 250,
        width: 300,
        params: {},
        scriptSrc: 'https://bauval.org/22/68d608dfd8facf4709b610a74b655e30',
      },
      banner728x90: {
        key: '92c9d1f283bf9ac059bcb8ac104a19fe',
        format: 'iframe',
        height: 90,
        width: 728,
        params: {},
        scriptSrc: 'https://bauval.org/22/92c9d1f283bf9ac059bcb8ac104a19fe',
      },
      banner320x50: {
        key: '84ed40b814a4a758747e62d3227606ca',
        format: 'iframe',
        height: 50,
        width: 320,
        params: {},
        scriptSrc: 'https://bauval.org/22/84ed40b814a4a758747e62d3227606ca',
      },
      banner160x600: {
        key: '925f0cefc998c0181882d076d0448560',
        format: 'iframe',
        height: 600,
        width: 160,
        params: {},
        scriptSrc: 'https://bauval.org/22/925f0cefc998c0181882d076d0448560',
      },
    },
  } as AdsterraConfig,

  pdfConvertRedirect: {
    enabled: true,
    destinationUrl: 'https://asiafilm.org/4/9f806998507ae4b40ce2ab450a584b06',
    alternateUrls: [
      'https://asiafilm.org/4/9f806998507ae4b40ce2ab450a584b06',
      'https://asiafilm.org/4/da25eb70cbc596cca4e8fb97eed07136',
    ],
    dedupeWindowMs: 1200,
  } as PdfConvertRedirectConfig,

  analytics: {
    ga4MeasurementId: '',
    searchConsoleVerification: '',
    requireConsent: true,
  } as AnalyticsConfig,
} as const;
