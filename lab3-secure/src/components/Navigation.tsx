'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '../domain/cart';
export function Navigation({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav className="actions" aria-label="Разделы">
      <Link href="/" aria-current={path === '/' ? 'page' : undefined}>
        Каталог товаров
      </Link>
      {role === 'guest' ? (
        <Link href="/login" aria-current={path === '/login' ? 'page' : undefined}>
          Войти
        </Link>
      ) : (
        <Link href="/carts" aria-current={path.startsWith('/carts') ? 'page' : undefined}>
          {role === 'admin' ? 'Корзины покупателей' : 'Мои корзины'}
        </Link>
      )}
    </nav>
  );
}
