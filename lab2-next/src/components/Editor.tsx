'use client';
import { useCartUi } from './store';
import { useRouter } from 'next/navigation';
import { CartForm } from './CartForm';
import { saveCart } from '../app/carts/actions';
import type { Cart, Customer, Product } from '../domain/cart';
import { searchCustomers, searchProducts } from './search';
export function Editor({
  initial,
  customers,
  products,
}: {
  initial?: Cart;
  customers: Customer[];
  products: Product[];
}) {
  const announce = useCartUi((state) => state.announce);
  const router = useRouter();
  return (
    <CartForm
      cart={initial}
      customers={customers}
      products={products}
      searchProducts={searchProducts}
      searchCustomers={searchCustomers}
      onCancel={() => router.push('/carts')}
      onSave={async (input) => {
        const result = await saveCart(initial?.id, input);
        if (!result.ok) return result.error;
        const savedCart = result.value;
        announce('Корзина #' + savedCart.id + ' сохранена');

        router.push(`/carts/${savedCart.id}`);
        return undefined;
      }}
    />
  );
}
