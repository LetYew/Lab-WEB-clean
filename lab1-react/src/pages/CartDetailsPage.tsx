import { useNavigate, useParams, Link } from 'react-router-dom';
import { Summary } from '../components/CartSummary';
import { totals } from '../domain/cart';
import { formatCurrency } from '../shared/formatCurrency';
import type { Cart } from '../domain/cart';
import { customers } from '../infrastructure/seed';
export function CartDetailsPage({
  readOnly,
  carts,
  removeCart,
}: {
  readOnly: boolean;
  carts: Cart[];
  removeCart: (id: number) => Promise<void>;
}) {
  const navigate = useNavigate();
  const params = useParams();
  const id = Number(params.id);
  const cart = carts.find((option) => option.id === id);
  if (!cart) return <h1>Корзина не найдена</h1>;
  const customer = customers.find((option) => option.id === cart.userId);
  return (
    <>
      <Link to="/carts">← Все корзины</Link>
      <div className="page-head">
        <div>
          <h1>Корзина #{id}</h1>
          <p>
            Покупатель:{' '}
            {customer ? `${customer.firstName} ${customer.lastName}` : `#${cart.userId}`}
          </p>
        </div>
        {!readOnly && (
          <div className="actions">
            <button onClick={() => navigate(`/carts/${id}/edit`)}>Изменить</button>
            <button className="danger" onClick={() => removeCart(id)}>
              Удалить
            </button>
          </div>
        )}
      </div>
      <div className="editor">
        <section className="panel">
          <h2>Состав корзины</h2>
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
    </>
  );
}
