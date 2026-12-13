import React from 'react';
import type { CategoryId } from '../data/toolsCatalog';

export interface EmblemTheme {
  bg: string;
  glow: string;
}

/**
 * Curated high-contrast visual palettes per tool so adjacent cards
 * in every category grid look distinct, purposeful, and instantly scannable
 * on both Crisp Light Mode and True Black Dark Mode.
 */
const SLUG_THEMES: Record<string, EmblemTheme> = {
  // ---- PDF TOOLS (15) ----
  'image-to-pdf': { bg: 'linear-gradient(135deg, #F97316 0%, #DC2626 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'pdf-merger': { bg: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'pdf-splitter': { bg: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'pdf-to-jpg': { bg: 'linear-gradient(135deg, #EC4899 0%, #E11D48 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'pdf-compressor': { bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'pdf-page-extractor': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'pdf-page-rotator': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'pdf-page-reorder': { bg: 'linear-gradient(135deg, #06B6D4 0%, #0284C7 100%)', glow: 'rgba(6, 182, 212, 0.35)' },
  'pdf-metadata-viewer': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'pdf-password-protection': { bg: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)', glow: 'rgba(217, 119, 6, 0.35)' },
  'pdf-unlocker': { bg: 'linear-gradient(135deg, #22C55E 0%, #15803D 100%)', glow: 'rgba(34, 197, 94, 0.35)' },
  'pdf-watermark-tool': { bg: 'linear-gradient(135deg, #E11D48 0%, #9F1239 100%)', glow: 'rgba(225, 29, 72, 0.35)' },
  'pdf-page-numbering': { bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', glow: 'rgba(59, 130, 246, 0.35)' },
  'pdf-viewer': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 100%)', glow: 'rgba(20, 184, 166, 0.35)' },
  'pdf-text-extractor': { bg: 'linear-gradient(135deg, #A855F7 0%, #7E22CE 100%)', glow: 'rgba(168, 85, 247, 0.35)' },
  'pdf-converter': { bg: 'linear-gradient(135deg, #2563EB 0%, #DC2626 100%)', glow: 'rgba(37, 99, 235, 0.38)' },

  // ---- IMAGE TOOLS (8) ----
  'image-compressor': { bg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'image-editor': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #4F46E5 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'image-background-remover': { bg: 'linear-gradient(135deg, #06B6D4 0%, #2563EB 100%)', glow: 'rgba(6, 182, 212, 0.35)' },
  'image-resizer': { bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', glow: 'rgba(59, 130, 246, 0.35)' },
  'image-converter': { bg: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'image-cropper': { bg: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'image-metadata-viewer': { bg: 'linear-gradient(135deg, #6366F1 0%, #3730A3 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'image-watermark-tool': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)', glow: 'rgba(20, 184, 166, 0.35)' },

  // ---- VIDEO TOOLS (9) ----
  'video-upscaler': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #2563EB 100%)', glow: 'rgba(139, 92, 246, 0.38)' },
  'video-subtitle-remover': { bg: 'linear-gradient(135deg, #EC4899 0%, #9333EA 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'video-converter': { bg: 'linear-gradient(135deg, #F97316 0%, #DC2626 100%)', glow: 'rgba(249, 115, 22, 0.35)' },
  'video-to-gif': { bg: 'linear-gradient(135deg, #10B981 0%, #0D9488 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'extract-audio-from-video': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #4F46E5 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'video-compressor': { bg: 'linear-gradient(135deg, #22C55E 0%, #15803D 100%)', glow: 'rgba(34, 197, 94, 0.35)' },
  'mute-video': { bg: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'video-watermark': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'change-video-speed': { bg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', glow: 'rgba(245, 158, 11, 0.35)' },

  // ---- CALCULATORS (16) ----
  'negative-marking-calculator': { bg: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)', glow: 'rgba(79, 70, 229, 0.38)' },
  'percentage-calculator': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'age-calculator': { bg: 'linear-gradient(135deg, #EC4899 0%, #E11D48 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'discount-calculator': { bg: 'linear-gradient(135deg, #F97316 0%, #DC2626 100%)', glow: 'rgba(249, 115, 22, 0.35)' },
  'bmi-calculator': { bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'loan-emi-calculator': { bg: 'linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%)', glow: 'rgba(59, 130, 246, 0.35)' },
  'sip-calculator': { bg: 'linear-gradient(135deg, #22C55E 0%, #047857 100%)', glow: 'rgba(34, 197, 94, 0.35)' },
  'compound-interest-calculator': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 100%)', glow: 'rgba(20, 184, 166, 0.35)' },
  'gst-calculator': { bg: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'salary-calculator': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'tax-calculator': { bg: 'linear-gradient(135deg, #EF4444 0%, #991B1B 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'profit-margin-calculator': { bg: 'linear-gradient(135deg, #059669 0%, #065F46 100%)', glow: 'rgba(5, 150, 105, 0.35)' },
  'sales-tax-calculator': { bg: 'linear-gradient(135deg, #EA580C 0%, #9A3412 100%)', glow: 'rgba(234, 88, 12, 0.35)' },
  'date-difference-calculator': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'time-calculator': { bg: 'linear-gradient(135deg, #06B6D4 0%, #0369A1 100%)', glow: 'rgba(6, 182, 212, 0.35)' },
  'average-calculator': { bg: 'linear-gradient(135deg, #A855F7 0%, #7E22CE 100%)', glow: 'rgba(168, 85, 247, 0.35)' },

  // ---- SOCIAL MEDIA TOOLS (8) ----
  'youtube-description-generator': { bg: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', glow: 'rgba(239, 68, 68, 0.38)' },
  'youtube-hashtag-generator': { bg: 'linear-gradient(135deg, #F43F5E 0%, #BE123C 100%)', glow: 'rgba(244, 63, 94, 0.38)' },
  'youtube-rpm-calculator': { bg: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)', glow: 'rgba(220, 38, 38, 0.38)' },
  'instagram-bio-generator': { bg: 'linear-gradient(135deg, #F59E0B 0%, #EC4899 55%, #8B5CF6 100%)', glow: 'rgba(236, 72, 153, 0.38)' },
  'instagram-caption-generator': { bg: 'linear-gradient(135deg, #EC4899 0%, #9333EA 100%)', glow: 'rgba(236, 72, 153, 0.38)' },
  'instagram-engagement-rate-calculator': { bg: 'linear-gradient(135deg, #F97316 0%, #DB2777 100%)', glow: 'rgba(219, 39, 119, 0.38)' },
  'hashtag-generator': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'social-media-character-counter': { bg: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)', glow: 'rgba(99, 102, 241, 0.35)' },

  // ---- UTILITY TOOLS (15) ----
  'qr-code-generator': { bg: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)', glow: 'rgba(37, 99, 235, 0.35)' },
  'password-generator': { bg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'unit-converter': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #0369A1 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'color-picker': { bg: 'linear-gradient(135deg, #EC4899 0%, #F59E0B 50%, #3B82F6 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'url-encoder-decoder': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'color-palette-generator': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'favicon-generator': { bg: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'random-number-generator': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 100%)', glow: 'rgba(20, 184, 166, 0.35)' },
  'random-name-generator': { bg: 'linear-gradient(135deg, #A855F7 0%, #7E22CE 100%)', glow: 'rgba(168, 85, 247, 0.35)' },
  'typing-speed-test': { bg: 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)', glow: 'rgba(6, 182, 212, 0.38)' },
  'stopwatch': { bg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'countdown-timer': { bg: 'linear-gradient(135deg, #F97316 0%, #C2410C 100%)', glow: 'rgba(249, 115, 22, 0.35)' },
  'world-clock': { bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', glow: 'rgba(59, 130, 246, 0.35)' },
  'binary-converter': { bg: 'linear-gradient(135deg, #22C55E 0%, #15803D 100%)', glow: 'rgba(34, 197, 94, 0.35)' },
  'roman-numeral-converter': { bg: 'linear-gradient(135deg, #D97706 0%, #92400E 100%)', glow: 'rgba(217, 119, 6, 0.35)' },

  // ---- TEXT TOOLS (15) ----
  'word-counter': { bg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)', glow: 'rgba(37, 99, 235, 0.35)' },
  'case-converter': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'text-repeater': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'character-counter': { bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'remove-duplicate-lines': { bg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'remove-extra-spaces': { bg: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'text-sorter': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 100%)', glow: 'rgba(20, 184, 166, 0.35)' },
  'reverse-text-generator': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'find-and-replace': { bg: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)', glow: 'rgba(249, 115, 22, 0.35)' },
  'text-to-slug-converter': { bg: 'linear-gradient(135deg, #06B6D4 0%, #0284C7 100%)', glow: 'rgba(6, 182, 212, 0.35)' },
  'lorem-ipsum-generator': { bg: 'linear-gradient(135deg, #A855F7 0%, #7E22CE 100%)', glow: 'rgba(168, 85, 247, 0.35)' },
  'random-text-generator': { bg: 'linear-gradient(135deg, #22C55E 0%, #15803D 100%)', glow: 'rgba(34, 197, 94, 0.35)' },
  'text-comparison-tool': { bg: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'line-counter': { bg: 'linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%)', glow: 'rgba(59, 130, 246, 0.35)' },
  'reading-time-calculator': { bg: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)', glow: 'rgba(217, 119, 6, 0.35)' },

  // ---- DEVELOPER TOOLS (14) ----
  'json-formatter': { bg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'base64-encoder-decoder': { bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', glow: 'rgba(59, 130, 246, 0.35)' },
  'json-validator': { bg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'json-minifier': { bg: 'linear-gradient(135deg, #F97316 0%, #C2410C 100%)', glow: 'rgba(249, 115, 22, 0.35)' },
  'html-formatter': { bg: 'linear-gradient(135deg, #EA580C 0%, #B91C1C 100%)', glow: 'rgba(234, 88, 12, 0.35)' },
  'css-formatter': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'javascript-minifier': { bg: 'linear-gradient(135deg, #EAB308 0%, #CA8A04 100%)', glow: 'rgba(234, 179, 8, 0.35)' },
  'html-entity-encoder': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'uuid-generator': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 100%)', glow: 'rgba(20, 184, 166, 0.35)' },
  'hash-generator': { bg: 'linear-gradient(135deg, #22C55E 0%, #15803D 100%)', glow: 'rgba(34, 197, 94, 0.35)' },
  'unix-timestamp-converter': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'regex-tester': { bg: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'jwt-decoder': { bg: 'linear-gradient(135deg, #E11D48 0%, #9F1239 100%)', glow: 'rgba(225, 29, 72, 0.35)' },
  'html-preview-editor': { bg: 'linear-gradient(135deg, #06B6D4 0%, #2563EB 100%)', glow: 'rgba(6, 182, 212, 0.35)' },

  // ---- AI PRODUCTIVITY TOOLS (6) ----
  'chat-with-pdf': { bg: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)', glow: 'rgba(99, 102, 241, 0.42)' },
  'ai-resume-builder': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)', glow: 'rgba(14, 165, 233, 0.38)' },
  'ai-email-writer': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)', glow: 'rgba(139, 92, 246, 0.38)' },
  'ai-meeting-notes': { bg: 'linear-gradient(135deg, #10B981 0%, #0284C7 100%)', glow: 'rgba(16, 185, 129, 0.38)' },
  'ai-text-summarizer': { bg: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)', glow: 'rgba(99, 102, 241, 0.38)' },
  'ai-grammar-checker': { bg: 'linear-gradient(135deg, #14B8A6 0%, #059669 100%)', glow: 'rgba(20, 184, 166, 0.38)' },

  // ---- ADVANCED PDF & DOC TOOLS (6) ----
  'pdf-ocr': { bg: 'linear-gradient(135deg, #F97316 0%, #B91C1C 100%)', glow: 'rgba(249, 115, 22, 0.35)' },
  'epub-converter': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #4338CA 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'pdf-form-filler': { bg: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)', glow: 'rgba(37, 99, 235, 0.35)' },
  'markdown-to-docx': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #0369A1 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'excel-to-csv-json': { bg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'pdf-compare': { bg: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)', glow: 'rgba(236, 72, 153, 0.35)' },

  // ---- ADVANCED IMAGE TOOLS (6) ----
  'heic-to-jpg': { bg: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'svg-to-png': { bg: 'linear-gradient(135deg, #06B6D4 0%, #0284C7 100%)', glow: 'rgba(6, 182, 212, 0.35)' },
  'image-to-text-ocr': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'photo-collage-maker': { bg: 'linear-gradient(135deg, #EC4899 0%, #9333EA 100%)', glow: 'rgba(236, 72, 153, 0.35)' },
  'bulk-image-resizer': { bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', glow: 'rgba(59, 130, 246, 0.35)' },
  'image-to-svg-converter': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 100%)', glow: 'rgba(20, 184, 166, 0.35)' },

  // ---- ADVANCED VIDEO & AUDIO TOOLS (5) ----
  'video-trimmer': { bg: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'audio-converter': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)', glow: 'rgba(139, 92, 246, 0.35)' },
  'audio-trimmer': { bg: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)', glow: 'rgba(14, 165, 233, 0.35)' },
  'video-frame-extractor': { bg: 'linear-gradient(135deg, #F97316 0%, #DC2626 100%)', glow: 'rgba(249, 115, 22, 0.35)' },
  'audio-merger': { bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.35)' },

  // ---- ADVANCED DEVELOPER & DATA TOOLS (5) ----
  'csv-to-json': { bg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'xml-formatter': { bg: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
  'sql-formatter': { bg: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)', glow: 'rgba(37, 99, 235, 0.35)' },
  'cron-expression-generator': { bg: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)', glow: 'rgba(99, 102, 241, 0.35)' },
  'color-contrast-checker': { bg: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)', glow: 'rgba(236, 72, 153, 0.35)' },

  // ---- BUSINESS & PRODUCTIVITY TOOLS (2) ----
  'invoice-generator': { bg: 'linear-gradient(135deg, #2563EB 0%, #0284C7 100%)', glow: 'rgba(37, 99, 235, 0.38)' },
  'time-zone-meeting-planner': { bg: 'linear-gradient(135deg, #06B6D4 0%, #0F766E 100%)', glow: 'rgba(6, 182, 212, 0.38)' },
};

export const CATEGORY_THEMES: Record<CategoryId, EmblemTheme> = {
  'ai-tools': { bg: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)', glow: 'rgba(99, 102, 241, 0.42)' },
  'image-tools': { bg: 'linear-gradient(135deg, #10B981 0%, #0284C7 100%)', glow: 'rgba(16, 185, 129, 0.35)' },
  'pdf-tools': { bg: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', glow: 'rgba(239, 68, 68, 0.35)' },
  'video-tools': { bg: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)', glow: 'rgba(168, 85, 247, 0.35)' },
  calculators: { bg: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)', glow: 'rgba(37, 99, 235, 0.35)' },
  'social-media-tools': { bg: 'linear-gradient(135deg, #F43F5E 0%, #EA580C 100%)', glow: 'rgba(244, 63, 94, 0.35)' },
  'other-tools': { bg: 'linear-gradient(135deg, #06B6D4 0%, #2563EB 100%)', glow: 'rgba(6, 182, 212, 0.35)' },
  'text-tools': { bg: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)', glow: 'rgba(20, 184, 166, 0.35)' },
  'developer-tools': { bg: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)', glow: 'rgba(245, 158, 11, 0.35)' },
};

export function getToolEmblemTheme(slug?: string, category?: CategoryId): EmblemTheme {
  if (slug && SLUG_THEMES[slug]) return SLUG_THEMES[slug];
  if (category && CATEGORY_THEMES[category]) return CATEGORY_THEMES[category];
  return { bg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)', glow: 'rgba(37, 99, 235, 0.35)' };
}

/**
 * Hand-crafted, multi-layered 32x32 bespoke SVG emblems that make every flagship tool
 * immediately recognizable at a glance (no generic single-stroke wireframes).
 */
export function renderCustomEmblemSvg(slug: string, className: string): React.ReactNode | null {
  switch (slug) {
    // ==================== PDF TOOLS (ALL 15) ====================
    case 'image-to-pdf':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Left photo frame */}
          <rect x="2.5" y="6.5" width="13" height="12" rx="2.5" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="6.5" cy="10.3" r="1.4" fill="#FDE047" />
          <path d="M4.2 16.8L7.7 13.2L10.2 15.6L12 13.8L14 16.8H4.2Z" fill="#FFFFFF" />
          {/* Arrow */}
          <path d="M16.5 11.5H20.5M18.7 9.5L20.8 11.5L18.7 13.5" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Right PDF card */}
          <rect x="16.5" y="15.5" width="13" height="11" rx="2.5" fill="#FFFFFF" />
          <text x="23" y="23.2" textAnchor="middle" fill="#DC2626" fontSize="6.8" fontWeight="900" fontFamily="system-ui,sans-serif">PDF</text>
        </svg>
      );

    case 'pdf-merger':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Left sheet */}
          <rect x="4" y="5" width="11.5" height="15" rx="2.2" fill="rgba(255,255,255,0.28)" stroke="#FFFFFF" strokeWidth="1.7" />
          <path d="M7 9.5H12.5M7 13H11" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          {/* Right sheet merging */}
          <rect x="16.5" y="5" width="11.5" height="15" rx="2.2" fill="rgba(255,255,255,0.28)" stroke="#FFFFFF" strokeWidth="1.7" />
          <path d="M19.5 9.5H25M19.5 13H23.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          {/* Merge arrows down into unified badge */}
          <path d="M11 20.5L16 25.5L21 20.5" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="25.5" r="3.4" fill="#FFFFFF" />
          <path d="M16 23.8V27.2M14.3 25.5H17.7" stroke="#DC2626" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'pdf-splitter':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Left split page */}
          <rect x="3.5" y="6" width="10" height="20" rx="2" fill="rgba(255,255,255,0.25)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M6.5 11H10.5M6.5 15H10.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          {/* Right split page */}
          <rect x="18.5" y="6" width="10" height="20" rx="2" fill="rgba(255,255,255,0.25)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M21.5 11H25.5M21.5 15H25.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          {/* Bold cut line */}
          <path d="M16 3.5V28.5" stroke="#FEF08A" strokeWidth="2" strokeDasharray="2.5 2.5" strokeLinecap="round" />
          {/* Split outward arrows */}
          <path d="M11 21H7M8.5 19.3L6.8 21L8.5 22.7" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 21H25M23.5 19.3L25.2 21L23.5 22.7" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'pdf-to-jpg':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Top-left PDF badge */}
          <rect x="2.5" y="5" width="13" height="10.5" rx="2.4" fill="#FFFFFF" />
          <text x="9" y="12.5" textAnchor="middle" fill="#E11D48" fontSize="6.6" fontWeight="900" fontFamily="system-ui,sans-serif">PDF</text>
          {/* Curved arrow */}
          <path d="M17.5 10.5H22.5M20.5 8.5L22.7 10.5L20.5 12.5" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Bottom-right JPG photo */}
          <rect x="14.5" y="14.5" width="15" height="12.5" rx="2.6" fill="rgba(255,255,255,0.24)" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="19" cy="18.6" r="1.5" fill="#FDE047" />
          <path d="M16.5 25L20.5 21L23 23.4L25.2 21.4L27.5 25H16.5Z" fill="#FFFFFF" />
        </svg>
      );

    case 'pdf-compressor':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Top downward squeeze arrow */}
          <path d="M16 3V10.5M12.5 7.5L16 11L19.5 7.5" stroke="#FEF08A" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Compressed PDF bar in middle */}
          <rect x="5" y="12.5" width="22" height="7.5" rx="2.2" fill="#FFFFFF" />
          <text x="16" y="18.4" textAnchor="middle" fill="#059669" fontSize="6.6" fontWeight="900" fontFamily="system-ui,sans-serif">PDF</text>
          {/* Bottom upward squeeze arrow */}
          <path d="M16 29V21.5M12.5 24.5L16 21L19.5 24.5" stroke="#FEF08A" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'pdf-page-extractor':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Back stack */}
          <rect x="4" y="6" width="13" height="18" rx="2.2" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.7" />
          {/* Extracted front page sliding out */}
          <rect x="13" y="9" width="12.5" height="17" rx="2.2" fill="#FFFFFF" />
          <path d="M16 14H22.5M16 17.5H21" stroke="#0284C7" strokeWidth="1.7" strokeLinecap="round" />
          {/* Pull-out arrow */}
          <path d="M21 10.5H28.5M26 8L28.5 10.5L26 13" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'pdf-page-rotator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="8.5" y="9" width="13.5" height="16.5" rx="2.2" fill="rgba(255,255,255,0.24)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M12 14.5H18.5M12 18.5H16.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          {/* Bold 90° rotate arrow */}
          <path d="M24.5 14A9.5 9.5 0 0 0 11 5.5" stroke="#FEF08A" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M21.5 12.2L24.8 14.8L26.8 11" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'pdf-page-reorder':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Page 1 */}
          <rect x="4" y="5.5" width="14" height="9" rx="2" fill="#FFFFFF" />
          <text x="11" y="12.3" textAnchor="middle" fill="#0284C7" fontSize="7" fontWeight="900" fontFamily="system-ui,sans-serif">1</text>
          {/* Page 2 */}
          <rect x="4" y="17.5" width="14" height="9" rx="2" fill="rgba(255,255,255,0.28)" stroke="#FFFFFF" strokeWidth="1.7" />
          <text x="11" y="24.3" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="800" fontFamily="system-ui,sans-serif">2</text>
          {/* Swap arrows */}
          <path d="M24 7.5V24.5M21 10.5L24 7.2L27 10.5M21 21.5L24 24.8L27 21.5" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'pdf-metadata-viewer':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="4.5" width="15" height="21" rx="2.4" fill="rgba(255,255,255,0.24)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M8.5 10H16M8.5 14H14" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          {/* Info badge lens */}
          <circle cx="21.5" cy="21" r="6.2" fill="#FFFFFF" />
          <circle cx="21.5" cy="18.2" r="1.1" fill="#4338CA" />
          <path d="M21.5 20.6V24.2" stroke="#4338CA" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'pdf-password-protection':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="4.5" width="15" height="20" rx="2.4" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.7" />
          <path d="M8.5 10H15.5M8.5 14H13" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          {/* Bold padlock */}
          <path d="M18.5 17.5V15.2A3 3 0 0 1 24.5 15.2V17.5" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
          <rect x="15.5" y="17.2" width="12" height="10" rx="2.4" fill="#FFFFFF" />
          <circle cx="21.5" cy="21.7" r="1.5" fill="#B45309" />
          <path d="M21.5 23V24.8" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'pdf-unlocker':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="4.5" width="15" height="20" rx="2.4" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.7" />
          <path d="M8.5 10H15.5M8.5 14H13" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          {/* Open padlock */}
          <path d="M18.5 17.5V14.5A3.2 3.2 0 0 1 24.8 13.8" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
          <rect x="15.5" y="17.2" width="12" height="10" rx="2.4" fill="#FFFFFF" />
          <path d="M19 22.3L20.8 24L24.2 20.5" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'pdf-watermark-tool':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="4.5" width="20" height="23" rx="2.6" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          {/* Diagonal stamp ribbon */}
          <g transform="rotate(-24 16 16)">
            <rect x="5.5" y="12.5" width="21" height="7" rx="1.8" fill="#FFFFFF" />
            <path d="M9.5 16H22.5" stroke="#BE123C" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'pdf-page-numbering':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="4.5" width="20" height="23" rx="2.6" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M10 10.5H22M10 14.5H19" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="13" y="18.5" width="11" height="7" rx="1.8" fill="#FFFFFF" />
          <text x="18.5" y="24.2" textAnchor="middle" fill="#1D4ED8" fontSize="6.6" fontWeight="900" fontFamily="system-ui,sans-serif">#1</text>
        </svg>
      );

    case 'pdf-viewer':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="4.5" width="16" height="21" rx="2.4" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.7" />
          <path d="M9.5 10H18.5M9.5 14H15" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          {/* Eye viewer */}
          <path d="M11 22.2C13 18.8 16.5 17.5 19.5 17.5C22.5 17.5 26 18.8 28 22.2C26 25.6 22.5 26.9 19.5 26.9C16.5 26.9 13 25.6 11 22.2Z" fill="#FFFFFF" />
          <circle cx="19.5" cy="22.2" r="2.7" fill="#0F766E" />
          <circle cx="20.4" cy="21.3" r="0.9" fill="#FFFFFF" />
        </svg>
      );

    case 'pdf-text-extractor':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="5" width="13.5" height="19" rx="2.2" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.7" />
          <path d="M7.5 10.5H14M7.5 14.5H14M7.5 18.5H11.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="14.5" y="15" width="14" height="11.5" rx="2.4" fill="#FFFFFF" />
          <text x="21.5" y="23" textAnchor="middle" fill="#7E22CE" fontSize="6.6" fontWeight="900" fontFamily="system-ui,sans-serif">TXT</text>
        </svg>
      );

    case 'pdf-converter':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Top-left DOC pill */}
          <rect x="2.5" y="4.5" width="13.5" height="10.5" rx="2.3" fill="#FFFFFF" />
          <text x="9.25" y="11.9" textAnchor="middle" fill="#1D4ED8" fontSize="6.1" fontWeight="900" fontFamily="system-ui,sans-serif">DOC</text>
          {/* Bidirectional swap arrows */}
          <path d="M18 9.2H24V13.2M22 11.4L24 13.5L26 11.4" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 22.8H8V18.8M6 20.6L8 18.5L10 20.6" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          {/* Bottom-right PDF pill */}
          <rect x="16" y="17" width="13.5" height="10.5" rx="2.3" fill="#FFFFFF" />
          <text x="22.75" y="24.4" textAnchor="middle" fill="#DC2626" fontSize="6.4" fontWeight="900" fontFamily="system-ui,sans-serif">PDF</text>
        </svg>
      );

    // ==================== IMAGE TOOLS (ALL 8) ====================
    case 'image-compressor':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4.5" y="9" width="23" height="14" rx="2.8" fill="rgba(255,255,255,0.24)" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="10" cy="13.8" r="1.7" fill="#FDE047" />
          <path d="M7 20.5L12 15.5L15.5 18.5L18.5 15.8L23 20.5H7Z" fill="#FFFFFF" />
          {/* Top & bottom inward squeeze arrows */}
          <path d="M16 2.5V8M13.2 5.4L16 8.2L18.8 5.4" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 29.5V24M13.2 26.6L16 23.8L18.8 26.6" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'image-editor':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4.5" y="6.5" width="19" height="19" rx="3" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="10.2" cy="12" r="1.8" fill="#FDE047" />
          <path d="M7 22.5L12 17L15.5 20.2L18.5 17.4L21 22.5H7Z" fill="#FFFFFF" />
          {/* Magic studio pencil/wand */}
          <path d="M19.5 17.5L26.5 10.5L28.8 12.8L21.8 19.8L18.5 20.8L19.5 17.5Z" fill="#FEF08A" stroke="#4F46E5" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );

    case 'image-background-remover':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Transparent checkerboard right half */}
          <rect x="4.5" y="5.5" width="23" height="21" rx="3" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="16" y="7" width="4.5" height="4.5" fill="rgba(255,255,255,0.45)" />
          <rect x="20.5" y="11.5" width="4.5" height="4.5" fill="rgba(255,255,255,0.45)" />
          <rect x="16" y="16" width="4.5" height="4.5" fill="rgba(255,255,255,0.45)" />
          <rect x="20.5" y="20.5" width="4.5" height="4.5" fill="rgba(255,255,255,0.45)" />
          {/* Crisp cutout subject silhouette */}
          <circle cx="13" cy="13" r="3.4" fill="#FFFFFF" />
          <path d="M7.5 24.5C7.8 20.4 10.1 18.2 13 18.2C15.9 18.2 18.2 20.4 18.5 24.5H7.5Z" fill="#FFFFFF" />
          <path d="M23.5 6.5L24.3 8.3L26.1 9.1L24.3 9.9L23.5 11.7L22.7 9.9L20.9 9.1L22.7 8.3L23.5 6.5Z" fill="#FEF08A" />
        </svg>
      );

    case 'image-resizer':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="6" width="22" height="20" rx="2.8" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M10.5 21.5L21.5 10.5" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16.5 10.5H21.5V15.5" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.5 21.5H10.5V16.5" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'image-converter':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="5.5" width="13.5" height="10" rx="2.2" fill="#FFFFFF" />
          <text x="10.2" y="12.6" textAnchor="middle" fill="#EA580C" fontSize="6.1" fontWeight="900" fontFamily="system-ui,sans-serif">PNG</text>
          <rect x="15" y="16.5" width="13.5" height="10" rx="2.2" fill="rgba(255,255,255,0.26)" stroke="#FFFFFF" strokeWidth="1.7" />
          <text x="21.8" y="23.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.1" fontWeight="900" fontFamily="system-ui,sans-serif">JPG</text>
          <path d="M20 8.5H25V13.5M23 11.5L25 13.7L27 11.5" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 23.5H7V18.5M5 20.5L7 18.3L9 20.5" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'image-cropper':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="9.5" y="9.5" width="13" height="13" rx="1.2" fill="rgba(255,255,255,0.28)" />
          <path d="M9.5 4.5V22.5H27.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4.5 9.5H22.5V27.5" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'image-metadata-viewer':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="8" width="19" height="15" rx="2.6" fill="rgba(255,255,255,0.24)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M9 8L10.8 5.5H16.2L18 8" stroke="#FFFFFF" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="13.5" cy="15.5" r="3.4" stroke="#FFFFFF" strokeWidth="1.7" />
          <circle cx="23" cy="22" r="5.5" fill="#FFFFFF" />
          <text x="23" y="24.5" textAnchor="middle" fill="#3730A3" fontSize="8" fontWeight="900" fontFamily="system-ui,sans-serif">i</text>
        </svg>
      );

    case 'image-watermark-tool':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4.5" y="6" width="23" height="20" rx="2.8" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="10.2" cy="11.2" r="1.6" fill="#FDE047" />
          <path d="M7 23L12.5 17.5L16.2 20.5L19.5 17.5L24.5 23H7Z" fill="rgba(255,255,255,0.55)" />
          <g transform="rotate(-20 16 16)">
            <rect x="7" y="13" width="18" height="6" rx="1.6" fill="#FFFFFF" />
            <text x="16" y="17.6" textAnchor="middle" fill="#0F766E" fontSize="4.9" fontWeight="900" fontFamily="system-ui,sans-serif">MARK</text>
          </g>
        </svg>
      );

    // ==================== VIDEO TOOLS (ALL 9) ====================
    case 'video-upscaler':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="6.5" width="24" height="19" rx="3" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="7.5" y="10.5" width="13" height="11" rx="2" fill="#FFFFFF" />
          <text x="14" y="18.6" textAnchor="middle" fill="#4F46E5" fontSize="8" fontWeight="900" fontFamily="system-ui,sans-serif">4K</text>
          <path d="M23.5 10L24.5 12.2L26.7 13.2L24.5 14.2L23.5 16.4L22.5 14.2L20.3 13.2L22.5 12.2L23.5 10Z" fill="#FEF08A" />
        </svg>
      );

    case 'video-subtitle-remover':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="6" width="24" height="20" rx="3" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          {/* Play triangle */}
          <path d="M14 10.5L19.5 13.8L14 17V10.5Z" fill="#FFFFFF" />
          {/* Subtitle bar being erased/crossed */}
          <rect x="8" y="19.5" width="16" height="4" rx="1.2" fill="rgba(255,255,255,0.85)" />
          <path d="M7 24.5L25 18.2" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'video-converter':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="5.5" width="14" height="10" rx="2.2" fill="#FFFFFF" />
          <text x="10.5" y="12.6" textAnchor="middle" fill="#DC2626" fontSize="6" fontWeight="900" fontFamily="system-ui,sans-serif">MP4</text>
          <rect x="14.5" y="16.5" width="14" height="10" rx="2.2" fill="rgba(255,255,255,0.25)" stroke="#FFFFFF" strokeWidth="1.7" />
          <text x="21.5" y="23.5" textAnchor="middle" fill="#FFFFFF" fontSize="5.8" fontWeight="900" fontFamily="system-ui,sans-serif">MOV</text>
          <path d="M20.5 8.5H25.5V13.2M23.5 11.4L25.5 13.5L27.5 11.4" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'video-to-gif':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="6.5" width="24" height="19" rx="3" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="7.5" y="10.5" width="17" height="11" rx="2.2" fill="#FFFFFF" />
          <text x="16" y="18.6" textAnchor="middle" fill="#0F766E" fontSize="8" fontWeight="900" fontFamily="system-ui,sans-serif">GIF</text>
        </svg>
      );

    case 'extract-audio-from-video':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Audio equalizer bars */}
          <rect x="5.5" y="13" width="3" height="6" rx="1.5" fill="rgba(255,255,255,0.75)" />
          <rect x="10.5" y="8" width="3" height="16" rx="1.5" fill="#FFFFFF" />
          <rect x="15.5" y="5.5" width="3" height="21" rx="1.5" fill="#FEF08A" />
          <rect x="20.5" y="9.5" width="3" height="13" rx="1.5" fill="#FFFFFF" />
          <rect x="25.5" y="13" width="3" height="6" rx="1.5" fill="rgba(255,255,255,0.75)" />
        </svg>
      );

    case 'video-compressor':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 2.5V8.5M13 5.8L16 8.8L19 5.8" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="5" y="10" width="22" height="12" rx="2.6" fill="#FFFFFF" />
          <path d="M14 13L19.5 16L14 19V13Z" fill="#15803D" />
          <path d="M16 29.5V23.5M13 26.2L16 23.2L19 26.2" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'mute-video':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M6 12.5H11L17.5 7.5V24.5L11 19.5H6V12.5Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M21 12.5L27 19.5M27 12.5L21 19.5" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'video-watermark':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="6.5" width="24" height="19" rx="3" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M12.5 12.2L18 15.5L12.5 18.8V12.2Z" fill="#FFFFFF" />
          <rect x="17" y="18.5" width="9" height="4.8" rx="1.2" fill="#FEF08A" />
        </svg>
      );

    case 'change-video-speed':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M6 21A10 10 0 1 1 26 21" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M16 19L22.5 12.5" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16" cy="19.5" r="2.2" fill="#FFFFFF" />
          <text x="16" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="900" fontFamily="system-ui,sans-serif">2x</text>
        </svg>
      );

    // ==================== FLAGSHIP CALCULATORS ====================
    case 'negative-marking-calculator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Exam sheet */}
          <rect x="4.5" y="4.5" width="23" height="23" rx="3.2" fill="rgba(255,255,255,0.2)" stroke="#FFFFFF" strokeWidth="1.8" />
          {/* Green checkmark row */}
          <circle cx="11" cy="11.5" r="3.4" fill="#4ADE80" />
          <path d="M9.4 11.5L10.6 12.7L12.8 10.3" stroke="#052E16" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17 11.5H23.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          {/* Red negative marking row */}
          <circle cx="11" cy="20.5" r="3.4" fill="#FB7185" />
          <path d="M9.3 20.5H12.7" stroke="#4C0519" strokeWidth="2" strokeLinecap="round" />
          <text x="20.5" y="22.8" textAnchor="middle" fill="#FEF08A" fontSize="6.6" fontWeight="900" fontFamily="system-ui,sans-serif">-1/4</text>
        </svg>
      );

    case 'percentage-calculator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="3.3" fill="#FFFFFF" />
          <circle cx="21.5" cy="21.5" r="3.3" fill="#FFFFFF" />
          <path d="M22.5 8.5L9.5 23.5" stroke="#FEF08A" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'loan-emi-calculator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M5 13L16 5.5L27 13H5Z" fill="#FFFFFF" />
          <path d="M8.5 15.5V23M13.5 15.5V23M18.5 15.5V23M23.5 15.5V23" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M5.5 25.5H26.5" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'sip-calculator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5.5" y="19" width="4.5" height="7.5" rx="1.2" fill="rgba(255,255,255,0.55)" />
          <rect x="13.5" y="14.5" width="4.5" height="12" rx="1.2" fill="rgba(255,255,255,0.8)" />
          <rect x="21.5" y="9" width="4.5" height="17.5" rx="1.2" fill="#FFFFFF" />
          <path d="M6.5 15L14 10L24 5.5M19.5 5.2L24.5 5.4L23 10" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'gst-calculator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="5" width="22" height="22" rx="3" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="7.5" y="10.5" width="17" height="11" rx="2" fill="#FFFFFF" />
          <text x="16" y="18.5" textAnchor="middle" fill="#B45309" fontSize="7.4" fontWeight="900" fontFamily="system-ui,sans-serif">GST</text>
        </svg>
      );

    // ==================== FLAGSHIP UTILITY / SOCIAL / DEV ====================
    case 'qr-code-generator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="5" width="9" height="9" rx="1.6" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="8" y="8" width="3" height="3" fill="#FEF08A" />
          <rect x="18" y="5" width="9" height="9" rx="1.6" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="21" y="8" width="3" height="3" fill="#FEF08A" />
          <rect x="5" y="18" width="9" height="9" rx="1.6" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="8" y="21" width="3" height="3" fill="#FEF08A" />
          <rect x="18" y="18" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" />
          <rect x="23.5" y="18" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" />
          <rect x="18" y="23.5" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" />
          <rect x="23.5" y="23.5" width="3.5" height="3.5" rx="0.6" fill="#FEF08A" />
        </svg>
      );

    case 'typing-speed-test':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="8.5" width="25" height="16" rx="3" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="7" y="12" width="3.2" height="3" rx="0.8" fill="#FFFFFF" />
          <rect x="11.8" y="12" width="3.2" height="3" rx="0.8" fill="#FEF08A" />
          <rect x="16.6" y="12" width="3.2" height="3" rx="0.8" fill="#FFFFFF" />
          <rect x="21.4" y="12" width="3.6" height="3" rx="0.8" fill="#FFFFFF" />
          <rect x="9" y="17.5" width="14" height="3.2" rx="1" fill="#FFFFFF" />
        </svg>
      );

    case 'json-formatter':
    case 'json-validator':
    case 'json-minifier':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M12.5 7C10 7 9.5 8.5 9.5 11V13.5C9.5 14.8 8.5 16 7 16C8.5 16 9.5 17.2 9.5 18.5V21C9.5 23.5 10 25 12.5 25" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.5 7C22 7 22.5 8.5 22.5 11V13.5C22.5 14.8 23.5 16 25 16C23.5 16 22.5 17.2 22.5 18.5V21C22.5 23.5 22 25 19.5 25" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="13" r="1.6" fill="#FEF08A" />
          <circle cx="16" cy="19" r="1.6" fill="#FEF08A" />
        </svg>
      );

    case 'youtube-description-generator':
    case 'youtube-hashtag-generator':
    case 'youtube-rpm-calculator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="7" width="25" height="18" rx="5" fill="#FFFFFF" />
          <path d="M13.5 12L21 16L13.5 20V12Z" fill="#DC2626" />
        </svg>
      );

    case 'instagram-bio-generator':
    case 'instagram-caption-generator':
    case 'instagram-engagement-rate-calculator':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5.5" y="5.5" width="21" height="21" rx="6" stroke="#FFFFFF" strokeWidth="2.2" fill="rgba(255,255,255,0.16)" />
          <circle cx="16" cy="16" r="4.8" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="21.8" cy="10.2" r="1.5" fill="#FEF08A" />
        </svg>
      );

    default:
      return null;
  }
}
