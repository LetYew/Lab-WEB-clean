import { matchCustomers, catalog } from '../domain/catalog';
import 'server-only';
import { normalizePayload } from './normalize';
import { parsePayload } from './dto-validation';
import type { Cart, Customer, Product, CartInput } from '../domain/cart';
import { validate } from '../domain/cart';
export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'UPSTREAM_ERROR';
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status?: number,
    readonly resource?: string,
    options?: ErrorOptions,
  ) {
    super(
      code === 'NOT_FOUND' ? 'Запись не найдена' : 'Не удалось получить данные сервиса',
      options,
    );
    this.name = 'ApiError';
  }
}
const base = 'https://dummyjson.com';
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(base + path, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(12000),
      ...(init?.method
        ? { cache: 'no-store' }
        : { next: { revalidate: 60, tags: ['dummyjson'] } }),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError('TIMEOUT', undefined, path, { cause: error });
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError('NETWORK_ERROR', undefined, path, { cause: error });
  }
  if (!response.ok) {
    throw new ApiError(
      response.status === 404 ? 'NOT_FOUND' : 'UPSTREAM_ERROR',
      response.status,
      path,
    );
  }
  let payload: unknown;
  try {
    payload = normalizePayload(path, await response.json());
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    if (error instanceof DOMException && error.name === 'TimeoutError')
      throw new ApiError('TIMEOUT', response.status, path, { cause: error });
    throw new ApiError('INVALID_RESPONSE', response.status, path, {
      cause: error,
    });
  }
  const data = parsePayload(path, payload);
  if (!data) throw new ApiError('INVALID_RESPONSE', response.status, path);
  return data as T;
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
  const { users } = await request<{ users: Customer[] }>(
    '/users?limit=0&select=id,firstName,lastName',
  );
  return matchCustomers(users, query, skip);
}
export async function getCatalog(params: URLSearchParams) {
  const { products } = await request<{ products: Product[] }>(
    '/products?limit=0&select=id,title,category,price,thumbnail,discountPercentage',
  );
  return catalog(products, params);
}
export async function mutate(id: number | undefined, input: CartInput) {
  const issue = validate(input);
  if (issue) throw new ApiError('INVALID_INPUT', undefined, undefined, { cause: issue });
  const products = await resolveItems(input);
  const response = await request<Cart>(id ? `/carts/${id}` : '/carts/add', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: input.userId,
      products: input.products.map((item) => ({
        id: item.productId,
        quantity: item.quantity,
      })),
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
