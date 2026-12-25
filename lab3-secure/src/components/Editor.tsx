'use client';
import { useCartUi } from './store';
import { useRouter } from 'next/navigation';
import { CartForm } from './CartForm';
import { saveCart } from '../app/carts/actions';
import type { Cart, Customer, Product } from '../domain/cart';
import { searchCustomers } from './search';
export function Editor({
  initial,
  buyerId,
  customers,
  products,
}: {
  initial?: Cart;
  buyerId?: number;
  customers: Customer[];
  products: Product[];
}) {
  const announce = useCartUi((state) => state.announce);
  const router = useRouter();
  return (
    <CartForm
      cart={initial}
      buyerId={buyerId}
      customers={customers}
      products={products}
      searchCustomers={searchCustomers}
      onCancel={() => router.push('/carts')}
      onSave={async (input) => {
        const result = await saveCart(
          initial?.id,
          buyerId ? { products: input.products } : input,
          initial?.version,
        );
        if (!result.ok) {
          announce(result.error.message, true);
          return result.error;
        }
        const savedCart = result.value;
        announce('Корзина № ' + savedCart.id + ' сохранена');

        router.push(`/carts/${savedCart.id}`);
        return undefined;
      }}
    />
  );
}
