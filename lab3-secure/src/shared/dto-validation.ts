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
    (value.category === undefined || typeof value.category === 'string') &&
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
