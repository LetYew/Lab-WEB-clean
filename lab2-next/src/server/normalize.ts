function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
// DummyJSON carts 7 and 38 repeat a product. Merge only equivalent lines before validating the cart.
function normalizeCart(value: unknown): unknown {
  if (!record(value) || !Array.isArray(value.products)) return value;
  const products = new Map<number, Record<string, unknown>>();
  for (const item of value.products) {
    if (
      !record(item) ||
      typeof item.id !== 'number' ||
      typeof item.quantity !== 'number' ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1
    )
      return undefined;
    const previous = products.get(item.id);
    if (!previous) {
      products.set(item.id, { ...item });
      continue;
    }
    if (
      previous.price !== item.price ||
      previous.title !== item.title ||
      previous.discountPercentage !== item.discountPercentage ||
      previous.thumbnail !== item.thumbnail
    )
      return undefined;
    const quantity = Number(previous.quantity) + item.quantity;
    if (quantity > 999) return undefined;
    previous.quantity = quantity;
  }
  return { id: value.id, userId: value.userId, products: Array.from(products.values()) };
}
export function normalizePayload(path: string, value: unknown): unknown {
  if (!path.startsWith('/carts') || !record(value)) return value;
  return Array.isArray(value.carts)
    ? { ...value, carts: value.carts.map(normalizeCart) }
    : normalizeCart(value);
}
