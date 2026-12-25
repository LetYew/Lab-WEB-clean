'use client';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import type { Product } from '../domain/cart';
import { catalog } from '../domain/catalog';
import { calculateItemDiscountedTotal } from '../domain/cart.calculations';
import { formatCurrency } from '../shared/formatCurrency';

type Props = { onAdd?: (row: Product) => void; products?: Product[] };
function Rows({ products, onAdd }: Props) {
  return (
    <div className="table-wrap">
      <table className="products">
        <thead>
          <tr>
            {[
              'ID',
              'Фото',
              'Наименование',
              'Категория',
              'Цена',
              'Скидка',
              'Со скидкой',
              ...(onAdd ? ['Действие'] : []),
            ].map((name, index) => (
              <th key={name} className={index >= 4 ? 'money' : ''}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products?.map((row) => (
            <tr key={row.id}>
              <td data-label="ID">{row.id}</td>
              <td>
                {row.thumbnail && (
                  <Image
                    unoptimized
                    loading="lazy"
                    alt=""
                    width="52"
                    height="52"
                    src={row.thumbnail}
                  />
                )}
              </td>
              <td>
                <strong>{row.title}</strong>
              </td>
              <td data-label="Категория">{row.category}</td>
              <td className="money" data-label="Цена">
                {formatCurrency(Math.round(row.price * 100))}
              </td>
              <td className="money" data-label="Скидка">
                {row.discountPercentage}%
              </td>
              <td className="money" data-label="Со скидкой">
                <strong>
                  {formatCurrency(calculateItemDiscountedTotal({ ...row, quantity: 1 }))}
                </strong>
              </td>
              {onAdd && (
                <td className="money">
                  <button type="button" onClick={() => onAdd(row)}>
                    Добавить
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function ProductTable({ products, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [ready, setReady] = useState(!!products || !!onAdd);
  const [result, setResult] = useState(() =>
    products?.length ? catalog(products, new URLSearchParams()) : undefined,
  );
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const params = new URLSearchParams(query);
  useEffect(() => {
    if (onAdd) return;
    function sync() {
      setQuery(location.search.slice(1));
      setReady(true);
    }
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [onAdd]);
  useEffect(() => {
    if (!ready) return;
    if (products?.length) {
      setResult(catalog(products, new URLSearchParams(query)));
      return;
    }
    const controller = new AbortController();
    setError(false);
    setResult(undefined);
    async function load() {
      try {
        const response = await fetch('/api/products?catalog=1&' + query, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data: ReturnType<typeof catalog> = await response.json();
        if (!controller.signal.aborted) setResult(data);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [query, ready, products, retry]);
  function change(values: Record<string, string>, reset = false) {
    const next = new URLSearchParams(reset ? '' : query);
    next.delete('page');
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setQuery(next.toString());
    if (!onAdd) history.pushState(null, '', next.size ? '/?' + next : '/');
  }
  const [draft, setDraft] = useState('');
  const term = params.get('q') ?? '';
  useEffect(() => setDraft(term), [term]);
  return (
    <>
      <div className="filters catalog">
        <input
          aria-label="Поиск товара"
          placeholder="Название или ID товара"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              change({ q: draft });
            }
          }}
        />
        <select
          aria-label="Категория"
          value={params.get('category') ?? ''}
          onChange={(e) => change({ category: e.target.value, q: draft })}
        >
          <option value="">Все категории</option>
          {result?.categories.map((name) => <option key={name}>{name}</option>)}
        </select>
        <select
          aria-label="Сортировка"
          value={params.get('sort') ?? ''}
          onChange={(e) => change({ sort: e.target.value, q: draft })}
        >
          <option value="">По умолчанию</option>
          <option value="title">Название А–Я</option>
          <option value="titleDesc">Название Я–А</option>
          <option value="price">Сначала дешевле</option>
          <option value="priceDesc">Сначала дороже</option>
        </select>
        <button type="button" onClick={() => change({ q: draft })}>
          Найти
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setDraft('');
            change({}, true);
          }}
        >
          Сбросить
        </button>
      </div>
      {error ? (
        <div role="alert" className="error">
          Не удалось загрузить товары.{' '}
          <button type="button" className="secondary" onClick={() => setRetry(retry + 1)}>
            Повторить
          </button>
        </div>
      ) : !result ? (
        <div role="status" className="skeleton">
          Загрузка товаров…
        </div>
      ) : (
        <>
          <p className="muted" role="status">
            Найдено товаров: {result.total}
          </p>
          {result.total ? (
            <Rows products={result.products} onAdd={onAdd} />
          ) : (
            <p className="empty">Товары не найдены</p>
          )}
          <div className="pagination">
            <select
              aria-label="Товаров на странице"
              value={result.limit}
              onChange={(e) => change({ limit: e.target.value })}
            >
              {[10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n} на странице
                </option>
              ))}
            </select>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                aria-label="Предыдущая страница"
                disabled={result.page === 1}
                onClick={() => change({ page: String(result.page - 1) })}
              >
                ←
              </button>
              {result.page} / {result.pages}
              <button
                type="button"
                className="secondary"
                aria-label="Следующая страница"
                disabled={result.page === result.pages}
                onClick={() => change({ page: String(result.page + 1) })}
              >
                →
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
