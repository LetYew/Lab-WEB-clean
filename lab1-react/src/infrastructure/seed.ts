import type { Cart, Customer, Product } from '../domain/cart';
export const customers: Customer[] = [
  { id: 1, firstName: 'Emily', lastName: 'Johnson' },
  { id: 2, firstName: 'Michael', lastName: 'Williams' },
  { id: 3, firstName: 'Sophia', lastName: 'Brown' },
];
export const products: Product[] = [
  { id: 1, title: 'Essence Mascara Lash Princess', price: 9.99, discountPercentage: 10 },
  { id: 2, title: 'Eyeshadow Palette with Mirror', price: 19.99, discountPercentage: 5 },
  { id: 3, title: 'Powder Canister', price: 14.99, discountPercentage: 8 },
  { id: 4, title: 'Red Lipstick', price: 12.99, discountPercentage: 0 },
  { id: 5, title: 'Red Nail Polish', price: 8.99, discountPercentage: 5 },
];
function demoProduct(index: number): Product {
  const product = products[index % products.length];
  if (!product) throw new Error('Ошибка записи?');
  return product;
}
export const seed: Cart[] = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  userId: (i % 3) + 1,
  products: [
    { ...demoProduct(i), quantity: (i % 4) + 1 },
    { ...demoProduct(i + 1), quantity: 2 },
  ],
}));
