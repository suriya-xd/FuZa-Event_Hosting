import { useEffect, useState } from 'react';

// A minimal path router for the admin app. Fixture pages live at real URLs
// (/fixtures/<id>), so they can be bookmarked, refreshed, shared with other
// organizers and opened in a new tab; Vercel already rewrites every path to index.html.

const CHANGE_EVENT = 'fuza:navigate';

export function navigate(path, { replace = false } = {}) {
  if (typeof window === 'undefined' || window.location.pathname === path) return;
  window.history[replace ? 'replaceState' : 'pushState']({}, '', path);
  window.dispatchEvent(new Event(CHANGE_EVENT));
  window.scrollTo(0, 0);
}

export function usePathname() {
  const [path, setPath] = useState(() => (typeof window === 'undefined' ? '/' : window.location.pathname));
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener('popstate', update);
    window.addEventListener(CHANGE_EVENT, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(CHANGE_EVENT, update);
    };
  }, []);
  return path;
}

export const fixturePath = (id) => `/fixtures/${encodeURIComponent(id)}`;

export function matchFixturePath(path) {
  const m = /^\/fixtures\/([^/]+)\/?$/.exec(path || '');
  return m ? decodeURIComponent(m[1]) : null;
}

// For <a href> links: plain clicks navigate in-app; Ctrl/Cmd/Shift/middle clicks keep the
// browser's default so "open in new tab" works.
export function linkClickHandler(path) {
  return (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(path);
  };
}
