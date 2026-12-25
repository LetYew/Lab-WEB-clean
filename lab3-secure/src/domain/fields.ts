import { buyerSchema } from './schema';
export interface CartErrors {
  customer?: string;
  products?: string;
  rows?: Record<number, string>;
}
import { cartSchema } from './schema';
export function validateFields(input: unknown, buyer = false): CartErrors {
  const parsed = (buyer ? buyerSchema : cartSchema).safeParse(input);
  const errors: CartErrors = {};
  if (!parsed.success)
    for (const issue of parsed.error.issues) {
      const [field, index] = issue.path;
      if (field === 'userId') errors.customer = issue.message;
      else if (typeof index === 'number') {
        const rows = (errors.rows ??= {});
        rows[index] = [rows[index], issue.message].filter(Boolean).join(' ');
      } else errors.products = issue.message;
    }
  return errors;
}
