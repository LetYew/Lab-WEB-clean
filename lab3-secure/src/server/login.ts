'use server';
import { accounts } from './auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sign, equal, allowAttempt } from './session';
import type { Failure } from '../application/result';
import { z } from 'zod';

const key = 'cart_session';
export async function login(_: Failure | null, form: FormData): Promise<Failure> {
  const credentials = z
    .object({ username: z.string().trim().min(1).max(80), password: z.string().min(1).max(256) })
    .safeParse(Object.fromEntries(form));
  if (!credentials.success) return { code: 'INVALID', message: 'Заполните логин и пароль' };
  const { username: name, password: password } = credentials.data;
  if (!allowAttempt(name))
    return { code: 'RATE_LIMIT', message: 'Слишком много попыток. Повторите через минуту' };
  const account = accounts.find((a) => a.accountId === name);
  const passwords = {
    user1: process.env.USER1_PASSWORD || process.env.USER_PASSWORD,
    user2: process.env.USER2_PASSWORD,
    admin: process.env.ADMIN_PASSWORD,
  };
  const configured = Object.values(passwords).filter(Boolean);
  if (new Set(configured).size !== configured.length) throw new Error('Настройте разные пароли');
  const expected = account && passwords[account.accountId];
  if (!account || !expected || !equal(password, expected))
    return { code: 'FORBIDDEN', message: 'Неверный логин или пароль' };
  const payload = Buffer.from(
    JSON.stringify({ ...account, expiresAt: Date.now() + 28800000 }),
  ).toString('base64url');
  (await cookies()).set(key, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: 28800,
  });
  redirect('/carts');
}
export async function logout() {
  (await cookies()).delete(key);
  redirect('/');
}
