import { useEffect, useState } from 'react';
import type { ToolSlug } from '../data/toolsCatalog';

const RECENT_TOOLS_KEY = 'toolixoo_recent_tools';
const RECENT_EVENT = 'toolixoo:recent-tools-changed';
const MAX_RECENT_TOOLS = 6;

export function detectMacOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}

export function useShortcutHint(): { label: string; isMac: boolean } {
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(detectMacOS());
  }, []);

  return {
    isMac,
    label: isMac ? '⌘K' : 'Ctrl K',
  };
}

export function getRecentToolSlugs(): ToolSlug[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is ToolSlug => typeof item === 'string').slice(0, MAX_RECENT_TOOLS);
  } catch {
    return [];
  }
}

export function recordRecentTool(slug: ToolSlug): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getRecentToolSlugs().filter((s) => s !== slug);
    const next = [slug, ...current].slice(0, MAX_RECENT_TOOLS);
    window.localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(RECENT_EVENT));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearRecentTools(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_TOOLS_KEY);
    window.dispatchEvent(new CustomEvent(RECENT_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function useRecentToolSlugs(): {
  recentSlugs: ToolSlug[];
  clearRecent: () => void;
} {
  const [recentSlugs, setRecentSlugs] = useState<ToolSlug[]>(() => getRecentToolSlugs());

  useEffect(() => {
    const sync = () => setRecentSlugs(getRecentToolSlugs());
    window.addEventListener(RECENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RECENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    recentSlugs,
    clearRecent: clearRecentTools,
  };
}
