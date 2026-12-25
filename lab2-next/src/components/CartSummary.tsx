import { formatCurrency } from '../shared/formatCurrency';
import { totals, type Item } from '../domain/cart';
export function Summary({ items }: { items: Item[] }) {
  const cartTotals = totals(items);
  return (
    <aside aria-live="polite" className="panel summary">
      <h2>Итоги корзины</h2>
      <p>
        Позиций <b>{items.length}</b>
      </p>
      <p>
        Единиц <b>{cartTotals.quantity}</b>
      </p>
      <p>
        Без скидок <b>{formatCurrency(cartTotals.gross)}</b>
      </p>
      <p className="saving">
        Экономия <b>{formatCurrency(cartTotals.gross - cartTotals.net)}</b>
      </p>
      <hr />
      <p className="total">
        Итого <b>{formatCurrency(cartTotals.net)}</b>
      </p>
    </aside>
  );
}
