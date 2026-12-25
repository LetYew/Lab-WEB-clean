import { Navigation } from '../components/Navigation';
import { CartNotice } from '../components/CartNotice';
export const dynamic = 'force-dynamic';
import '../styles.css';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { getSession } from '../server/auth';
import { logout } from '../server/login';
export const metadata = {
  title: 'CartManager',
  description: 'Управление покупательскими корзинами',
};
export default async function Layout({ children }: { children: ReactNode }) {
  const current = await getSession();
  return (
    <html lang="ru">
      <body>
        <header>
          <Link className="brand" href="/">
            Cart<span>Manager</span>
          </Link>
          <Navigation role={current?.role ?? 'guest'} />
          {current && (
            <div className="actions">
              <span>
                {current.accountId} ·{' '}
                {current.role === 'admin' ? 'Оператор магазина' : 'Покупатель'}
              </span>
              <form action={logout}>
                <button className="secondary">Выйти</button>
              </form>
            </div>
          )}
        </header>
        <main>
          <CartNotice session={current?.accountId} />
          {children}
        </main>
      </body>
    </html>
  );
}
