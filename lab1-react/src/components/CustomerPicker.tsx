import { useState } from 'react';
import type { Customer } from '../domain/cart';
import { useSearch, type Search } from './useSearch';
export function CustomerPicker({
  customers,
  searchCustomers,
  customerId,
  onChange,
  error,
}: {
  customers: Customer[];
  searchCustomers?: Search<Customer>;
  customerId: number;
  onChange: (id: number) => void;
  error?: string;
}) {
  const customerSearch = useSearch(customers, searchCustomers);
  const [selected, setSelected] = useState(() =>
    customers.find((customer) => customer.id === customerId),
  );
  const options = customerSearch.results;
  const visible =
    selected && !options.some((customer) => customer.id === selected.id)
      ? [selected, ...options]
      : options;
  return (
    <>
      <h2>Покупатель</h2>
      {searchCustomers && (
        <>
          <label>
            Поиск покупателя
            <input
              value={customerSearch.query}
              onChange={(e) => customerSearch.handleQuery(e.target.value)}
            />
          </label>
          {customerSearch.feedback}
        </>
      )}

      <label>
        Покупатель
        <select
          value={customerId}
          aria-invalid={!!error}
          aria-describedby={error ? 'customer-error' : undefined}
          onChange={(event) => {
            const id = Number(event.target.value);
            setSelected(visible.find((customer) => customer.id === id));
            onChange(id);
          }}
        >
          <option value={0}>Выберите покупателя</option>
          {visible.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.firstName} {customer.lastName}
            </option>
          ))}
          {customerId > 0 && !visible.some((customer) => customer.id === customerId) && (
            <option value={customerId}>Покупатель #{customerId}</option>
          )}
        </select>
      </label>
      {error && (
        <p role="alert" id="customer-error" className="error">
          {error}
        </p>
      )}
    </>
  );
}
