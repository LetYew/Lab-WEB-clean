import 'server-only';
import { normalizePayload } from './normalize';
import { isApiPayload } from './dto-validation';
import type { Cart, Customer, Product, CartInput } from '../domain/cart';
import { validate } from '../domain/cart';
export type ApiErrorCode =
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'UPSTREAM_ERROR';
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status?: number,
  ) {
    super(code === 'NOT_FOUND' ? 'Запись не найдена' : 'Не удалось получить данные сервиса');
  }
}
const base = 'https://dummyjson.com';
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(base + path, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(12000),
      ...(init?.method ? { cache: 'no-store' } : { next: { revalidate: 60, tags: ['dummyjson'] } }),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError('TIMEOUT');
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError('NETWORK_ERROR');
  }
  if (!response.ok) {
    throw new ApiError(response.status === 404 ? 'NOT_FOUND' : 'UPSTREAM_ERROR', response.status);
  }
  let payload: unknown;
  try {
    payload = normalizePayload(path, await response.json());
  } catch {
    throw new ApiError('INVALID_RESPONSE', response.status);
  }
  if (!isApiPayload(path, payload)) throw new ApiError('INVALID_RESPONSE', response.status);
  // DummyJSON returns a full user profile. Only expose display fields to clients.
  if (path.startsWith('/users') && payload && typeof payload === 'object') {
    const display = ({ id, firstName, lastName }: Customer) => ({ id, firstName, lastName });
    if ('users' in payload && Array.isArray(payload.users))
      return { users: payload.users.map(display) } as T;
    return display(payload as Customer) as T;
  }
  return payload as T;
}
export async function list(page: number, limit: number, userId?: number) {
  return request<{
    carts: Cart[];
    total: number;
  }>(`/carts${userId ? `/user/${userId}` : ''}?limit=${limit}&skip=${(page - 1) * limit}`);
}
export const getCart = (id: number) => request<Cart>(`/carts/${id}`);
export const getCustomer = (id: number) => request<Customer>(`/users/${id}`);
export const getProduct = (id: number) => request<Product>(`/products/${id}`);
export async function findProducts(query: string, skip = 0) {
  return (
    await request<{
      products: Product[];
    }>(`/products/search?q=${encodeURIComponent(query)}&limit=20&skip=${skip}`)
  ).products;
}
export async function findCustomers(query: string, skip = 0) {
  return (
    await request<{
      users: Customer[];
    }>(`/users/search?q=${encodeURIComponent(query)}&limit=20&skip=${skip}`)
  ).users;
}
export async function mutate(id: number | undefined, input: CartInput) {
  const issue = validate(input);
  if (issue) throw new Error(issue);
  const products = await resolveItems(input);
  const response = await request<Cart>(id ? `/carts/${id}` : '/carts/add', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: input.userId,
      products: input.products.map((item) => ({ id: item.productId, quantity: item.quantity })),
      merge: false,
    }),
  });
  return { id: response.id, userId: input.userId, products };
}
export async function resolveItems(input: CartInput) {
  await getCustomer(input.userId);
  const products = await Promise.all(
    input.products.map(async (item) => ({
      ...(await getProduct(item.productId)),
      quantity: item.quantity,
    })),
  );
  return products;
}
