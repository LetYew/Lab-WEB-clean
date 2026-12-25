import type { Cart } from '../domain/cart';

export interface OverlayChanges {
  readonly changes: ReadonlyMap<number, Cart>;
  readonly deleted: ReadonlySet<number>;
}

export interface CartPage {
  carts: Cart[];
  total: number;
}

interface OverlayPageOptions {
  page: number;
  limit: number;
  userId?: number;
  overlay: OverlayChanges;
  fetchPage: (page: number, limit: number, userId?: number) => Promise<CartPage>;
  getById: (id: number) => Promise<Cart | undefined>;
}

export async function getOverlayPage({
  page,
  limit,
  userId,
  overlay,
  fetchPage,
  getById,
}: OverlayPageOptions): Promise<CartPage & { page: number }> {
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError('Некорректные параметры пагинации');
  }

  const matches = (cart: Cart) => userId === undefined || cart.userId === userId;
  const changedCarts = [...overlay.changes.values()]
    .filter((cart) => !overlay.deleted.has(cart.id) && matches(cart))
    .sort((left, right) => left.id - right.id);
  const affectedRemoteIds = new Set(
    [
      ...overlay.deleted,
      ...[...overlay.changes.values()]
        .filter((cart) => cart.externalId !== undefined)
        .map((cart) => cart.id),
    ].filter((id) => id > 0),
  );
  const originalCarts = await Promise.all([...affectedRemoteIds].map(getById));
  const baseFirstPage = await fetchPage(1, limit, userId);
  const removedFromQuery = originalCarts.filter(
    (cart): cart is Cart => cart !== undefined && matches(cart),
  ).length;
  const total = Math.max(0, baseFirstPage.total - removedFromQuery + changedCarts.length);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(total / limit)));
  const start = (currentPage - 1) * limit;
  const result = changedCarts.slice(start, start + limit);
  const remoteStart = Math.max(0, start - changedCarts.length);
  const remaining = limit - result.length;

  if (remaining > 0) {
    const targetRemoteCount = remoteStart + remaining;
    const remotePages = Math.ceil(baseFirstPage.total / limit);
    const seenIds = new Set<number>();
    let remoteCount = 0;

    for (
      let remotePage = 1;
      remotePage <= remotePages && remoteCount < targetRemoteCount;
      remotePage++
    ) {
      const batch = remotePage === 1 ? baseFirstPage : await fetchPage(remotePage, limit, userId);
      for (const cart of batch.carts) {
        if (affectedRemoteIds.has(cart.id) || seenIds.has(cart.id)) continue;
        seenIds.add(cart.id);
        if (remoteCount++ >= remoteStart && result.length < limit) result.push(cart);
        if (remoteCount >= targetRemoteCount) break;
      }
    }
  }

  return { carts: result, total, page: currentPage };
}
