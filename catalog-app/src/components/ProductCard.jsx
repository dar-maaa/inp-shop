export function ProductCard({ product, onAdd }) {
  return (
    <article className="card" data-product-id={product.id}>
      <div className="card-badge" aria-hidden="true">
        {product.category.slice(0, 1)}
      </div>
      <div className="card-body">
        <h3 className="card-title">{product.name}</h3>
        <p className="card-meta">
          {product.brand} · ★ {product.rating.toFixed(1)}
          {!product.inStock ? ' · немає в наявності' : ''}
        </p>
        <p className="card-price">{product.price.toFixed(2)} ₴</p>
      </div>
      <button
        type="button"
        className="btn btn-add"
        data-testid={`add-${product.id}`}
        disabled={!product.inStock}
        onClick={() => onAdd(product)}
      >
        У кошик
      </button>
    </article>
  );
}
