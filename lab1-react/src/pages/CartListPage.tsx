import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CartList } from '../components/CartList';
import type { Cart } from '../domain/cart';
import { customers } from '../infrastructure/seed';
export function CartListPage({
  readOnly,
  carts,
  removeCart,
}: {
  readOnly: boolean;
  carts: Cart[];
  removeCart: (id: number) => Promise<void>;
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [customerId, setCustomerId] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const filtered = carts.filter((cart) => {
    if (customerId && cart.userId !== customerId) return false;
    const customer = customers.find((option) => option.id === cart.userId);
    const searchable = `${cart.id} ${customer?.firstName ?? ''} ${customer?.lastName ?? ''}`
      .toLowerCase()
      .replace('#', '');
    return searchable.includes(searchQuery.toLowerCase().replace('#', ''));
  });
  const pages = Math.max(1, Math.ceil(filtered.length / limit));
  const current = Math.min(page, pages);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Покупательские корзины</h1>
          <p className="muted">Просмотр и управление содержимым корзин</p>
        </div>
        {!readOnly && <button onClick={() => navigate('/carts/new')}>+ Новая корзина</button>}
      </div>
      <div className="filters">
        <input
          aria-label="Поиск"
          placeholder="Номер корзины или покупатель"
          value={searchQuery}
          onChange={(event) => {
            setSearchQuery(event.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Покупатель"
          value={customerId}
          onChange={(event) => {
            setCustomerId(Number(event.target.value));
            setPage(1);
          }}
        >
          <option value={0}>Все покупатели</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.firstName} {customer.lastName}
            </option>
          ))}
        </select>
      </div>
      <CartList
        hasFilters={!!customerId || !!searchQuery}
        carts={filtered.slice((current - 1) * limit, current * limit)}
        customers={customers}
        role={readOnly ? 'guest' : 'admin'}
        onOpen={(id) => navigate(`/carts/${id}`)}
        onEdit={(id) => navigate(`/carts/${id}/edit`)}
        onDelete={removeCart}
      />
      <div className="pagination">
        <span>Найдено: {filtered.length}</span>
        <div className="actions">
          <select
            aria-label="Размер страницы"
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <button
            aria-label="Предыдущая страница"
            className="secondary"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            ←
          </button>
          <span>
            {current} / {pages}
          </span>
          <button
            aria-label="Следующая страница"
            className="secondary"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            →
          </button>
        </div>
      </div>
    </>
  );
}
