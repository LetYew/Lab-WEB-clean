// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Cart } from '../domain/cart';
import { getOverlayPage } from '../application/overlay-pagination';

const makeCart = (id: number, userId = (id % 2) + 1): Cart => ({
  id,
  externalId: id === 14 ? undefined : id,
  userId,
  products: [{ id: 1, title: 'Product', price: 1, discountPercentage: 0, quantity: 1 }],
});

const remoteCarts = Array.from({ length: 13 }, (_, index) => makeCart(index + 1));
const changedCarts = new Map<number, Cart>([
  [2, makeCart(2, 2)],
  [5, makeCart(5, 1)],
  [14, makeCart(14, 2)],
]);
const deletedCarts = new Set([3]);
const overlay = { changes: changedCarts, deleted: deletedCarts };

function referencePage(page: number, limit: number, userId?: number) {
  const affected = new Set([...changedCarts.keys(), ...deletedCarts]);
  const changed = [...changedCarts.values()]
    .filter(
      (cart) => !deletedCarts.has(cart.id) && (userId === undefined || cart.userId === userId),
    )
    .sort((left, right) => left.id - right.id);
  const unchanged = remoteCarts.filter(
    (cart) => !affected.has(cart.id) && (userId === undefined || cart.userId === userId),
  );
  const rows = [...changed, ...unchanged];
  const pageCount = Math.max(1, Math.ceil(rows.length / limit));
  const currentPage = Math.min(page, pageCount);
  return {
    carts: rows.slice((currentPage - 1) * limit, currentPage * limit),
    total: rows.length,
    page: currentPage,
  };
}

async function getPage(page: number, limit: number, userId?: number) {
  return getOverlayPage({
    page,
    limit,
    userId,
    overlay,
    fetchPage: async (requestedPage, requestedLimit, requestedUserId) => {
      const filtered = remoteCarts.filter(
        (cart) => requestedUserId === undefined || cart.userId === requestedUserId,
      );
      return {
        carts: filtered.slice((requestedPage - 1) * requestedLimit, requestedPage * requestedLimit),
        total: filtered.length,
      };
    },
    getById: async (id) => remoteCarts.find((cart) => cart.id === id),
  });
}

describe('overlay pagination', () => {
  it('matches an independent full-data oracle for each page and customer filter', async () => {
    for (const userId of [undefined, 1, 2]) {
      const total = referencePage(1, 4, userId).total;
      const pages = Math.ceil(total / 4);
      for (let page = 1; page <= pages; page++) {
        const actual = await getPage(page, 4, userId);
        const expected = referencePage(page, 4, userId);
        expect(actual.carts.map((cart) => cart.id)).toEqual(expected.carts.map((cart) => cart.id));
        expect(actual.total).toBe(expected.total);
        expect(actual.page).toBe(expected.page);
      }
    }
  });

  it('clamps a request beyond the last page after deletion', async () => {
    const actual = await getPage(99, 4);
    expect(actual.page).toBe(4);
    expect(actual.carts).toHaveLength(1);
    expect(actual.total).toBe(13);
  });

  it('moves an updated cart into and out of customer-filtered results', async () => {
    const matchingUser = await getPage(1, 4, 2);
    const otherUser = await getPage(1, 4, 1);
    expect(matchingUser.carts.some((cart) => cart.id === 2)).toBe(true);
    expect(otherUser.carts.some((cart) => cart.id === 2)).toBe(false);
    expect(otherUser.carts.some((cart) => cart.id === 5)).toBe(true);
    expect(matchingUser.carts.some((cart) => cart.id === 5)).toBe(false);
  });

  it('never returns duplicate IDs across fetched batches', async () => {
    const actual = await getOverlayPage({
      page: 2,
      limit: 3,
      overlay,
      fetchPage: async (page, limit) => ({
        carts:
          page === 1
            ? remoteCarts.slice(0, limit)
            : [makeCart(3), ...remoteCarts.slice((page - 1) * limit, page * limit)],
        total: remoteCarts.length,
      }),
      getById: async (id) => remoteCarts.find((cart) => cart.id === id),
    });
    expect(new Set(actual.carts.map((cart) => cart.id)).size).toBe(actual.carts.length);
  });

  it('rejects invalid page inputs', async () => {
    await expect(getPage(0, 4)).rejects.toThrow(RangeError);
    await expect(getPage(1.5, 4)).rejects.toThrow(RangeError);
    await expect(getPage(1, 0)).rejects.toThrow(RangeError);
  });
});
