import { externalNumber } from '../domain/identity';
type Actor = { role: 'admin' } | { role: 'user'; customerId: number };
import { validate, type Cart, type CartInput, type Item } from '../domain/cart';
import { getOverlayPage } from './overlay-pagination';
import { CartFailure } from './result';
export interface Overlay {
  changes: Map<number, Cart>;
  deleted: Set<number>;
  nextId: number;
}

export interface CartRepository {
  list: (page: number, limit: number, userId?: number) => Promise<{ carts: Cart[]; total: number }>;
  find: (id: number) => Promise<Cart | undefined>;
  save: (id: number | undefined, input: CartInput) => Promise<Cart>;
  resolveItems: (input: CartInput) => Promise<Item[]>;
  remove: (id: number) => Promise<void>;
}
export interface CartStore {
  insert: (cart: Cart) => Promise<Cart>;
  read: () => Promise<Overlay>;
  write: <T>(operation: (overlay: Overlay) => Promise<T>) => Promise<T>;
}
export function createCartService(repository: CartRepository, store: CartStore) {
  const { find } = repository;
  async function list(page: number, limit: number, userId?: number) {
    const data = await repository.list(page, limit, userId);
    if (userId && data.carts.some((cart) => cart.userId !== userId))
      throw new CartFailure('FORBIDDEN', 'Неверный владелец');
    return data;
  }
  async function getEffectiveCart(
    actor: Actor,
    id: number,
    snapshot?: Overlay,
  ): Promise<Cart | undefined> {
    const overlay = snapshot ?? (await store.read());
    if (overlay.deleted.has(id)) return undefined;
    const cart = overlay.changes.get(id) ?? (id > 0 ? await find(id) : undefined);
    if (cart && (cart.id !== id || (actor.role === 'user' && cart.userId !== actor.customerId)))
      throw new CartFailure('FORBIDDEN', 'Нет доступа к корзине');
    return cart;
  }
  async function getEffectivePage(
    actor: Actor,
    page: number,
    limit: number,
    userId?: number,
    id?: number,
  ) {
    if (actor.role === 'user') {
      if (userId !== undefined && userId !== actor.customerId)
        throw new CartFailure('FORBIDDEN', 'Нет доступа к корзинам покупателя');
      userId = actor.customerId;
    }
    const overlay = await store.read();
    if (id !== undefined) {
      const cart = await getEffectiveCart(actor, id, overlay);
      const carts = cart && (!userId || cart.userId === userId) ? [cart] : [];
      return { carts, total: carts.length, page: 1 };
    }
    if (!overlay.changes.size && !overlay.deleted.size) {
      const data = await list(
        page > Math.floor(Number.MAX_SAFE_INTEGER / limit) ? 1 : page,
        limit,
        userId,
      );
      const current = Math.min(page, Math.max(1, Math.ceil(data.total / limit)));
      return { ...(current === page ? data : await list(current, limit, userId)), page: current };
    }
    return getOverlayPage({
      page,
      limit,
      userId,
      overlay,
      fetchPage: list,
      getById: find,
    });
  }
  async function checkVersion(actor: Actor, id: number, version: number, overlay: Overlay) {
    const cart = await getEffectiveCart(actor, id, overlay);
    if (!cart) throw new CartFailure('NOT_FOUND', 'Корзина не найдена');
    if ((cart.version ?? 0) !== version)
      throw new CartFailure('CONFLICT', 'Корзина изменилась. Обновите страницу');
  }
  async function saveEffectiveCart(
    actor: Actor,
    id: number | undefined,
    input: CartInput,
    version = 0,
  ): Promise<Cart> {
    if (actor.role === 'user' && actor.customerId !== input.userId)
      throw new CartFailure('FORBIDDEN', 'Нельзя менять владельца');
    const issue = validate(input);
    if (issue) throw new CartFailure('INVALID', issue);
    if (id === undefined) return store.insert(await repository.save(undefined, input));
    return store.write(async (overlay) => {
      await checkVersion(actor, id, version, overlay);
      const externalId = externalNumber(id);
      const products = externalId
        ? (await repository.save(externalId, input)).products
        : await repository.resolveItems(input);
      const cart = { id, externalId, userId: input.userId, products, version: version + 1 };
      overlay.changes.set(cart.id, cart);
      return cart;
    });
  }
  async function deleteEffectiveCart(actor: Actor, id: number, version = 0) {
    return store.write(async (overlay) => {
      await checkVersion(actor, id, version, overlay);
      const externalId = externalNumber(id);
      if (externalId) await repository.remove(externalId);
      overlay.changes.delete(id);
      if (externalId) overlay.deleted.add(id);
    });
  }
  return { getEffectiveCart, getEffectivePage, saveEffectiveCart, deleteEffectiveCart };
}
