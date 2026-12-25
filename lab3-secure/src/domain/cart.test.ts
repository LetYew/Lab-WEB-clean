import {
  calculateItemSavings,
  removeItem,
  updateQuantity,
  validQuantity,
  canEdit,
  canDelete,
} from './cart';
import { describe, expect, it } from 'vitest';
import { totals } from './cart.calculations';
import { addProduct } from './cart.operations';
import { validate } from './cart.validation';
import type { CartInput, Item, Product } from './cart.types';

const product: Product = {
  id: 1,
  title: 'Mascara',
  price: 9.99,
  discountPercentage: 10,
};
const validInput: CartInput = { userId: 1, products: [{ productId: 1, quantity: 1 }] };

describe('cart domain', () => {
  it('calculates gross and discounted cents from each item', () => {
    const items: Item[] = [
      { ...product, quantity: 2 },
      { ...product, id: 2, price: 0.05, discountPercentage: 10, quantity: 3 },
    ];
    expect(totals(items)).toEqual({ gross: 2013, net: 1812, quantity: 5 });
  });

  it('preserves input data while adding a product', () => {
    const existing: Item[] = [{ ...product, quantity: 2 }];
    const result = addProduct(existing, { ...product, id: 2 });
    expect(existing).toHaveLength(1);
    expect(result.map((item) => item.quantity)).toEqual([2, 1]);
  });

  it('increments an existing product without exceeding 999', () => {
    const existing = [{ ...product, quantity: 999 }];
    expect(addProduct(existing, product)[0]?.quantity).toBe(999);
    expect(addProduct([{ ...product, quantity: 998 }], product)[0]?.quantity).toBe(999);
  });

  it.each([
    [{ ...validInput, userId: 0 }, 'Выберите покупателя'],
    [{ ...validInput, products: [] }, 'Добавьте хотя бы один товар'],
    [{ ...validInput, products: [{ productId: 1, quantity: 0 }] }, 'Количество'],
    [{ ...validInput, products: [{ productId: 1, quantity: 1000 }] }, 'Количество'],
    [{ ...validInput, products: [{ productId: 1, quantity: 1.5 }] }, 'Количество'],
    [
      {
        ...validInput,
        products: [
          { productId: 1, quantity: 1 },
          { productId: 1, quantity: 2 },
        ],
      },
      'Товар уже добавлен',
    ],
  ])('rejects invalid cart data %#', (input, message) => {
    expect(validate(input)).toContain(message);
  });

  it('allows boundary quantities', () => {
    expect(validate({ ...validInput, products: [{ productId: 1, quantity: 1 }] })).toBeUndefined();
    expect(
      validate({ ...validInput, products: [{ productId: 1, quantity: 999 }] }),
    ).toBeUndefined();
  });
});

it.each([-1, NaN, Infinity])('rejects quantity %s', (quantity) =>
  expect(validate({ userId: 1, products: [{ productId: 1, quantity }] })).toBeTruthy(),
);
it.each([0, 100, 50])('rounds each line at %i percent', (discountPercentage) => {
  const item = { ...product, price: 0.01, quantity: 1, discountPercentage };
  const net = discountPercentage === 100 ? 0 : 1;
  expect(totals([item, item]).net).toBe(net * 2);
  expect(calculateItemSavings(item)).toBe(1 - net);
});

it('changes quantities and removes items immutably', () => {
  const items = [
    { ...product, quantity: 1 },
    { ...product, id: 2, quantity: 4 },
  ];
  const changed = updateQuantity(items, 1, 3);
  expect(changed.map((item) => item.quantity)).toEqual([3, 4]);
  expect(removeItem(changed, 2)).toEqual([{ ...product, quantity: 3 }]);
  expect(items[0]?.quantity).toBe(1);
});
it.each([0, -1, NaN, Infinity, 1.2, 1000])('invalid draft quantity %s', (quantity) =>
  expect(validQuantity(quantity)).toBe(false),
);
it.each([1, 999])('valid draft quantity %s', (quantity) =>
  expect(validQuantity(quantity)).toBe(true),
);
it('matches the role matrix', () => {
  expect(canEdit('guest')).toBe(false);
  expect(canEdit('user')).toBe(true);
  expect(canDelete('guest')).toBe(false);
  expect(canDelete('user')).toBe(true);
  expect(canDelete('admin')).toBe(true);
});
