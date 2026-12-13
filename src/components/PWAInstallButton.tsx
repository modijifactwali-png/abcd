import { useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useToast } from '../lib/toast';

interface PWAInstallButtonProps {
  variant?: 'header' | 'mobile-menu';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { canInstall, hasNativePrompt, isIOS, promptInstall } = usePWAInstall();
  const { showToast } = useToast();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (!canInstall) return null;

  const handleClick = async () => {
    if (hasNativePrompt) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        showToast('Toolixoo app installed! Launch anytime from your home screen.');
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Install Toolixoo App"
          title="Install Toolixoo App for offline access"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 sm:px-3 text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:border-blue-300 hover:bg-blue-100/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
        >
          <Smartphone className="h-4 w-4" aria-hidden="true" />
          Install Toolixoo App (Works Offline)
        </button>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="ios-install-title" className="text-sm font-bold text-[#0F172A]">
                    Install Toolixoo on iPhone / iPad
                  </h2>
                  <p className="text-xs text-[#64748B]">Instant offline access from your Home Screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install guide"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-xs text-[#334155]">
              <li className="flex items-start gap-2.5 rounded-lg bg-[#F8FAFC] p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2563EB] font-mono text-[11px] font-bold text-white">
                  1
                </span>
                <span>
                  Tap the <strong className="inline-flex items-center gap-1 font-semibold text-[#0F172A]"><Share className="inline h-3.5 w-3.5 text-[#2563EB]" /> Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg bg-[#F8FAFC] p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2563EB] font-mono text-[11px] font-bold text-white">
                  2
                </span>
                <span>
                  Scroll down and tap <strong className="font-semibold text-[#0F172A]">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg bg-[#F8FAFC] p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2563EB] font-mono text-[11px] font-bold text-white">
                  3
                </span>
                <span>
                  Tap <strong className="font-semibold text-[#0F172A]">Add</strong> to launch Toolixoo like a native app.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="btn-primary mt-4 w-full py-2 text-xs"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
