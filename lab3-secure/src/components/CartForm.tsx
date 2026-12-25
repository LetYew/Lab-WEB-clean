'use client';
import { useState, useRef } from 'react';
import {
  addProduct,
  validQuantity,
  type Customer,
  type Product,
  type Item,
  type Cart,
  type CartInput,
} from '../domain/cart';
import { validateFields, type CartErrors } from '../domain/fields';
import type { Search } from './useSearch';
import { useUnsavedChanges } from './useUnsavedChanges';
import { confirmDialog } from '../shared/confirmDialog';
import { CustomerCombobox } from './CustomerCombobox';
import { ProductPicker } from './ProductPicker';
import { CartItems } from './CartItems';
import { Summary } from './CartSummary';

export function CartForm({
  cart,
  buyerId,
  customers,
  products,
  onSave,
  onCancel,

  searchCustomers,
}: {
  cart?: Cart;
  buyerId?: number;
  customers: Customer[];
  products: Product[];
  onSave: (
    input: CartInput,
    items: Item[],
  ) => Promise<void | { message: string; fields?: CartErrors }>;
  onCancel: () => void;

  searchCustomers?: Search<Customer>;
}) {
  const [customerId, setCustomerId] = useState(buyerId ?? cart?.userId ?? 0);
  const [items, setItems] = useState<Item[]>(cart?.products ?? []);
  const [submitted, setSubmitted] = useState(false);
  const [failure, setFailure] = useState<{
    message: string;
    fields?: CartErrors;
  }>();
  const [isSaving, setSaving] = useState(false);
  const saving = useRef(false);
  const input = {
    userId: customerId,
    products: items.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
    })),
  };
  const hasUnsavedChanges =
    customerId !== (buyerId ?? cart?.userId ?? 0) ||
    JSON.stringify(items) !== JSON.stringify(cart?.products ?? []);
  const allowExit = useUnsavedChanges(hasUnsavedChanges);
  const checkFields = () =>
    buyerId ? validateFields({ products: input.products }, true) : validateFields(input);
  const errors = failure?.fields ?? (submitted ? checkFields() : {});
  function change(next: Item[]) {
    setFailure(undefined);
    setItems(next);
  }
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    setSubmitted(true);
    const form = event.currentTarget;
    if (Object.keys(checkFields()).length) {
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(),
      );
      return;
    }
    saving.current = true;
    setSaving(true);
    setFailure(undefined);
    try {
      const result = await onSave(input, items);
      if (result) setFailure(result);
      else allowExit();
    } catch (error) {
      // Preserve Next.js navigation control flow.
      if (
        error instanceof Error &&
        'digest' in error &&
        typeof error.digest === 'string' &&
        error.digest.startsWith('NEXT_REDIRECT;')
      )
        throw error;
      setFailure({
        message: 'Не удалось сохранить корзину. Повторите попытку.',
      });
    } finally {
      saving.current = false;
      setSaving(false);
    }
  }
  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={isSaving} className="cart-fields">
        <div className="editor">
          <section className="panel">
            {!buyerId && (
              <CustomerCombobox
                customers={customers}
                searchCustomers={searchCustomers}
                customerId={customerId}
                onChange={(id) => {
                  setFailure(undefined);
                  setCustomerId(id);
                }}
                error={errors.customer}
              />
            )}
            <ProductPicker
              products={products}
              onAdd={(product) => change(addProduct(items, product))}
              error={errors.products}
            />
            {!items.length && !errors.products && (
              <p className="muted">Добавьте товары из каталога.</p>
            )}
            <CartItems items={items} change={change} errors={errors.rows} />
            {failure && (
              <p role="alert" className="error">
                {failure.message}
              </p>
            )}
          </section>
          <Summary items={items.filter((item) => validQuantity(item.quantity))} />
        </div>
        <div className="footer-actions">
          {hasUnsavedChanges && <span className="warning">Есть несохранённые изменения</span>}
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              if (!hasUnsavedChanges || (await confirmDialog('Отменить изменения?'))) {
                allowExit();
                onCancel();
              }
            }}
          >
            Отмена
          </button>
          <button disabled={isSaving}>{isSaving ? 'Сохранение…' : 'Сохранить корзину'}</button>
        </div>
      </fieldset>
    </form>
  );
}
