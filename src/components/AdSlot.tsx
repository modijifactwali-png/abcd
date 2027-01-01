import { useEffect, useRef } from 'react';
import { SITE_CONFIG, type AdPlacementKey } from '../config/siteConfig';
import { AdsterraUnit } from './AdsterraUnit';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Unified responsive advertisement placement container.
 *
 * When Adsterra is enabled in `SITE_CONFIG.adsterra.enabled`, maps each safe layout
 * placement to the exact supplied Adsterra ad unit without disrupting controls or layout:
 *  - `toolAfterMain` / `homepageContent`: Native Banner
 *  - `longContent`: Banner 300×250
 *  - `categoryContent` / `responsiveBanner`: Banner 728×90 (desktop) / Banner 320×50 (mobile/tablet)
 *  - `desktopSidebar`: Banner 160×600 (wide desktop sidebar >= 1280px only)
 *
 * Falls back to Google AdSense only if Adsterra is disabled and AdSense credentials are active.
 */
export function AdSlot({
  placement,
  className = '',
}: {
  placement: AdPlacementKey;
  className?: string;
}) {
  if (SITE_CONFIG.adsterra.enabled) {
    switch (placement) {
      case 'toolAfterMain':
      case 'homepageContent':
        return <AdsterraUnit unit="native" className={className} />;
      case 'longContent':
        return <AdsterraUnit unit="banner300x250" className={className} />;
      case 'categoryContent':
      case 'responsiveBanner':
        return (
          <>
            <AdsterraUnit unit="banner728x90" className={className} />
            <AdsterraUnit unit="banner320x50" className={className} />
          </>
        );
      case 'desktopSidebar':
        return <AdsterraUnit unit="banner160x600" className={className} />;
    }
  }

  return <AdSenseSlot placement={placement} className={className} />;
}

function AdSenseSlot({
  placement,
  className = '',
}: {
  placement: AdPlacementKey;
  className?: string;
}) {
  const pushedRef = useRef(false);
  const { enabled, publisherId, slots } = SITE_CONFIG.ads;
  const slotId = slots[placement];

  const isConfigured =
    enabled &&
    publisherId.startsWith('ca-pub-') &&
    publisherId.length > 10 &&
    slotId.trim().length > 0;

  useEffect(() => {
    if (!isConfigured || pushedRef.current) return;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // AdSense script not yet loaded or blocked by browser settings.
    }
  }, [isConfigured, placement, slotId]);

  if (!isConfigured) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-placement={placement}
      className={`my-8 flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-3 ${className}`}
    >
      <span className="mb-2 text-[11px] font-medium text-slate-400">
        Advertisement
      </span>
      <ins
        className="adsbygoogle block w-full min-h-[90px]"
        data-ad-client={publisherId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
