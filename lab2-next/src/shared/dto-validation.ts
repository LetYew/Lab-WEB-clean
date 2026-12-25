function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
export function product(value: unknown): value is import('../domain/cart').Product {
  return (
    record(value) &&
    positive(value.id) &&
    typeof value.title === 'string' &&
    !!value.title.trim() &&
    (value.thumbnail === undefined || typeof value.thumbnail === 'string') &&
    finite(value.price) &&
    value.price >= 0 &&
    finite(value.discountPercentage) &&
    value.discountPercentage >= 0 &&
    value.discountPercentage <= 100
  );
}
export function customer(value: unknown): value is import('../domain/cart').Customer {
  return (
    record(value) &&
    positive(value.id) &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string'
  );
}
function cart(value: unknown): boolean {
  if (!record(value) || !Array.isArray(value.products) || value.products.length === 0) {
    return false;
  }
  const productIds = new Set<number>();
  return (
    positive(value.id) &&
    positive(value.userId) &&
    value.products.every((item) => {
      if (!record(item)) {
        return false;
      }
      const productId = item.id;
      const quantity = item.quantity;
      if (
        !product(item) ||
        typeof productId !== 'number' ||
        !positive(productId) ||
        !positive(quantity) ||
        quantity > 999 ||
        productIds.has(productId)
      ) {
        return false;
      }
      productIds.add(productId);
      return true;
    })
  );
}
export function isApiPayload(path: string, value: unknown): boolean {
  if (!record(value)) return false;
  const route = path.split('?')[0];
  if (!route) return false;
  if (route === '/carts' || route.startsWith('/carts/user/'))
    return (
      Array.isArray(value.carts) &&
      value.carts.every(cart) &&
      finite(value.total) &&
      Number.isSafeInteger(value.total) &&
      value.total >= value.carts.length
    );
  if (route === '/products/search')
    return Array.isArray(value.products) && value.products.every(product);
  if (route === '/users/search') return Array.isArray(value.users) && value.users.every(customer);
  if (route === '/carts/add') return cart(value);
  const [, resource, id] = route.split('/');
  if (value.id !== Number(id)) return false;
  switch (resource) {
    case 'carts':
      return cart(value);
    case 'products':
      return product(value);
    case 'users':
      return customer(value);
    default:
      return false;
  }
}
