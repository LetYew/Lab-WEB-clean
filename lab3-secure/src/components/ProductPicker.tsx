import { useCartUi } from './store';
import { useEffect, useRef } from 'react';
import type { Product } from '../domain/cart';
import { ProductTable } from './ProductTable';
export function ProductPicker({
  products,
  onAdd,
  error,
}: {
  products: Product[];
  onAdd: (product: Product) => void;
  error?: string;
}) {
  const open = useCartUi((s) => s.productPickerOpen),
    setOpen = useCartUi((s) => s.setProductPickerOpen);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => () => setOpen(false), [setOpen]);
  useEffect(() => {
    if (open) {
      dialog.current?.showModal?.();
      dialog.current?.querySelector('input')?.focus();
    }
  }, [open]);
  function close() {
    dialog.current?.close?.();
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <>
      <div className="section-head">
        <h2>Товары</h2>
        <button
          type="button"
          className="secondary"
          ref={trigger}
          aria-haspopup="dialog"
          aria-invalid={!!error}
          aria-describedby={error ? 'products-error' : undefined}
          onClick={() => setOpen(true)}
        >
          + Добавить товар
        </button>
      </div>
      {error && (
        <p className="error" id="products-error" aria-live="polite">
          {error}
        </p>
      )}
      {open && (
        <dialog
          className="catalog-dialog"
          aria-labelledby="choose"
          ref={dialog}
          onCancel={close}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              close();
            }
          }}
        >
          <div className="section-head">
            <h2 id="choose">Выберите товар</h2>
            <button
              aria-label="Закрыть каталог"
              type="button"
              className="secondary"
              onClick={close}
            >
              ×
            </button>
          </div>
          <ProductTable
            products={products}
            onAdd={(row) => {
              onAdd(row);
              close();
            }}
          />
        </dialog>
      )}
    </>
  );
}
