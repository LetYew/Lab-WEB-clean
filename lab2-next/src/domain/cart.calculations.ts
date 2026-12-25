import type { Item } from './cart.types';
export function calculateItemSubtotal(item: Item) {
  return Math.round(item.price * 100) * item.quantity;
}
export function calculateItemDiscountedTotal(item: Item) {
  return Math.round((calculateItemSubtotal(item) * (100 - item.discountPercentage)) / 100);
}
export function calculateItemSavings(item: Item) {
  return calculateItemSubtotal(item) - calculateItemDiscountedTotal(item);
}
export function calculateCartTotals(items: readonly Item[]) {
  return items.reduce(
    (result, item) => ({
      gross: result.gross + calculateItemSubtotal(item),
      net: result.net + calculateItemDiscountedTotal(item),
      quantity: result.quantity + item.quantity,
    }),
    { gross: 0, net: 0, quantity: 0 },
  );
}
export { calculateCartTotals as totals };
