import type { ToolSlug } from '../toolsCatalog';
import type { ToolSeoProfile } from './types';
import { IMAGE_SEO } from './imageSeo';
import { PDF_SEO } from './pdfSeo';
import { VIDEO_SEO } from './videoSeo';
import { CALCULATOR_SEO } from './calculatorSeo';
import { TEXT_SEO } from './textSeo';
import { DEVELOPER_SEO } from './developerSeo';
import { UTILITY_SEO } from './utilitySeo';
import { SOCIAL_SEO } from './socialSeo';
import { ADVANCED_SEO } from './advancedSeo';

export type { ToolSeoFaq, ToolSeoProfile } from './types';

export const TOOL_SEO_CONTENT: Record<ToolSlug, ToolSeoProfile> = {
  ...IMAGE_SEO,
  ...PDF_SEO,
  ...VIDEO_SEO,
  ...CALCULATOR_SEO,
  ...TEXT_SEO,
  ...DEVELOPER_SEO,
  ...UTILITY_SEO,
  ...SOCIAL_SEO,
  ...ADVANCED_SEO,
};
