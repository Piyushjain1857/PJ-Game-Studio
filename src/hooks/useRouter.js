import { useCallback, useEffect, useState } from 'react';

export function useRouter() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to) => {
    const target = to || '/';
    if (target === window.location.pathname) return;
    window.history.pushState({}, '', target);
    setPathname(target);
    window.scrollTo(0, 0);
  }, []);

  return { pathname, navigate };
}
