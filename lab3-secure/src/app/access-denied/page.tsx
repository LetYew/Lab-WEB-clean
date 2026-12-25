import Link from 'next/link';
export default function AccessDenied() {
  return (
    <section className="panel">
      <h1>Доступ запрещён</h1>
      <p>У вашей учётной записи нет доступа к этим данным.</p>
      <Link href="/carts">К списку корзин</Link>
    </section>
  );
}
