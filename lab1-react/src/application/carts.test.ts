import { it, expect } from 'vitest';
import { saveLocalCart } from './carts';
import { seed } from '../infrastructure/seed';
const [first] = seed;
if (!first) throw new Error('Missing fixture');
it('allocates after highest id', () =>
  expect(saveLocalCart(seed, undefined, 1, first.products).id).toBe(25));
it('preserves existing id and order', () => {
  const result = saveLocalCart(seed, 1, 2, first.products);
  expect(result.carts[0]?.userId).toBe(2);
  expect(first.userId).toBe(1);
  expect(result.carts).toHaveLength(24);
});
it('rejects missing id', () => expect(() => saveLocalCart([], 1, 2, first.products)).toThrow());
it('rejects empty input', () => expect(() => saveLocalCart([], undefined, 2, [])).toThrow());
