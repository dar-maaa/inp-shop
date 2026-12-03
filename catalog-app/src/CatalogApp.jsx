import { useCallback, useEffect, useMemo, useRef, useState, useDeferredValue } from 'react';
import { PRODUCTS, CATEGORY_LIST, DATASET_SEED, DATASET_SIZE } from './data/products';
import { filterAndSort, debounce } from './lib/filterSort';
import { getModeFromLocation, modeLabel } from './lib/mode';
import { navigate } from './lib/nav';
import { useInteractionMetrics, markInteraction } from './hooks/useInteractionMetrics';
import { ProductCard } from './components/ProductCard';
import { VirtualProductList } from './components/VirtualProductList';
import './App.css';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'За релевантністю' },
  { value: 'price-asc', label: 'Ціна ↑' },
  { value: 'price-desc', label: 'Ціна ↓' },
  { value: 'rating', label: 'Рейтинг' },
  { value: 'name', label: 'Назва' },
];

function BaselineCatalog() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');
  const [cart, setCart] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);

  // Baseline: recompute filter/sort on every render of related state —
  // including each keystroke and cart updates — with no memoization and full DOM mount.
  const t0 = performance.now();
  const visible = filterAndSort(PRODUCTS, { query, category, onlyInStock, sortBy });
  const ms = performance.now() - t0;
  window.__FILTER_RUNS__ = (window.__FILTER_RUNS__ || 0) + 1;
  window.__FILTER_TOTAL_MS__ = (window.__FILTER_TOTAL_MS__ || 0) + ms;
  window.__LAST_HANDLER_MS__ = {
    label: 'baseline-filter',
    ms,
    at: Date.now(),
    mounts: visible.length,
  };

  const addToCart = (product) => {
    const done = markInteraction('baseline-cart');
    // Baseline: cart lives in the same parent as the list, so each add
    // re-renders and re-filters/re-mounts the full product list.
    setCart((prev) => [...prev, { ...product, addedAt: Date.now() }]);
    done();
  };

  return (
    <Shell
      mode="baseline"
      menuOpen={menuOpen}
      setMenuOpen={setMenuOpen}
      cartCount={cart.length}
      query={query}
      onQueryChange={(v) => setQuery(v)}
      category={category}
      onCategoryChange={setCategory}
      onlyInStock={onlyInStock}
      onOnlyInStockChange={setOnlyInStock}
      sortBy={sortBy}
      onSortByChange={setSortBy}
      resultCount={visible.length}
    >
      <div className="product-grid" data-testid="product-list">
        {visible.map((p) => (
          <ProductCard key={p.id} product={p} onAdd={addToCart} />
        ))}
      </div>
    </Shell>
  );
}

function OptimizedCatalog() {
  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');
  const [cartCount, setCartCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const deferredQuery = useDeferredValue(debouncedQuery);

  const debouncer = useRef(
    debounce((value) => {
      setDebouncedQuery(value);
    }, 180),
  );

  useEffect(() => () => debouncer.current.cancel(), []);

  const onQueryChange = useCallback((v) => {
    setQueryInput(v);
    debouncer.current(v);
  }, []);

  const visible = useMemo(() => {
    const t0 = performance.now();
    const list = filterAndSort(PRODUCTS, {
      query: deferredQuery,
      category,
      onlyInStock,
      sortBy,
    });
    const ms = performance.now() - t0;
    window.__FILTER_RUNS__ = (window.__FILTER_RUNS__ || 0) + 1;
    window.__FILTER_TOTAL_MS__ = (window.__FILTER_TOTAL_MS__ || 0) + ms;
    window.__LAST_HANDLER_MS__ = {
      label: 'optimized-filter',
      ms,
      at: Date.now(),
      mounts: list.length,
    };
    return list;
  }, [deferredQuery, category, onlyInStock, sortBy]);

  const addToCart = useCallback((product) => {
    const done = markInteraction('optimized-cart');
    // Optimized: only bump a counter — cart badge update does not re-filter.
    setCartCount((c) => c + 1);
    done();
    void product;
  }, []);

  return (
    <Shell
      mode="optimized"
      menuOpen={menuOpen}
      setMenuOpen={setMenuOpen}
      cartCount={cartCount}
      query={queryInput}
      onQueryChange={onQueryChange}
      category={category}
      onCategoryChange={setCategory}
      onlyInStock={onlyInStock}
      onOnlyInStockChange={setOnlyInStock}
      sortBy={sortBy}
      onSortByChange={setSortBy}
      resultCount={visible.length}
    >
      <VirtualProductList items={visible} onAdd={addToCart} />
    </Shell>
  );
}

function Shell({
  mode,
  menuOpen,
  setMenuOpen,
  cartCount,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  onlyInStock,
  onOnlyInStockChange,
  sortBy,
  onSortByChange,
  resultCount,
  children,
}) {
  const isEmbed = new URLSearchParams(window.location.search).get('embed') === '1';

  return (
    <div className={`app mode-${mode}`} data-mode={mode} data-embed={isEmbed ? '1' : '0'}>
      <header className="topbar">
        <button
          type="button"
          className="btn icon-btn"
          aria-label="Меню"
          data-testid="menu-btn"
          onClick={() => setMenuOpen((v) => !v)}
        >
          ☰
        </button>
        <div className="brand">
          <strong>INP Shop</strong>
          <span className="mode-pill" data-testid="mode-label">
            {modeLabel(mode)}
          </span>
        </div>
        <button type="button" className="btn icon-btn cart-btn" data-testid="cart-btn" aria-label="Кошик">
          🛒 <span data-testid="cart-count">{cartCount}</span>
        </button>
      </header>

      {menuOpen && (
        <nav className="drawer" data-testid="menu-drawer">
          <p>Каталог · Акції · Доставка · Про нас</p>
          <button type="button" className="btn" onClick={() => setMenuOpen(false)}>
            Закрити
          </button>
        </nav>
      )}

      <section className="controls">
        <label className="sr-only" htmlFor="search">
          Пошук
        </label>
        <input
          id="search"
          className="search"
          data-testid="search-input"
          placeholder="Пошук товарів…"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          autoComplete="off"
        />
        <div className="filters">
          <select
            data-testid="category-select"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Категорія"
          >
            <option value="all">Усі категорії</option>
            {CATEGORY_LIST.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            data-testid="sort-select"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            aria-label="Сортування"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <label className="check">
            <input
              type="checkbox"
              data-testid="stock-check"
              checked={onlyInStock}
              onChange={(e) => onOnlyInStockChange(e.target.checked)}
            />
            Лише в наявності
          </label>
        </div>
        <p className="result-meta" data-testid="result-count">
          Знайдено: {resultCount} / {DATASET_SIZE} (зерно {DATASET_SEED})
        </p>
      </section>

      <main className="main">{children}</main>

      {!isEmbed && (
        <footer className="catalog-footer">
          <button type="button" className="btn" onClick={() => navigate('/defense')}>
            ← До панелі демо
          </button>
          <div className="mode-switch-inline">
            <button
              type="button"
              className={`btn ${mode === 'baseline' ? 'btn-active' : ''}`}
              onClick={() => navigate('/?mode=baseline')}
            >
              Базовий
            </button>
            <button
              type="button"
              className={`btn ${mode === 'optimized' ? 'btn-active' : ''}`}
              onClick={() => navigate('/?mode=optimized')}
            >
              Оптимізований
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function CatalogApp() {
  useInteractionMetrics(true);
  const [mode, setMode] = useState(() => getModeFromLocation());

  useEffect(() => {
    const onPop = () => setMode(getModeFromLocation());
    window.addEventListener('popstate', onPop);
    window.__DEMO_MODE__ = mode;
    window.__DEMO_META__ = { datasetSize: DATASET_SIZE, seed: DATASET_SEED, mode };
    return () => window.removeEventListener('popstate', onPop);
  }, [mode]);

  useEffect(() => {
    document.title = `INP Shop — ${modeLabel(mode)}`;
  }, [mode]);

  return mode === 'optimized' ? <OptimizedCatalog /> : <BaselineCatalog />;
}
