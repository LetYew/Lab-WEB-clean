import Link from 'next/link';
import { Editor } from '../../../../components/Editor';
import { findCustomers, findProducts, getCustomer } from '../../../../server/api';
import { getEffectiveCart } from '../../../../server/cart-service';
import { notFound } from 'next/navigation';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const rawId = (await params).id;
  if (!/^-?[1-9][0-9]*$/.test(rawId)) notFound();
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id === 0) notFound();
  const initial = await getEffectiveCart(id);
  if (!initial) notFound();
  const customers = await findCustomers('');
  if (!customers.some((customer) => customer.id === initial.userId))
    customers.push(await getCustomer(initial.userId));
  return (
    <>
      <Link href="/carts">← Все корзины</Link>
      <h1>Редактирование #{id}</h1>
      <Editor initial={initial} customers={customers} products={await findProducts('')} />
    </>
  );
}
