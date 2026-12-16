import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { Link } from '../lib/router';
import {
  applyGoogleConsentMode,
  getSavedCookieConsent,
  saveCookieConsent,
  subscribeOpenCookiePreferences,
} from '../lib/cookieConsent';
import { useToast } from '../lib/toast';

export function CookieConsent() {
  const { showToast } = useToast();
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [advertisingEnabled, setAdvertisingEnabled] = useState(true);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  useEffect(() => {
    const saved = getSavedCookieConsent();
    if (saved) {
      setAdvertisingEnabled(saved.advertising);
      setAnalyticsEnabled(saved.analytics);
      applyGoogleConsentMode(saved);
      setShowBanner(false);
    } else {
      setShowBanner(true);
    }

    return subscribeOpenCookiePreferences(() => {
      const latest = getSavedCookieConsent();
      if (latest) {
        setAdvertisingEnabled(latest.advertising);
        setAnalyticsEnabled(latest.analytics);
      }
      setShowModal(true);
    });
  }, []);

  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal]);

  const handleAcceptAll = () => {
    saveCookieConsent({ advertising: true, analytics: true });
    setAdvertisingEnabled(true);
    setAnalyticsEnabled(true);
    setShowBanner(false);
    setShowModal(false);
    showToast('Cookie preferences saved');
  };

  const handleEssentialOnly = () => {
    saveCookieConsent({ advertising: false, analytics: false });
    setAdvertisingEnabled(false);
    setAnalyticsEnabled(false);
    setShowBanner(false);
    setShowModal(false);
    showToast('Essential-only cookie preferences saved');
  };

  const handleSaveCustom = () => {
    saveCookieConsent({
      advertising: advertisingEnabled,
      analytics: analyticsEnabled,
    });
    setShowBanner(false);
    setShowModal(false);
    showToast('Custom cookie preferences saved');
  };

  return (
    <>
      {showBanner && !showModal && (
        <aside
          role="region"
          aria-label="Cookie consent notice"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3.5 shadow-[0_-8px_24px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md sm:px-6"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                <Cookie className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="text-xs leading-relaxed text-[#475569] sm:text-[13px]">
                <p className="font-semibold text-[#0F172A]">Your Privacy &amp; Cookie Choices</p>
                <p className="mt-0.5">
                  Toolixoo processes your files locally in your browser. We use essential local storage for theme and tool preferences, and Google AdSense may use cookies for advertising if permitted. Read our{' '}
                  <Link
                    to="/privacy-policy/"
                    className="font-semibold text-[#2563EB] underline-offset-2 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="btn-secondary min-h-9 px-3 py-1.5 text-xs"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Customize
              </button>
              <button
                type="button"
                onClick={handleEssentialOnly}
                className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="btn-primary min-h-9 px-4 py-1.5 text-xs"
              >
                Accept All
              </button>
            </div>
          </div>
        </aside>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-modal-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="cookie-modal-title" className="text-base font-bold text-[#0F172A]">
                    Cookie &amp; Privacy Settings
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Manage your consent choices at any time.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close cookie preferences"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#475569]">
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-[#0F172A]">Essential Browser Storage</span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                    Always Active
                  </span>
                </div>
                <p className="mt-1.5">
                  Stores your Light/Dark theme choice, recently opened tools on this device, and your saved cookie consent preference. Never used for cross-site tracking.
                </p>
              </div>

              <label className="block rounded-xl border border-slate-200 bg-white p-3.5 cursor-pointer hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-[#0F172A]">
                    Advertising Cookies (Google AdSense)
                  </span>
                  <input
                    type="checkbox"
                    checked={advertisingEnabled}
                    onChange={(e) => setAdvertisingEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#2563EB] cursor-pointer"
                  />
                </div>
                <p className="mt-1.5">
                  Allows Google AdSense and certified partners to use advertising cookies for personalized ads and ad measurement. Turning this off requests non-personalized / limited ads.
                </p>
              </label>

              <label className="block rounded-xl border border-slate-200 bg-white p-3.5 cursor-pointer hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-[#0F172A]">Analytics Storage</span>
                  <input
                    type="checkbox"
                    checked={analyticsEnabled}
                    onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#2563EB] cursor-pointer"
                  />
                </div>
                <p className="mt-1.5">
                  Helps understand aggregate page visits and tool popularity if optional site analytics are enabled. Uploaded files are never tracked or sent.
                </p>
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
              <Link
                to="/privacy-policy/"
                onClick={() => setShowModal(false)}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Privacy Policy
              </Link>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleEssentialOnly}
                  className="btn-secondary min-h-9 px-3 py-1.5 text-xs"
                >
                  Essential Only
                </button>
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="btn-secondary min-h-9 px-3 py-1.5 text-xs"
                >
                  Save Choices
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="btn-primary min-h-9 px-3.5 py-1.5 text-xs"
                >
                  Accept All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
