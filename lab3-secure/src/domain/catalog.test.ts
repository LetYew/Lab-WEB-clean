import { it, expect } from 'vitest';
import { catalog, matchCustomers } from './catalog';
import { calculateItemDiscountedTotal } from './cart.calculations';
const rows = Array.from({ length: 53 }, (_, index) => ({
  id: index + 1,
  title: 'Cream ' + index,
  price: index + 1,
  category: index % 2 ? 'a' : 'b',
  discountPercentage: 12.5,
}));
it('filters and sorts before slicing the catalog', () => {
  const data = catalog(
    rows,
    new URLSearchParams('category=a&q=cream&sort=priceDesc&page=2&limit=10'),
  );
  expect(catalog(rows, new URLSearchParams('q=1')).total).toBe(1);
  expect(data.total).toBe(26);
  expect(data.products[0]?.price).toBe(32);
  expect(catalog(rows, new URLSearchParams('q=53')).products).toEqual([rows[52]]);
});
it('rounds the discounted unit to cents', () =>
  expect(
    calculateItemDiscountedTotal({
      id: 1,
      title: 'Cream',
      price: 10.01,
      quantity: 1,
      discountPercentage: 12.5,
    }),
  ).toBe(876));
it.each(['1', 'johnson', 'EMILY', 'Emily Johnson', 'Johnson Emily'])('matches customer %s', (q) => {
  const customer = { id: 1, firstName: 'Emily', lastName: 'Johnson' };
  expect(matchCustomers([customer], q)).toEqual([customer]);
});
