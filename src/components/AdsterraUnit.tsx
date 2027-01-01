import { useEffect, useRef } from 'react';
import { SITE_CONFIG, type AdsterraUnitKey } from '../config/siteConfig';
import { useRouter } from '../lib/router';
import {
  enqueueAtOptionsBanner,
  mountNativeBanner,
  useAdvertisingAllowed,
  useMediaQuery,
} from '../lib/adsterra';

interface AdsterraUnitProps {
  unit: AdsterraUnitKey;
  className?: string;
}

const UNIT_DIMENSIONS: Record<
  AdsterraUnitKey,
  { minHeightClass: string; maxWidthClass: string; mediaQuery: string | null }
> = {
  native: {
    minHeightClass: 'min-h-[120px]',
    maxWidthClass: 'w-full',
    mediaQuery: null,
  },
  banner300x250: {
    minHeightClass: 'min-h-[250px]',
    maxWidthClass: 'w-[300px] max-w-full',
    mediaQuery: null,
  },
  banner728x90: {
    minHeightClass: 'min-h-[90px]',
    maxWidthClass: 'w-[728px] max-w-full',
    mediaQuery: '(min-width: 1024px)',
  },
  banner320x50: {
    minHeightClass: 'min-h-[50px]',
    maxWidthClass: 'w-[320px] max-w-full',
    mediaQuery: '(max-width: 1023px)',
  },
  banner160x600: {
    minHeightClass: 'min-h-[600px]',
    maxWidthClass: 'w-[160px]',
    mediaQuery: '(min-width: 1280px)',
  },
};

export function AdsterraUnit({ unit, className = '' }: AdsterraUnitProps) {
  const { pathname } = useRouter();
  const advertisingAllowed = useAdvertisingAllowed();
  const spec = UNIT_DIMENSIONS[unit];
  const matchesDesktopLg = useMediaQuery('(min-width: 1024px)');
  const matchesDesktopXl = useMediaQuery('(min-width: 1280px)');
  const matchesMobileTablet = useMediaQuery('(max-width: 1023px)');

  const viewportEligible =
    spec.mediaQuery === '(min-width: 1024px)'
      ? matchesDesktopLg
      : spec.mediaQuery === '(min-width: 1280px)'
        ? matchesDesktopXl
        : spec.mediaQuery === '(max-width: 1023px)'
          ? matchesMobileTablet
          : true;

  const isEnabled = SITE_CONFIG.adsterra.enabled && advertisingAllowed && viewportEligible;

  const hostRef = useRef<HTMLDivElement | null>(null);
  const initializedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!isEnabled || !host) {
      initializedKeyRef.current = null;
      if (host) host.replaceChildren();
      return;
    }

    const initSignature = `${unit}::${pathname}`;
    if (initializedKeyRef.current === initSignature) {
      return;
    }
    initializedKeyRef.current = initSignature;

    const controller = new AbortController();

    if (unit === 'native') {
      mountNativeBanner(host, controller.signal);
    } else {
      const bannerSpec = SITE_CONFIG.adsterra.banners[unit];
      void enqueueAtOptionsBanner(host, bannerSpec, controller.signal);
    }

    return () => {
      controller.abort();
      initializedKeyRef.current = null;
      host.replaceChildren();
    };
  }, [isEnabled, unit, pathname]);

  if (!isEnabled) {
    return null;
  }

  if (unit === 'banner160x600') {
    return (
      <aside
        aria-label="Advertisement"
        data-ad-unit={unit}
        className={`flex flex-col items-center rounded-xl border border-slate-200 bg-white p-2 shadow-xs overflow-hidden ${className}`}
      >
        <span className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
          Advertisement
        </span>
        <div
          ref={hostRef}
          className={`flex items-center justify-center overflow-hidden ${spec.maxWidthClass} ${spec.minHeightClass}`}
        />
      </aside>
    );
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-unit={unit}
      className={`my-8 flex w-full max-w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-1.5 py-3 shadow-xs sm:px-4 overflow-hidden ${className}`}
    >
      <span className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
        Advertisement
      </span>
      <div
        ref={hostRef}
        className={`flex items-center justify-center overflow-hidden ${spec.maxWidthClass} ${spec.minHeightClass}`}
      />
    </aside>
  );
}
