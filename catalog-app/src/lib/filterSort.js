/**
 * Shared filter/sort logic used by both modes.
 * Baseline intentionally re-runs this synchronously on every keystroke
 * against the full catalog without memoization.
 */

export function normalizeQuery(q) {
  return String(q || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Realistic CPU cost: fuzzy-ish match over name/brand/tags plus
 * a small scoring pass. Not an artificial busy-loop.
 */
export function scoreProduct(product, query) {
  if (!query) return 1;
  const hay = `${product.name} ${product.brand} ${product.category} ${product.tags.join(' ')}`.toLowerCase();
  if (!hay.includes(query)) {
    // partial token match
    const tokens = query.split(' ');
    let hits = 0;
    for (const t of tokens) {
      if (t && hay.includes(t)) hits += 1;
    }
    if (hits === 0) return 0;
    return hits / tokens.length;
  }
  let score = 2;
  if (product.name.toLowerCase().startsWith(query)) score += 1.5;
  if (product.brand.toLowerCase().includes(query)) score += 0.5;
  score += product.rating / 10;
  return score;
}

export function filterAndSort(products, { query, category, onlyInStock, sortBy }) {
  const q = normalizeQuery(query);
  const scored = [];
  for (let i = 0; i < products.length; i += 1) {
    const p = products[i];
    if (category && category !== 'all' && p.category !== category) continue;
    if (onlyInStock && !p.inStock) continue;
    const s = scoreProduct(p, q);
    if (s <= 0) continue;
    scored.push({ product: p, score: s });
  }

  scored.sort((a, b) => {
    if (sortBy === 'price-asc') return a.product.price - b.product.price;
    if (sortBy === 'price-desc') return b.product.price - a.product.price;
    if (sortBy === 'rating') return b.product.rating - a.product.rating || b.score - a.score;
    if (sortBy === 'name') return a.product.name.localeCompare(b.product.name, 'uk');
    // relevance
    if (b.score !== a.score) return b.score - a.score;
    return a.product.id - b.product.id;
  });

  return scored.map((x) => x.product);
}

export function debounce(fn, waitMs) {
  let timer = null;
  const wrapped = (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, waitMs);
  };
  wrapped.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  return wrapped;
}
