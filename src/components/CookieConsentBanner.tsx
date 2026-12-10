import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { Link } from '../lib/router';

const CONSENT_STORAGE_KEY = 'toolixoo_cookie_consent_v1';

export type CookieConsentChoice = 'all' | 'essential';

export function openCookiePreferencesModal() {
  window.dispatchEvent(new CustomEvent('toolixoo:open-cookie-settings'));
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [savedChoice, setSavedChoice] = useState<CookieConsentChoice | null>(null);

  useEffect(() => {
    try {
      const existing = localStorage.getItem(CONSENT_STORAGE_KEY) as CookieConsentChoice | null;
      if (existing === 'all' || existing === 'essential') {
        setSavedChoice(existing);
        setVisible(false);
      } else {
        const timer = window.setTimeout(() => setVisible(true), 600);
        return () => window.clearTimeout(timer);
      }
    } catch {
      setVisible(false);
    }
  }, []);

  useEffect(() => {
    const onReopen = () => setVisible(true);
    window.addEventListener('toolixoo:open-cookie-settings', onReopen);
    return () => window.removeEventListener('toolixoo:open-cookie-settings', onReopen);
  }, []);

  const handleSave = (choice: CookieConsentChoice) => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage errors in strict private browsing
    }
    setSavedChoice(choice);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Privacy and cookie notice"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
          <Cookie className="h-4.5 w-4.5" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Cookies &amp; Saved Preferences
            </h2>
            {savedChoice && (
              <button
                type="button"
                onClick={() => setVisible(false)}
                aria-label="Close cookie preferences"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="text-xs leading-relaxed text-[#475569]">
            We use cookies and local browser storage so your work, recently used tools, theme mode, and custom settings stay saved smoothly on your device. Your files are always processed privately in your browser. Read our{' '}
            <Link
              to="/privacy-policy/"
              onClick={() => setVisible(false)}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleSave('all')}
              className="btn-primary py-2 px-4 text-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Accept &amp; Save
            </button>
            <button
              type="button"
              onClick={() => handleSave('essential')}
              className="btn-secondary py-2 px-4 text-xs"
            >
              Essential Only
            </button>
            {savedChoice && (
              <span className="text-[11px] text-[#64748B]">
                Current choice:{' '}
                <strong className="text-[#0F172A]">
                  {savedChoice === 'all' ? 'All Saved' : 'Essential Only'}
                </strong>
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
