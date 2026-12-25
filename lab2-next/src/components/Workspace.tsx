'use client';
import { useDeleteCart } from './useDeleteCart';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CartFilters } from './CartFilters';
import { CartList } from './CartList';

import type { Cart, Customer, Role } from '../domain/cart';
export function Workspace({
  data,
  customers,
  options,
  page,
  limit,
  userId,
  id,
  role,
}: {
  data: {
    carts: Cart[];
    total: number;
  };
  customers: Customer[];
  options: Customer[];
  page: number;
  limit: number;
  userId?: number;
  id?: number;
  role: Role;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const carts = data.carts;
  const { handleDeleteCart, isDeleting, error } = useDeleteCart();
  function navigateToCartList(
    targetPage: number,
    pageSize = limit,
    customerId = userId,
    cartId = id,
  ) {
    const params = new URLSearchParams({ page: String(targetPage), limit: String(pageSize) });
    if (customerId) params.set('userId', String(customerId));
    if (cartId) params.set('id', String(cartId));
    start(() => router.push('/carts?' + params));
  }
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Покупательские корзины</h1>
          <p className="muted">Просмотр и управление содержимым корзин</p>
        </div>
        {role !== 'guest' && (
          <button onClick={() => router.push('/carts/new')}>+ Новая корзина</button>
        )}
      </div>
      <CartFilters
        options={options}
        id={id}
        userId={userId}
        onFilter={(customerId, cartId) => navigateToCartList(1, limit, customerId, cartId)}
      />{' '}
      {(pending || isDeleting) && (
        <p role="status" className="notice">
          {isDeleting ? 'Удаление…' : 'Обновляем данные…'}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <CartList
        hasFilters={!!id || !!userId}
        isDeleting={isDeleting}
        carts={carts}
        customers={[...customers, ...options]}
        role={role}
        onOpen={(id) => router.push(`/carts/${id}`)}
        onEdit={(id) => router.push(`/carts/${id}/edit`)}
        onDelete={(id) => {
          if (!isDeleting) void handleDeleteCart(id);
        }}
      />
      <div className="pagination">
        <span>Найдено: {data.total}</span>
        <div className="actions">
          <select
            aria-label="Размер страницы"
            value={limit}
            onChange={(e) => navigateToCartList(1, Number(e.target.value))}
          >
            {[10, 20, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <button
            aria-label="Предыдущая страница"
            className="secondary"
            disabled={page <= 1 || pending}
            onClick={() => navigateToCartList(page - 1)}
          >
            ←
          </button>
          <span>
            {page} / {Math.max(1, Math.ceil(data.total / limit))}
          </span>
          <button
            aria-label="Следующая страница"
            className="secondary"
            disabled={page * limit >= data.total || pending}
            onClick={() => navigateToCartList(page + 1)}
          >
            →
          </button>
        </div>
      </div>
      <p className="muted">
        DummyJSON имитирует сохранение. Изменения действуют до истечения демонстрационной сессии.
      </p>
    </>
  );
}
