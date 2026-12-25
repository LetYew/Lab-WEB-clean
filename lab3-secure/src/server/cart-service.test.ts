// @vitest-environment node
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it, vi, expect, beforeEach, afterEach } from 'vitest';
import {
  saveEffectiveCart,
  getEffectiveCart,
  deleteEffectiveCart,
  getEffectivePage,
} from './cart-service';
const admin = { role: 'admin' } as const;
const buyer = { role: 'user', customerId: 1 } as const;
const other = { role: 'user', customerId: 2 } as const;
const product = { id: 1, title: 'Book', price: 4, discountPercentage: 5 };
const cart = { id: 1, userId: 1, products: [{ ...product, quantity: 2 }] };
const input = { userId: 1, products: [{ productId: 1, quantity: 2 }] };
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const path = new URL(url).pathname;
  if (path === '/users/1') return Response.json({ id: 1, firstName: 'A', lastName: 'B' });
  if (path === '/users/2') return Response.json({ id: 2, firstName: 'C', lastName: 'D' });
  if (path === '/carts/user/2') return Response.json({ carts: [], total: 0 });
  if (path === '/products/1') return Response.json(product);
  if (path === '/carts' || path === '/carts/user/1')
    return Response.json({ carts: [cart], total: 1 });
  if (path === '/carts/1' || init?.method === 'POST') return Response.json(cart);
  return new Response(null, { status: 404 });
});
beforeEach(() => {
  vi.stubEnv('CART_DB_PATH', join(tmpdir(), randomUUID()));
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  if (process.env.CART_DB_PATH) rmSync(process.env.CART_DB_PATH, { force: true});
  vi.unstubAllEnvs();
});
it('allocates unique local ids and fills pages', async () => {
  await saveEffectiveCart(admin, undefined, input);
  await saveEffectiveCart(admin, undefined, input);
  expect((await getEffectivePage(admin, 1, 10)).carts.map((c) => c.id)).toEqual([2, 4, 1]);
});
it('edits locally without another POST', async () => {
  await saveEffectiveCart(admin, undefined, input);
  await saveEffectiveCart(admin, 2, input, 1);
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
});
it('shares changes across sessions', async () => {
  await saveEffectiveCart(admin, undefined, input);
  expect(await getEffectiveCart(buyer, 2)).toMatchObject({ userId: 1 });
});
it('deletes local items', async () => {
  await saveEffectiveCart(admin, undefined, input);
  await deleteEffectiveCart(admin, 2, 1);
  expect(await getEffectiveCart(admin, 2)).toBeUndefined();
});
it('hides remote deletions', async () => {
  await deleteEffectiveCart(admin, 1);
  expect(await getEffectiveCart(admin, 1)).toBeUndefined();
});
it('updates remote items', async () => {
  expect(await saveEffectiveCart(admin, 1, input)).toMatchObject(cart);
});
it('keeps a failed mutation out of overlay', async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json(cart))
    .mockResolvedValueOnce(new Response(null, { status: 500 }));
  await expect(deleteEffectiveCart(admin, 1)).rejects.toThrow();
  expect(await getEffectiveCart(admin, 1)).toMatchObject(cart);
});
it('returns missing only for 404', async () =>
  expect(await getEffectiveCart(admin, 45)).toBeUndefined());
it('clamps a page without changes', async () =>
  expect((await getEffectivePage(admin, 7, 10)).page).toBe(1));
it('rejects overlapping changes in one session', async () => {
  await saveEffectiveCart(admin, undefined, input);
  const results = await Promise.allSettled([
    deleteEffectiveCart(admin, 2, 1),
    deleteEffectiveCart(admin, 2, 1),
  ]);
  expect(results.filter((entry) => entry.status === 'rejected')).toHaveLength(1);
});

it('filters the buyer list and denies foreign filters', async () => {
  expect((await getEffectivePage(buyer, 1, 10)).carts).toEqual([{ ...cart, externalId: 1 }]);
  await expect(getEffectivePage(other, 1, 10, 1)).rejects.toMatchObject({
    code: 'FORBIDDEN',
  });
});
it.each([1, 2])(
  'denies foreign reads, edits and deletion for %i without writes',
  async (id) => {
    await saveEffectiveCart(buyer, undefined, input);
    fetchMock.mockClear();
    await expect(getEffectiveCart(other, id)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(saveEffectiveCart(other, id, { ...input, userId: 2 })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(deleteEffectiveCart(other, id)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(fetchMock.mock.calls.some(([, init]) => init?.method)).toBe(false);
    expect(await getEffectiveCart(admin, id)).toMatchObject({ userId: 1 });
  },
);
it('rejects stale saves and transfers and allows own deletion', async () => {
  await saveEffectiveCart(buyer, undefined, input);
  await saveEffectiveCart(admin, 2, input, 1);
  await expect(saveEffectiveCart(buyer, 2, input, 1)).rejects.toMatchObject({
    code: 'CONFLICT',
  });
  await expect(saveEffectiveCart(buyer, 2, { ...input, userId: 2 }, 2)).rejects.toMatchObject({
    code: 'FORBIDDEN',
  });
  await deleteEffectiveCart(buyer, 2, 2);
  expect(await getEffectiveCart(admin, 2)).toBeUndefined();
});

it('uses current ownership after operator transfer and hides operator deletions', async () => {
  await saveEffectiveCart(admin, 1, { ...input, userId: 2 });
  expect((await getEffectivePage(buyer, 1, 10)).total).toBe(0);
  expect((await getEffectivePage(other, 1, 10)).carts).toMatchObject([{ id: 1, userId: 2 }]);
  await expect(deleteEffectiveCart(buyer, 1, 1)).rejects.toMatchObject({
    code: 'FORBIDDEN',
  });
  await deleteEffectiveCart(admin, 1, 1);
  expect(await getEffectiveCart(other, 1)).toBeUndefined();
  expect((await getEffectivePage(buyer, 1, 10)).total).toBe(0);
});

import { DatabaseSync } from 'node:sqlite';
import { getOverlay } from './overlay';
it('migrates v1 once, preserving ownership, versions, lines and deleted originals', async () => {
  const db = new DatabaseSync(String(process.env.CART_DB_PATH));
  const local = { ...cart, id: -8, userId: 2, version: 6 };
  const remote = { ...cart, id: 2, version: 7 };
  db.exec(
    'CREATE TABLE shop(id INTEGER PRIMARY KEY, revision INTEGER,state TEXT);PRAGMA user_version=1',
  );
  db.prepare('INSERT INTO shop VALUES(1,9,?)').run(
    JSON.stringify([
      [
        [-8, local],
        [2, remote],
      ],
      [4],
      -9,
    ]),
  );
  db.close();
  const snapshot = await getOverlay();
  expect(snapshot.changes.get(2)).toEqual({ ...local, id: 2 });
  expect(snapshot.changes.get(3)).toEqual({ ...remote, id: 3, externalId: 2 });
  expect(snapshot.deleted).toEqual(new Set([7]));
  expect(await getOverlay()).toEqual(snapshot);
  expect((await getEffectivePage(other, 1, 10, 2, 2)).carts).toEqual([{ ...local, id: 2 }]);
  expect((await saveEffectiveCart(admin, undefined, input)).id).toBe(4);
  await saveEffectiveCart(admin, 2, input, 6);
  await deleteEffectiveCart(buyer, 2, 7);
  expect(await getEffectiveCart(admin, 2)).toBeUndefined();
});
it('allocates distinct persistent ids for concurrent creations', async () => {
  const created = await Promise.all(
    Array.from({ length: 12 }, () => saveEffectiveCart(buyer, undefined, input)),
  );
  expect(created.map((row) => row.id).sort((x, y) => x - y)).toEqual(
    Array.from({ length: 12 }, (_, index) => 2 * (index + 1)),
  );
  expect((await getEffectivePage(admin, 2, 10)).carts.map((row) => row.id)).toEqual([
    22, 24, 1,
  ]);
  expect((await getOverlay()).changes.size).toBe(12);
});

it('classifies missing product and customer as invalid input', async () => {
  await expect(
    saveEffectiveCart(admin, undefined, { ...input, userId: 99 }),
  ).rejects.toMatchObject({ code: 'INVALID' });
  await expect(
    saveEffectiveCart(admin, undefined, {
      ...input,
      products: [{ productId: 99, quantity: 1 }],
    }),
  ).rejects.toMatchObject({ code: 'INVALID' });
});
it('treats a remote DELETE 404 after lookup as success without converting the id twice', async () => {
  fetchMock.mockImplementationOnce(async () => Response.json({ ...cart, id: 3 }));
  fetchMock.mockImplementationOnce(async () => new Response(null, { status: 404 }));
  await deleteEffectiveCart(admin, 5);
  expect(fetchMock).toHaveBeenLastCalledWith(
    'https://dummyjson.com/carts/3',
    expect.objectContaining({ method: 'DELETE' }),
  );
  expect(await getEffectiveCart(admin, 5)).toBeUndefined();
});
it('does not persist changes when the remote update fails', async () => {
  fetchMock.mockImplementationOnce(async () => Response.json(cart));
  fetchMock.mockImplementationOnce(async () =>
    Response.json({ id: 1, firstName: 'A', lastName: 'B' }),
  );
  fetchMock.mockImplementationOnce(async () => Response.json(product));
  fetchMock.mockImplementationOnce(async () => new Response(null, { status: 404 }));
  await expect(saveEffectiveCart(admin, 1, input)).rejects.toMatchObject({
    code: 'NOT_FOUND',
  });
  expect((await getOverlay()).changes.size).toBe(0);
});
