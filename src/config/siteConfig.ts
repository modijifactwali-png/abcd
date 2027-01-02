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
    publisherId: 'ca-pub-2408700629713528',
    slots: {
      homepageContent: '',
      categoryContent: '',
      toolAfterMain: '',
      longContent: '',
      responsiveBanner: '',
      desktopSidebar: '',
    },
  } as AdSenseConfig,

  analytics: {
    ga4MeasurementId: '',
    searchConsoleVerification: '',
    requireConsent: true,
  } as AnalyticsConfig,
} as const;
