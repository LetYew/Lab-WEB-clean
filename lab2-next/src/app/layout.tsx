import { CartNotice } from '../components/CartNotice';
export const dynamic = 'force-dynamic';
import '../styles.css';
import type { ReactNode } from 'react';
import Link from 'next/link';
export const metadata = {
  title: 'CartManager',
  description: 'Управление покупательскими корзинами',
};
export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <header>
          <Link className="brand" href="/carts">
            Cart<span>Manager</span>
          </Link>
          <span className="muted">DummyJSON API</span>
        </header>
        <main>
          <CartNotice />
          {children}
        </main>
      </body>
    </html>
  );
}
