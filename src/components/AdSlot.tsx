import { useEffect, useRef } from 'react';
import { SITE_CONFIG, type AdPlacementKey } from '../config/siteConfig';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Reserved Google AdSense placement container.
 *
 * Remains completely hidden (returns null) unless:
 *   1. SITE_CONFIG.ads.enabled === true
 *   2. A real approved publisherId ("ca-pub-...") is configured
 *   3. A real approved ad unit slot ID is configured for this placement
 *
 * Never renders fake ads, simulated banners, or interactive decoys.
 */
export function AdSlot({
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
