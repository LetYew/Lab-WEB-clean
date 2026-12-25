import { product, customer } from '../shared/dto-validation';
import type { Product, Customer } from '../domain/cart';
async function search<T>(
  resource: string,
  guard: (value: unknown) => value is T,
  query: string,
  skip: number,
  signal: AbortSignal,
): Promise<T[]> {
  const response = await fetch(`/api/${resource}?q=${encodeURIComponent(query)}&skip=${skip}`, {
    signal,
  });
  if (!response.ok) throw new Error('Ошибка поиска');
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || !rows.every(guard)) throw new Error('Неверный ответ поиска');
  return rows;
}
export const searchProducts = (query: string, skip: number, signal: AbortSignal) =>
  search<Product>('products', product, query, skip, signal);
export const searchCustomers = (query: string, skip: number, signal: AbortSignal) =>
  search<Customer>('users', customer, query, skip, signal);
