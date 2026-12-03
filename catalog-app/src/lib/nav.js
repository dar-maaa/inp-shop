/** Lightweight client-side navigation helpers (no router dependency). */

export function getPathname() {
  return window.location.pathname || '/';
}

export function navigate(to, { replace = false } = {}) {
  const url = typeof to === 'string' ? to : String(to);
  if (replace) {
    window.history.replaceState({}, '', url);
  } else {
    window.history.pushState({}, '', url);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function catalogUrl(mode = 'baseline', extra = {}) {
  const params = new URLSearchParams();
  params.set('mode', mode === 'optimized' ? 'optimized' : 'baseline');
  Object.entries(extra).forEach(([k, v]) => {
    if (v != null && v !== false) params.set(k, String(v));
  });
  return `/?${params.toString()}`;
}
