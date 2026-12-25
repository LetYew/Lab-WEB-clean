import 'server-only';
import { cookies } from 'next/headers';
import { randomUUID, createHash } from 'node:crypto';
import type { Overlay } from '../application/cart-service';
import { CartFailure } from '../application/result';
// Next compiles route handlers and pages separately within a process.
const runtime = globalThis as typeof globalThis & {
  pendingCarts?: WeakSet<Overlay>;
  cartSessions?: Map<string, Overlay>;
};
const sessions = (runtime.cartSessions ??= new Map<string, Overlay>());
const ttl = 8 * 60 * 60 * 1000;
export async function getOverlay(create = false): Promise<Overlay> {
  const jar = await cookies();
  const token = jar.get('cart_demo')?.value;
  const empty = (): Overlay => ({
    changes: new Map(),
    deleted: new Set(),
    nextId: -1,
    expiresAt: Date.now() + ttl,
  });
  const hash = (value: string) => createHash('sha256').update(value).digest('hex');
  for (const [id, session] of sessions) if (session.expiresAt <= Date.now()) sessions.delete(id);
  const existing = token ? sessions.get(hash(token)) : undefined;
  if (existing) return existing;
  const session = empty();
  if (create) {
    if (sessions.size >= 1000)
      throw new CartFailure('CONFLICT', 'Слишком много демонстрационных сессий');
    const fresh = randomUUID();
    jar.set('cart_demo', fresh, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ttl / 1000,
      secure: process.env.COOKIE_SECURE === 'true',
    });
    sessions.set(hash(fresh), session);
  }
  return session;
}

const pending = (runtime.pendingCarts ??= new WeakSet<Overlay>());
export async function withMutation<T>(operation: (overlay: Overlay) => Promise<T>) {
  const overlay = await getOverlay(true);
  if (pending.has(overlay)) throw new CartFailure('CONFLICT', 'Изменение уже выполняется');
  pending.add(overlay);
  try {
    return await operation(overlay);
  } finally {
    pending.delete(overlay);
  }
}
