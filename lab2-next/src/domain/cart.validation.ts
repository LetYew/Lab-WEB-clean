import type { CartInput } from './cart.types';
export function validate(input: CartInput): string | undefined {
  if (!input || !Number.isSafeInteger(input.userId) || input.userId < 1) {
    return 'Выберите покупателя';
  }
  if (!Array.isArray(input.products) || !input.products.length)
    return 'Добавьте хотя бы один товар';
  if (input.products.length > 100) return 'Не больше 100 позиций';
  const invalid = input.products.some(
    (item) =>
      !item ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 999 ||
      !Number.isSafeInteger(item.productId) ||
      item.productId < 1,
  );
  if (invalid) return 'Количество должно быть целым от 1 до 999';
  if (new Set(input.products.map((item) => item.productId)).size !== input.products.length) {
    return 'Товар уже добавлен';
  }
  return undefined;
}
