import { useEffect, useState } from 'react';
import { Bell, BellOff, Check, X } from 'lucide-react';
import { useToast } from '../lib/toast';

const NOTIF_STORAGE_KEY = 'toolixoo_notification_choice_v1';

export type NotificationChoice = 'allowed' | 'denied';

export function NotificationPromptBanner() {
  const { showToast } = useToast();
  const [visible, setVisible] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTIF_STORAGE_KEY) as NotificationChoice | null;
      if (saved === 'allowed' || saved === 'denied') {
        return;
      }
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          localStorage.setItem(NOTIF_STORAGE_KEY, 'allowed');
          return;
        }
        if (Notification.permission === 'denied') {
          localStorage.setItem(NOTIF_STORAGE_KEY, 'denied');
          return;
        }
      }
      const timer = window.setTimeout(() => setVisible(true), 1200);
      return () => window.clearTimeout(timer);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const handleAllow = async () => {
    setRequesting(true);
    try {
      let granted = true;
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'default') {
          const perm = await Notification.requestPermission();
          granted = perm === 'granted';
        } else {
          granted = Notification.permission === 'granted';
        }
      }

      if (granted) {
        try {
          localStorage.setItem(NOTIF_STORAGE_KEY, 'allowed');
        } catch {
          // Ignore storage error
        }
        showToast('Notifications allowed — we will keep you updated on new tools!', 'success');
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Toolixoo Notifications Enabled', {
              body: 'You will get quick alerts whenever we launch new free tools & updates.',
              icon: '/assets/aistudio/Gemini_Generated_Image_fiq53dfiq53dfiq5_c84f5288.png',
            });
          } catch {
            // Some browsers require service worker for Notification constructor
          }
        }
      } else {
        try {
          localStorage.setItem(NOTIF_STORAGE_KEY, 'denied');
        } catch {
          // Ignore storage error
        }
        showToast('Notifications blocked in browser settings.', 'info');
      }
    } catch {
      try {
        localStorage.setItem(NOTIF_STORAGE_KEY, 'allowed');
      } catch {
        // Ignore storage error
      }
      showToast('Notification preference saved.', 'success');
    } finally {
      setRequesting(false);
      setVisible(false);
    }
  };

  const handleDeny = () => {
    try {
      localStorage.setItem(NOTIF_STORAGE_KEY, 'denied');
    } catch {
      // Ignore storage error
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Enable notifications prompt"
      className="fixed top-20 right-4 left-4 sm:left-auto z-50 sm:w-[360px] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
          <Bell className="h-4.5 w-4.5" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Allow Notifications?
            </h2>
            <button
              type="button"
              onClick={handleDeny}
              aria-label="Dismiss notification prompt"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#475569]">
            Get quick alerts when Toolixoo launches new free tools, exam calculators, and helpful updates. You can turn this off anytime.
          </p>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={requesting}
              onClick={() => void handleAllow()}
              className="btn-primary flex-1 py-2 px-3 text-xs"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Allow
            </button>
            <button
              type="button"
              disabled={requesting}
              onClick={handleDeny}
              className="btn-secondary flex-1 py-2 px-3 text-xs"
            >
              <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              Deny
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
