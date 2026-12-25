import Link from 'next/link';
import { Editor } from '../../../components/Editor';
import { findCustomers } from '../../../server/api';
import { requireSession } from '../../../server/auth';

export default async function Page() {
  const actor = await requireSession();

  const customers = actor.role === 'admin' ? await findCustomers('') : [];
  return (
    <>
      <Link href="/carts">← Корзины</Link>
      <h1>Новая корзина</h1>
      <Editor
        buyerId={actor.role === 'user' ? actor.customerId : undefined}
        customers={customers}
        products={[]}
      />
    </>
  );
}
