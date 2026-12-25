import { CustomerCombobox } from './CustomerCombobox';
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
  onFilter: (customer: number, id: number) => void;
}) {
  const [query, setQuery] = useState(String(id ?? ''));
  const [customer, setCustomer] = useState(userId ?? 0);
  return (
    <form
      className="filters"
      onSubmit={(e) => {
        e.preventDefault();
        onFilter(customer, Number(query));
      }}
    >
      <input
        aria-label="Номер корзины"
        pattern="[1-9][0-9]*"
        placeholder="Номер корзины"
        inputMode="numeric"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <CustomerCombobox
        customers={options}
        searchCustomers={searchCustomers}
        customerId={customer}
        onChange={setCustomer}
      />
      <button>Найти</button>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          setQuery('');
          setCustomer(0);
          onFilter(0, 0);
        }}
      >
        Сбросить
      </button>
    </form>
  );
}
