export type Product = {
  id: number;
  title: string;
  price: number;
  discountPercentage: number;
  thumbnail?: string;
};
export type Item = Product & {
  quantity: number;
};
export type Cart = {
  id: number;
  userId: number;
  products: Item[];
};
export type Customer = {
  id: number;
  firstName: string;
  lastName: string;
};
export type CartInput = {
  userId: number;
  products: {
    productId: number;
    quantity: number;
  }[];
};
export type Role = 'guest' | 'user' | 'admin';
