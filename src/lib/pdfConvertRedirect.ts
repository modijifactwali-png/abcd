import { SITE_CONFIG, type PdfConvertRedirectConfig } from '../config/siteConfig';

export interface PdfRedirectResult {
  attempted: boolean;
  opened: boolean;
  blocked: boolean;
  skippedDuplicate: boolean;
}

const lastTriggeredAt = new Map<string, number>();

const PLACEHOLDER_HOST_RE = /^(?:your-link-here\.com|example\.com|localhost)$/i;

export function resolveValidRedirectUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (PLACEHOLDER_HOST_RE.test(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function resetPdfConvertRedirectStateForTests(): void {
  lastTriggeredAt.clear();
}

/**
 * Synchronously opens the configured destination URL in a new browser tab when a user
 * intentionally clicks a PDF tool's Convert/process button.
 *
 * Design notes:
 * - Must be invoked synchronously inside the click handler call stack (before any `await`)
 *   so Android Chrome, iOS Safari, and Desktop browsers treat it as user-initiated.
 * - Uses `window.open(url, '_blank')` + `popup.opener = null` instead of `'noopener'` in
 *   windowFeatures because HTML spec causes `'noopener'` to return `null` even when a tab opens,
 *   which would break accurate popup-blocker detection.
 * - Never navigates or replaces the original Toolixoo tab.
 * - Enforces per-tool deduplication so rapid double-clicks cannot open multiple tabs.
 */
export function triggerPdfConvertRedirect(
  toolKey: string,
  onBlocked?: (message: string) => void,
  configOverride?: Partial<PdfConvertRedirectConfig>
): PdfRedirectResult {
  const cfg: PdfConvertRedirectConfig = {
    ...SITE_CONFIG.pdfConvertRedirect,
    ...configOverride,
  };

  if (!cfg.enabled) {
    return { attempted: false, opened: false, blocked: false, skippedDuplicate: false };
  }

  const targetUrl = resolveValidRedirectUrl(cfg.destinationUrl);
  if (!targetUrl) {
    return { attempted: false, opened: false, blocked: false, skippedDuplicate: false };
  }

  if (typeof window === 'undefined' || typeof window.open !== 'function') {
    return { attempted: false, opened: false, blocked: false, skippedDuplicate: false };
  }

  const now = Date.now();
  const prev = lastTriggeredAt.get(toolKey);
  const windowMs = Math.max(0, cfg.dedupeWindowMs ?? 1200);
  if (prev !== undefined && now - prev < windowMs) {
    return { attempted: false, opened: false, blocked: false, skippedDuplicate: true };
  }
  lastTriggeredAt.set(toolKey, now);

  let popup: Window | null = null;
  try {
    popup = window.open(targetUrl, '_blank');
    if (popup) {
      try {
        popup.opener = null;
      } catch {
        // Cross-origin restriction or read-only opener; safe to ignore
      }
    }
  } catch {
    popup = null;
  }

  const opened = Boolean(popup && !popup.closed && typeof popup.closed !== 'undefined');
  if (!opened) {
    onBlocked?.(
      'New tab was blocked by your browser popup settings — your PDF conversion is continuing normally here.'
    );
    return { attempted: true, opened: false, blocked: true, skippedDuplicate: false };
  }

  return { attempted: true, opened: true, blocked: false, skippedDuplicate: false };
}
