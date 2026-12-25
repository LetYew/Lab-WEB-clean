export type Product = {
  id: number;
  title: string;
  price: number;
  discountPercentage: number;
  thumbnail?: string;
  category?: string;
};
export type Item = Product & {
  quantity: number;
};
export type Cart = {
  version?: number;
  externalId?: number;
  id: number;
  userId: number;
  products: Item[];
};
export type Customer = {
  id: number;
  firstName: string;
  lastName: string;
};
export type CartInput = import('./schema').ValidCart;
export type Role = 'guest' | 'user' | 'admin';
