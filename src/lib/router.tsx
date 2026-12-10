import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface RouterContextValue {
  pathname: string;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  goBack: (fallbackPath?: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const withoutHash = path.split('#')[0].split('?')[0];
  let clean = withoutHash.trim().toLowerCase();
  if (!clean.startsWith('/')) clean = `/${clean}`;
  if (clean.length > 1 && !clean.endsWith('/')) {
    clean = `${clean}/`;
  }
  return clean;
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const historyDepthRef = useRef<number>(0);

  useEffect(() => {
    const handlePopState = () => {
      historyDepthRef.current = Math.max(0, historyDepthRef.current - 1);
      setPathname(normalizePath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const target = normalizePath(to);
    if (options?.replace) {
      window.history.replaceState({}, '', target);
    } else if (normalizePath(window.location.pathname) !== target) {
      window.history.pushState({}, '', target);
      historyDepthRef.current += 1;
    }
    setPathname(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(
    (fallbackPath = '/') => {
      if (historyDepthRef.current > 0) {
        window.history.back();
        return;
      }
      navigate(fallbackPath);
    },
    [navigate]
  );

  return (
    <RouterContext.Provider value={{ pathname, navigate, goBack }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
}

export function Link({ to, onClick, children, target, rel, ...rest }: LinkProps) {
  const { navigate } = useRouter();
  const normalized = normalizePath(to);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey ||
      target === '_blank'
    ) {
      return;
    }
    e.preventDefault();
    navigate(normalized);
  };

  return (
    <a href={normalized} target={target} rel={rel} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
