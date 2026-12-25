import type { CartInput } from './cart.types';
export interface CartErrors {
  customer?: string;
  products?: string;
  rows?: Record<number, string>;
}
import { validate } from './cart.validation';
export function validateFields(input: CartInput): CartErrors {
  const issue = validate(input);
  if (!issue) return {};
  return input?.userId ? { products: issue } : { customer: issue };
}
