// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isApiPayload } from './dto-validation';

describe('DummyJSON DTO validation', () => {
  it('accepts cart list, single cart, product and customer DTOs', () => {
    expect(isApiPayload('/carts?limit=10', { carts: [], total: 0 })).toBe(true);
    expect(
      isApiPayload('/carts/1', {
        id: 1,
        userId: 1,
        products: [{ id: 2, title: 'Item', price: 4, discountPercentage: 5, quantity: 2 }],
      }),
    ).toBe(true);
    expect(
      isApiPayload('/products/2', { id: 2, title: 'Item', price: 4, discountPercentage: 5 }),
    ).toBe(true);
    expect(isApiPayload('/users/1', { id: 1, firstName: 'Ada', lastName: 'Lovelace' })).toBe(true);
  });

  it.each([
    ['/carts', { carts: [{ id: 1, userId: 1, products: [] }], total: 1 }],
    ['/carts', { carts: [], total: -1 }],
    ['/products', { products: [{ id: 1, title: 'bad', price: Infinity, discountPercentage: 0 }] }],
    ['/users', { users: [{ id: 0, firstName: 'Bad', lastName: 'ID' }] }],
    ['/unsupported', {}],
  ])('rejects invalid DTO at %s', (path, payload) => {
    expect(isApiPayload(path, payload)).toBe(false);
  });
});

it.each([
  ['/users/2', { id: 1, firstName: 'Ada', lastName: 'A' }],
  ['/users/1', { users: [] }],
  ['/products/search', { id: 1, title: 'Test', price: 1, discountPercentage: 0 }],
  ['/carts/1', { carts: [], total: 0 }],
  ['/carts', { carts: [], total: 1.5 }],
])('rejects mismatched route payload %#', (path, data) =>
  expect(isApiPayload(path, data)).toBe(false),
);

it.each([{ title: '' }, { thumbnail: 5 }, { price: -1 }, { discountPercentage: 101 }])(
  'rejects malformed product %j',
  (patch) =>
    expect(
      isApiPayload('/products/1', {
        id: 1,
        title: 'Book',
        price: 1,
        discountPercentage: 0,
        ...patch,
      }),
    ).toBe(false),
);
