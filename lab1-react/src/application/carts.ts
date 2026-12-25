import { validate, type Cart, type Item } from '../domain/cart';
export function saveLocalCart(
  carts: Cart[],
  id: number | undefined,
  userId: number,
  products: Item[],
) {
  const issue = validate({
    userId,
    products: products.map((item) => ({ productId: item.id, quantity: item.quantity })),
  });
  if (issue) throw new Error(issue);
  if (id !== undefined && !carts.some((cart) => cart.id === id))
    throw new Error('Корзина не найдена');
  const nextId = id ?? carts.reduce((max, cart) => Math.max(max, cart.id), 0) + 1;
  if (!Number.isSafeInteger(nextId)) throw new Error('Невозможно присвоить номер');
  const next = { id: nextId, userId, products };
  return {
    id: nextId,
    carts:
      id === undefined ? [next, ...carts] : carts.map((cart) => (cart.id === id ? next : cart)),
  };
}
