import { z } from 'zod';
const id = z.number().int().positive();
const customer = z.object({ id, firstName: z.string(), lastName: z.string() });
const product = z.object({
  id,
  title: z.string().trim().min(1),
  price: z.number().nonnegative(),
  discountPercentage: z.number().min(0).max(100),
  thumbnail: z.string().optional(),
  category: z.string().min(1).optional(),
});
const cart = z.object({
  id,
  userId: id,
  products: z
    .array(product.extend({ quantity: id.max(999) }))
    .min(1)
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length),
});
const page = z
  .object({ carts: z.array(cart), total: z.number().int().nonnegative() })
  .refine((data) => data.total >= data.carts.length);
export function parsePayload(path: string, value: unknown) {
  const route = path.split('?')[0];
  if (!route) return undefined;
  if (route === '/carts' || route.startsWith('/carts/user/')) return page.safeParse(value).data;
  if (route === '/products')
    return z
      .object({
        products: z.array(
          product.extend({ category: z.string().min(1), thumbnail: z.url().regex(/^https:\/\//) }),
        ),
      })
      .safeParse(value).data;
  if (route === '/users/search' || route === '/users')
    return z.object({ users: z.array(customer) }).safeParse(value).data;
  if (route === '/products/search')
    return z.object({ products: z.array(product) }).safeParse(value).data;
  if (route === '/carts/add') return cart.safeParse(value).data;
  const [, resource, identifier] = route.split('/');
  const schema =
    resource === 'users'
      ? customer
      : resource === 'products'
        ? product
        : resource === 'carts'
          ? cart
          : undefined;
  const result = schema?.safeParse(value).data;
  if (result?.id === Number(identifier)) return result;
  return undefined;
}
export function isApiPayload(path: string, value: unknown) {
  return parsePayload(path, value) !== undefined;
}
