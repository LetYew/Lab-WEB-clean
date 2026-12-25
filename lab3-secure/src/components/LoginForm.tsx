'use client';
import { useActionState } from 'react';
import { login } from '../server/login';
import Link from 'next/link';
export default function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form className="panel login" action={action}>
      <h1>Вход в CartManager</h1>
      <p className="muted">Войдите для управления корзинами</p>
      <label>
        Логин
        <input name="username" autoComplete="username" required />
      </label>
      <label>
        Пароль
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && (
        <p role="alert" className="error">
          {error.message}
        </p>
      )}
      <button disabled={pending}>{pending ? 'Вход…' : 'Войти'}</button>
      <p>
        <Link href="/">Продолжить как гость</Link>
      </p>
    </form>
  );
}
