// @vitest-environment node
import { it, vi, expect, beforeEach, afterEach } from 'vitest';
import {
  saveEffectiveCart,
  getEffectiveCart,
  deleteEffectiveCart,
  getEffectivePage,
} from './cart-service';
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (key: string) => ({ value: jar.get(key) }),
    set: (key: string, value: string) => jar.set(key, value),
  }),
}));
const product = { id: 1, title: 'Book', price: 4, discountPercentage: 5 };
const cart = { id: 1, userId: 1, products: [{ ...product, quantity: 2 }] };
const input = { userId: 1, products: [{ productId: 1, quantity: 2 }] };
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const path = new URL(url).pathname;
  if (path === '/users/1') return Response.json({ id: 1, firstName: 'A', lastName: 'B' });
  if (path === '/products/1') return Response.json(product);
  if (path === '/carts') return Response.json({ carts: [cart], total: 1 });
  if (path === '/carts/1' || init?.method === 'POST') return Response.json(cart);
  return new Response(null, { status: 404 });
});
beforeEach(() => {
  jar.clear();
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});
it('allocates unique local ids and fills pages', async () => {
  await saveEffectiveCart(undefined, input);
  await saveEffectiveCart(undefined, input);
  expect((await getEffectivePage(1, 10)).carts.map((c) => c.id)).toEqual([-2, -1, 1]);
});
it('edits locally without another POST', async () => {
  await saveEffectiveCart(undefined, input);
  await saveEffectiveCart(-1, input);
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
});
it('isolates cookie sessions', async () => {
  await saveEffectiveCart(undefined, input);
  jar.clear();
  expect(await getEffectiveCart(-1)).toBeUndefined();
});
it('deletes local items', async () => {
  await saveEffectiveCart(undefined, input);
  await deleteEffectiveCart(-1);
  expect(await getEffectiveCart(-1)).toBeUndefined();
});
it('hides remote deletions', async () => {
  await deleteEffectiveCart(1);
  expect(await getEffectiveCart(1)).toBeUndefined();
});
it('updates remote items', async () => {
  expect(await saveEffectiveCart(1, input)).toEqual(cart);
});
it('keeps a failed mutation out of overlay', async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json(cart))
    .mockResolvedValueOnce(new Response(null, { status: 500 }));
  await expect(deleteEffectiveCart(1)).rejects.toThrow();
  expect(await getEffectiveCart(1)).toEqual(cart);
});
it('returns missing only for 404', async () => expect(await getEffectiveCart(45)).toBeUndefined());
it('clamps a page without changes', async () =>
  expect((await getEffectivePage(7, 10)).page).toBe(1));
it('rejects overlapping changes in one session', async () => {
  await saveEffectiveCart(undefined, input);
  const results = await Promise.allSettled([deleteEffectiveCart(-1), deleteEffectiveCart(-1)]);
  expect(results.filter((entry) => entry.status === 'rejected')).toHaveLength(1);
});
