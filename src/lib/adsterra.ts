import { useEffect, useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import {
  isAdvertisingConsentAllowed,
  subscribeCookieConsentChanges,
} from './cookieConsent';

export interface AtOptionsSpec {
  key: string;
  format: 'iframe';
  height: number;
  width: number;
  params: Record<string, never>;
  scriptSrc: string;
}

declare global {
  interface Window {
    atOptions?: {
      key: string;
      format: string;
      height: number;
      width: number;
      params: Record<string, unknown>;
    };
  }
}

/**
 * Serialized queue so multiple Adsterra `atOptions` iframe banners on a page
 * never overwrite the shared `window.atOptions` global simultaneously.
 */
let bannerQueue: Promise<void> = Promise.resolve();

export function enqueueAtOptionsBanner(
  container: HTMLElement,
  spec: AtOptionsSpec,
  signal: AbortSignal
): Promise<void> {
  const task = async () => {
    if (signal.aborted || !container.isConnected) return;

    container.replaceChildren();

    const optionsPayload = {
      key: spec.key,
      format: spec.format,
      height: spec.height,
      width: spec.width,
      params: { ...spec.params },
    };

    window.atOptions = optionsPayload;

    const configScript = document.createElement('script');
    configScript.text = `atOptions = {\n  'key' : '${spec.key}',\n  'format' : '${spec.format}',\n  'height' : ${spec.height},\n  'width' : ${spec.width},\n  'params' : {}\n};`;
    container.appendChild(configScript);

    await new Promise<void>((resolve) => {
      if (signal.aborted || !container.isConnected) {
        resolve();
        return;
      }

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', finish);
        resolve();
      };

      const timer = window.setTimeout(finish, 5000);
      signal.addEventListener('abort', finish, { once: true });

      const invokeScript = document.createElement('script');
      invokeScript.setAttribute('data-cfasync', 'false');
      invokeScript.setAttribute('data-adsterra-key', spec.key);
      invokeScript.src = spec.scriptSrc;
      invokeScript.onload = finish;
      invokeScript.onerror = finish;
      container.appendChild(invokeScript);
    });
  };

  bannerQueue = bannerQueue.then(task, task);
  return bannerQueue;
}

/**
 * Safely mounts the Adsterra Native Banner once per active container instance
 * without creating duplicate script tags across SPA route transitions.
 */
export function mountNativeBanner(host: HTMLElement, signal: AbortSignal): void {
  if (signal.aborted || !host.isConnected) return;

  const { containerId, scriptSrc } = SITE_CONFIG.adsterra.native;

  // Prevent duplicate native script tags from accumulating across route transitions
  document
    .querySelectorAll('script[data-toolixoo-adsterra-native="true"]')
    .forEach((node) => node.remove());

  host.replaceChildren();

  const targetDiv = document.createElement('div');
  targetDiv.id = containerId;
  host.appendChild(targetDiv);

  const script = document.createElement('script');
  script.async = true;
  script.setAttribute('fetchpriority', 'high');
  script.setAttribute('data-cfasync', 'false');
  script.setAttribute('data-toolixoo-adsterra-native', 'true');
  script.src = scriptSrc;
  script.onerror = () => {
    // Fail silently if blocked by browser extensions or network filters
  };
  host.appendChild(script);
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', update);
      return () => mql.removeEventListener('change', update);
    }
    mql.addListener(update);
    return () => mql.removeListener(update);
  }, [query]);

  return matches;
}

export function useAdvertisingAllowed(): boolean {
  const [allowed, setAllowed] = useState<boolean>(() => isAdvertisingConsentAllowed());

  useEffect(() => {
    setAllowed(isAdvertisingConsentAllowed());
    return subscribeCookieConsentChanges((prefs) => {
      setAllowed(prefs.advertising);
    });
  }, []);

  return allowed;
}
