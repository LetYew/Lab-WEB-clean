import type { Item, Product } from './cart.types';
export function addProduct(items: Item[], product: Product): Item[] {
  return items.some((p) => p.id === product.id)
    ? items.map((p) =>
        p.id === product.id ? { ...p, quantity: Math.min(999, p.quantity + 1) } : p,
      )
    : [...items, { ...product, quantity: 1 }];
}

export function updateQuantity(items: readonly Item[], id: number, quantity: number) {
  return items.map((item) => (item.id === id ? { ...item, quantity } : item));
}
export function removeItem(items: readonly Item[], id: number) {
  return items.filter((item) => item.id !== id);
}
export function validQuantity(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 999;
}
