import Link from 'next/link';
import { Editor } from '../../../components/Editor';
import { findCustomers, findProducts } from '../../../server/api';
export default async function Page() {
  const customers = await findCustomers('');
  return (
    <>
      <Link href="/carts">← Все корзины</Link>
      <h1>Новая корзина</h1>
      <Editor customers={customers} products={await findProducts('')} />
    </>
  );
}
