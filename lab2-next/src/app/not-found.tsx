import Link from 'next/link';
export default function NotFound() {
  return (
    <section className="panel">
      <h1>Страница не найдена</h1>
      <p>Проверьте адрес или выберите корзину из списка.</p>
      <Link href="/carts">Все корзины</Link>
    </section>
  );
}
