import { cartSchema } from './schema';
export function validate(input: unknown) {
  const result = cartSchema.safeParse(input);
  if (!result.success) return result.error.issues[0]?.message ?? 'Проверьте корзину';
  return undefined;
}
