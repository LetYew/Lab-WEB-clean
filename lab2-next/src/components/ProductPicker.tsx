import { useCartUi } from './store';
import { useRef, useEffect } from 'react';
import { formatCurrency } from '../shared/formatCurrency';
import type { Product } from '../domain/cart';
import { useSearch, type Search } from './useSearch';
export function ProductPicker({
  products,
  searchProducts,
  onAdd,
  error,
}: {
  products: Product[];
  searchProducts?: Search<Product>;
  onAdd: (product: Product) => void;
  error?: string;
}) {
  const isOpen = useCartUi((state) => state.productPickerOpen);
  const setOpen = useCartUi((state) => state.setProductPickerOpen);
  useEffect(() => () => setOpen(false), [setOpen]);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useSearch(products, isOpen ? searchProducts : undefined);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  const options = searchProducts
    ? search.results
    : products.filter((product) =>
        product.title.toLowerCase().includes(search.query.toLowerCase()),
      );
  return (
    <div
      onKeyDown={(event) => {
        if (isOpen && event.key === 'Escape') {
          event.preventDefault();
          close();
        }
      }}
    >
      <div className="section-head">
        <h2>Товары</h2>
        <button
          type="button"
          ref={trigger}
          className="secondary"
          aria-expanded={isOpen}
          aria-invalid={!!error}
          aria-describedby={error ? 'products-error' : undefined}
          onClick={() => setOpen(!isOpen)}
        >
          + Добавить товар
        </button>
      </div>
      {error && (
        <p id="products-error" className="error" aria-live="polite">
          {error}
        </p>
      )}
      {isOpen && (
        <div className="picker">
          <label>
            Поиск товара
            <input
              autoFocus
              value={search.query}
              onChange={(event) => search.handleQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.preventDefault();
              }}
            />
          </label>
          {search.feedback}
          {!searchProducts && !options.length && <p role="status">Ничего не найдено</p>}
          {options.map((product) => (
            <button
              type="button"
              className="pick"
              key={product.id}
              onClick={() => {
                onAdd(product);
                close();
              }}
            >
              {product.title}
              <span>{formatCurrency(Math.round(product.price * 100))}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
