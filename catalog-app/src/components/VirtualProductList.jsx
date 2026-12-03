import { useEffect, useMemo, useRef, useState } from 'react';
import { ProductCard } from './ProductCard';

const ROW_HEIGHT = 118;
const OVERSCAN = 6;

/**
 * Lightweight windowed list — only mounts visible cards (+ overscan).
 * Avoids mounting all 600 ProductCard nodes at once.
 */
export function VirtualProductList({ items, onAdd }) {
  const scrollerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportH, setViewportH] = useState(640);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    const onScroll = () => setScrollTop(el.scrollTop);
    const onResize = () => setViewportH(el.clientHeight || 640);
    onResize();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const { start, end, offsetY, totalH } = useMemo(() => {
    const startIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
    const visible = Math.ceil(viewportH / ROW_HEIGHT) + OVERSCAN * 2;
    const endIdx = Math.min(items.length, startIdx + visible);
    return {
      start: startIdx,
      end: endIdx,
      offsetY: startIdx * ROW_HEIGHT,
      totalH: items.length * ROW_HEIGHT,
    };
  }, [items.length, scrollTop, viewportH]);

  const slice = items.slice(start, end);

  return (
    <div className="virtual-scroller" ref={scrollerRef} data-testid="product-list">
      <div className="virtual-spacer" style={{ height: totalH }}>
        <div className="virtual-window" style={{ transform: `translateY(${offsetY}px)` }}>
          {slice.map((p) => (
            <div key={p.id} className="virtual-row" style={{ height: ROW_HEIGHT }}>
              <ProductCard product={p} onAdd={onAdd} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
