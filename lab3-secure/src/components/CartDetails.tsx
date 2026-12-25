import { totals, type Cart, type Customer } from '../domain/cart';
import { formatCurrency } from '../shared/formatCurrency';
import { Summary } from './CartSummary';
export function CartDetails({ cart, customers }: { cart: Cart; customers: Customer[] }) {
  const customer = customers.find((option) => option.id === cart.userId);
  return (
    <div className="editor">
      <section className="panel">
        <h2>Состав корзины</h2>
        <p>
          Покупатель: {customer?.firstName ?? `#${cart.userId}`} {customer?.lastName}
        </p>
        {cart.products.map((item) => (
          <div className="item" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <small>
                {formatCurrency(Math.round(item.price * 100))} · скидка {item.discountPercentage}%
              </small>
            </div>
            <span>{item.quantity} шт.</span>
            <b>{formatCurrency(totals([item]).net)}</b>
          </div>
        ))}
      </section>
      <Summary items={cart.products} />
    </div>
  );
}
