import { useSearch } from './useSearch';
import { searchCustomers } from './search';
import { useState } from 'react';
import type { Customer } from '../domain/cart';
export function CartFilters({
  options,
  userId,
  id,
  onFilter,
}: {
  options: Customer[];
  userId?: number;
  id?: number;
  onFilter: (customerId: number, cartId: number) => void;
}) {
  const [query, setQuery] = useState(String(id ?? ''));
  const filter = useSearch(options, searchCustomers);
  const selected = options.find((option) => option.id === userId);
  const customerOptions =
    selected && !filter.results.some((option) => option.id === selected.id)
      ? [selected, ...filter.results]
      : filter.results;
  return (
    <form
      className="filters"
      onSubmit={(e) => {
        e.preventDefault();
        onFilter(userId ?? 0, Number(query.replace('#', '')) || 0);
      }}
    >
      <input
        aria-label="Номер корзины"
        pattern="#?-?[1-9][0-9]*"
        title="Введите целый ненулевой номер корзины"
        placeholder="Номер корзины"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button type="submit" className="secondary">
        Найти
      </button>
      <input
        aria-label="Поиск покупателя"
        placeholder="Имя покупателя"
        value={filter.query}
        onChange={(e) => filter.handleQuery(e.target.value)}
      />
      {filter.feedback}
      <select
        aria-label="Покупатель"
        value={userId ?? 0}
        onChange={(e) => onFilter(Number(e.target.value), id ?? 0)}
      >
        <option value={0}>Все покупатели</option>
        {customerOptions.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.firstName} {customer.lastName}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          setQuery('');
          filter.handleQuery('');
          onFilter(0, 0);
        }}
      >
        Сбросить
      </button>
    </form>
  );
}
