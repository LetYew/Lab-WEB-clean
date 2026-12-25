import Link from 'next/link';
import { Editor } from '../../../../components/Editor';
import { findCustomers, getCustomer } from '../../../../server/api';
import { getEffectiveCart } from '../../../../server/cart-service';
import { notFound } from 'next/navigation';
import { requireSession, forPage } from '../../../../server/auth';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireSession();
  const rawId = (await params).id;
  if (!/^[1-9][0-9]*$/.test(rawId)) notFound();
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id === 0) notFound();
  const initial = await forPage(() => getEffectiveCart(actor, id));
  if (!initial) notFound();
  const customers = actor.role === 'admin' ? await findCustomers('') : [];
  if (actor.role === 'admin' && !customers.some((customer) => customer.id === initial.userId))
    customers.push(await getCustomer(initial.userId));
  return (
    <>
      <Link href="/carts">← Корзины</Link>
      <h1>Редактирование № {id}</h1>
      <Editor
        buyerId={actor.role === 'user' ? actor.customerId : undefined}
        initial={initial}
        customers={customers}
        products={[]}
      />
    </>
  );
}
