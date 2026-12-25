import 'server-only';
import { cookies } from 'next/headers';
import { secret, sign, equal } from './session';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { CartFailure } from '../application/result';

export const accounts = [
  { accountId: 'user1', role: 'user', customerId: 1 },
  { accountId: 'user2', role: 'user', customerId: 2 },
  { accountId: 'admin', role: 'admin' },
] as const;
export type Session = (typeof accounts)[number] & { expiresAt: number };
const payloadSchema = z.discriminatedUnion('role', [
  z.strictObject({
    accountId: z.string(),
    role: z.literal('user'),
    customerId: z.number().int().positive(),
    expiresAt: z.number().int(),
  }),
  z.strictObject({ accountId: z.string(), role: z.literal('admin'), expiresAt: z.number().int() }),
]);
export async function getSession(): Promise<Session | null> {
  secret();
  const token = (await cookies()).get('cart_session')?.value;
  if (!token) return null;
  const [body, signature, ...extra] = token.split('.');
  if (!body || !signature || extra.length || !equal(sign(body), signature)) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.from(body, 'base64url').toString());
  } catch {
    return null;
  }
  const data = payloadSchema.safeParse(raw).data;
  const now = Date.now();
  if (!data || data.expiresAt <= now || data.expiresAt > now + 28800000) return null;
  const account = accounts.find(
    (candidate) =>
      candidate.accountId === data.accountId &&
      candidate.role === data.role &&
      (candidate.role === 'admin' ||
        (data.role === 'user' && candidate.customerId === data.customerId)),
  );
  return account ? { ...account, expiresAt: data.expiresAt } : null;
}
export async function requireSession() {
  const actor = await getSession();
  if (!actor) redirect('/login');
  return actor;
}
export async function forPage<T>(read: () => Promise<T>) {
  try {
    return await read();
  } catch (error) {
    if (error instanceof CartFailure && error.code === 'FORBIDDEN') redirect('/access-denied');
    throw error;
  }
}
