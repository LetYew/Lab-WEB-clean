import { validate, type Cart, type CartInput, type Item } from '../domain/cart';
import { getOverlayPage } from './overlay-pagination';
import { CartFailure } from './result';
export interface Overlay {
  changes: Map<number, Cart>;
  deleted: Set<number>;
  nextId: number;
  expiresAt: number;
}

export interface CartRepository {
  list: (page: number, limit: number, userId?: number) => Promise<{ carts: Cart[]; total: number }>;
  find: (id: number) => Promise<Cart | undefined>;
  save: (id: number | undefined, input: CartInput) => Promise<Cart>;
  resolveItems: (input: CartInput) => Promise<Item[]>;
  remove: (id: number) => Promise<void>;
}
export interface CartSession {
  read: () => Promise<Overlay>;
  write: <T>(operation: (overlay: Overlay) => Promise<T>) => Promise<T>;
}
export function createCartService(repository: CartRepository, session: CartSession) {
  const { list, find } = repository;
  async function getEffectiveCart(id: number): Promise<Cart | undefined> {
    const overlay = await session.read();
    if (overlay.deleted.has(id)) return undefined;
    const changed = overlay.changes.get(id);
    if (changed) return changed;
    if (id < 0) return undefined;
    return find(id);
  }
  async function getEffectivePage(page: number, limit: number, userId?: number, id?: number) {
    const overlay = await session.read();
    if (id !== undefined) {
      const cart = await getEffectiveCart(id);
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
  async function saveEffectiveCart(id: number | undefined, input: CartInput): Promise<Cart> {
    const issue = validate(input);
    if (issue) throw new CartFailure('INVALID', issue);
    return session.write(async (overlay) => {
      if (
        (id === undefined || !overlay.changes.has(id)) &&
        overlay.changes.size + overlay.deleted.size >= 200
      )
        throw new CartFailure('CONFLICT', 'Лимит изменений сессии');
      if (id !== undefined && !(await getEffectiveCart(id)))
        throw new CartFailure('NOT_FOUND', 'Корзина не найдена');
      let cart: Cart;
      if (id !== undefined && id < 0) {
        const products = await repository.resolveItems(input);
        cart = { id, userId: input.userId, products };
      } else {
        cart = await repository.save(id, input);
        if (id === undefined) cart = { ...cart, id: overlay.nextId-- };
      }
      overlay.changes.set(cart.id, cart);
      return cart;
    });
  }
  async function deleteEffectiveCart(id: number) {
    return session.write(async (overlay) => {
      if (!(await getEffectiveCart(id))) throw new CartFailure('NOT_FOUND', 'Корзина не найдена');
      if (id > 0 && !overlay.changes.has(id) && overlay.deleted.size + overlay.changes.size >= 200)
        throw new CartFailure('CONFLICT', 'Лимит изменений сессии');
      if (id > 0) await repository.remove(id);
      overlay.changes.delete(id);
      if (id > 0) overlay.deleted.add(id);
    });
  }
  return { getEffectiveCart, getEffectivePage, saveEffectiveCart, deleteEffectiveCart };
}
