export const COOKIE_CONSENT_STORAGE_KEY = 'toolixoo_cookie_consent';

export interface CookieConsentPreferences {
  essential: true;
  advertising: boolean;
  analytics: boolean;
  updatedAt: string;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const openModalListeners = new Set<() => void>();
const consentChangeListeners = new Set<(prefs: CookieConsentPreferences) => void>();

export function subscribeOpenCookiePreferences(listener: () => void): () => void {
  openModalListeners.add(listener);
  return () => {
    openModalListeners.delete(listener);
  };
}

export function openCookiePreferences(): void {
  openModalListeners.forEach((listener) => listener());
}

export function subscribeCookieConsentChanges(
  listener: (prefs: CookieConsentPreferences) => void
): () => void {
  consentChangeListeners.add(listener);
  return () => {
    consentChangeListeners.delete(listener);
  };
}

export function getSavedCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    if (raw === 'accepted') {
      return {
        essential: true,
        advertising: true,
        analytics: true,
        updatedAt: new Date().toISOString(),
      };
    }
    if (raw === 'essential') {
      return {
        essential: true,
        advertising: false,
        analytics: false,
        updatedAt: new Date().toISOString(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (typeof parsed.advertising === 'boolean' && typeof parsed.analytics === 'boolean') {
      return {
        essential: true,
        advertising: parsed.advertising,
        analytics: parsed.analytics,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function isAdvertisingConsentAllowed(): boolean {
  const saved = getSavedCookieConsent();
  if (!saved) return true;
  return saved.advertising;
}

export function applyGoogleConsentMode(prefs: CookieConsentPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = (...args: unknown[]) => {
        window.dataLayer?.push(args);
      };
    }
    window.gtag('consent', 'update', {
      ad_storage: prefs.advertising ? 'granted' : 'denied',
      ad_user_data: prefs.advertising ? 'granted' : 'denied',
      ad_personalization: prefs.advertising ? 'granted' : 'denied',
      analytics_storage: prefs.analytics ? 'granted' : 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
    });
  } catch {
    // Safe fallback if consent API is blocked
  }
}

export function saveCookieConsent(
  prefs: Omit<CookieConsentPreferences, 'essential' | 'updatedAt'>
): CookieConsentPreferences {
  const full: CookieConsentPreferences = {
    essential: true,
    advertising: prefs.advertising,
    analytics: prefs.analytics,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(full));
    } catch {
      // Ignore storage quota / private mode restrictions
    }
    applyGoogleConsentMode(full);
    consentChangeListeners.forEach((listener) => listener(full));
  }

  return full;
}
