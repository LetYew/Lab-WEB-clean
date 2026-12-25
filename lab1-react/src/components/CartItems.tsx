import { updateQuantity, removeItem, validQuantity } from '../domain/cart';
import { formatCurrency } from '../shared/formatCurrency';
import { type Item, totals } from '../domain/cart';
export function CartItems({
  items,
  change,
  errors,
}: {
  errors?: Record<number, string>;
  items: Item[];
  change: (items: Item[]) => void;
}) {
  function update(id: number, quantity: number) {
    change(updateQuantity(items, id, quantity));
  }
  return (
    <>
      {items.map((item, index) => {
        const error =
          errors?.[index] ?? (!validQuantity(item.quantity) ? 'Целое от 1 до 999' : undefined);
        return (
          <div className="item" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <small>
                {formatCurrency(Math.round(item.price * 100))} / шт. · скидка{' '}
                {item.discountPercentage}%
              </small>
            </div>
            <div className="quantity">
              <label>
                Количество
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={Number.isNaN(item.quantity) ? '' : item.quantity}
                  aria-invalid={!!error}
                  aria-label={'Количество ' + item.title}
                  aria-describedby={error ? 'quantity-' + index : undefined}
                  onChange={(e) => update(item.id, e.currentTarget.valueAsNumber)}
                />
              </label>
              <div className="stepper">
                {[-1, 1].map((delta) => (
                  <button
                    type="button"
                    className="secondary"
                    key={delta}
                    aria-label={(delta === 1 ? 'Увеличить ' : 'Уменьшить ') + item.title}
                    disabled={!validQuantity(item.quantity + delta)}
                    onClick={() => update(item.id, item.quantity + delta)}
                  >
                    {delta === 1 ? '+' : '−'}
                  </button>
                ))}
              </div>
              {error && (
                <small id={'quantity-' + index} aria-live="polite" className="error">
                  {error}
                </small>
              )}
            </div>
            <b>{formatCurrency(validQuantity(item.quantity) ? totals([item]).net : 0)}</b>
            <button
              type="button"
              className="danger ghost"
              aria-label={'Удалить ' + item.title}
              onClick={() => change(removeItem(items, item.id))}
            >
              ×
            </button>
          </div>
        );
      })}
    </>
  );
}
