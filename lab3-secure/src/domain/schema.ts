import { z } from 'zod';
const base = z.strictObject({
  products: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z
          .number({ error: 'Укажите количество' })
          .int('Количество должно быть целым')
          .min(1, 'Количество должно быть не меньше 1')
          .max(999, 'Количество не больше 999'),
      }),
    )
    .min(1, 'Добавьте хотя бы один товар')
    .max(100, 'Не больше 100 позиций'),
});
const unique = (c: z.infer<typeof base>) =>
  new Set(c.products.map((p) => p.productId)).size === c.products.length;
const options = {
  message: 'Товар уже добавлен',
  path: ['products'],
};
export const buyerSchema = base.refine(unique, options);
export type BuyerInput = z.infer<typeof buyerSchema>;
export const cartSchema = base
  .extend({ userId: z.number().int().positive('Выберите покупателя') })
  .refine(unique, options);
export type ValidCart = z.infer<typeof cartSchema>;
