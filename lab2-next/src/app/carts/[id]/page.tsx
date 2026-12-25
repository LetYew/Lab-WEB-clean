import Link from 'next/link';
import { CartActions } from '../../../components/CartActions';
import { CartDetails } from '../../../components/CartDetails';
import { canEdit, canDelete } from '../../../domain/cart';
import { getCustomer } from '../../../server/api';
import { getEffectiveCart } from '../../../server/cart-service';
import { notFound } from 'next/navigation';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const current = 'admin';
  const rawId = (await params).id;
  if (!/^-?[1-9][0-9]*$/.test(rawId)) notFound();
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id === 0) notFound();
  const initial = await getEffectiveCart(id);
  if (!initial) notFound();
  const customers = [await getCustomer(initial.userId)];
  return (
    <>
      <Link href="/carts">← Все корзины</Link>
      <div className="page-head">
        <h1>Корзина #{id}</h1>
        {canEdit(current) && <CartActions id={id} canDelete={canDelete(current)} />}
      </div>
      <CartDetails cart={initial} customers={customers} />
    </>
  );
}
