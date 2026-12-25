// @vitest-environment node
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createHmac, randomUUID } from 'node:crypto';
import NewPage from '../app/carts/new/page';
import EditPage from '../app/carts/[id]/edit/page';
import { getEffectiveCart, saveEffectiveCart, deleteEffectiveCart } from './cart-service';
import { revalidatePath } from 'next/cache';
import { CartFailure } from '../application/result';
import { ApiError } from './api';
import { getSession, requireSession } from './auth';
async function role() {
  return (await getSession())?.role ?? 'guest';
}
import { deleteCart, saveCart } from '../app/carts/actions';
const jar = vi.hoisted(() => new Map<string, { value: string }>());
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (key: string) => jar.get(key),
    set: (key: string, value: string) => jar.set(key, { value }),
    delete: (key: string) => jar.delete(key),
  }),
}));
vi.mock('./cart-service', () => ({
  saveEffectiveCart: vi.fn(),
  deleteEffectiveCart: vi.fn(),
  getEffectiveCart: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
const input = { userId: 1, products: [{ productId: 1, quantity: 1 }] };
const cart = {
  id: 1,
  userId: 1,
  products: [{ id: 1, title: 'Товар', quantity: 1, price: 2, discountPercentage: 0 }],
};
async function expectDenied(operation: Promise<unknown>, destination: string) {
  await expect(operation).rejects.toMatchObject({
    digest: expect.stringContaining(';' + destination + ';'),
  });
  expect(getEffectiveCart).not.toHaveBeenCalled();
  expect(saveEffectiveCart).not.toHaveBeenCalled();
  expect(deleteEffectiveCart).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  expect(jar.has('cart_demo')).toBe(false);
}
const secret = randomUUID();
beforeEach(() => {
  jar.clear();
  vi.resetAllMocks();
  vi.stubGlobal('fetch', vi.fn());
  vi.stubEnv('SESSION_SECRET', secret);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
function session(name: string, expiry = Date.now() + 60000, suffix = '') {
  const payload = Buffer.from(
    JSON.stringify({
      role: name,
      accountId: name === 'user' ? 'user1' : name,
      ...(name === 'user' ? { customerId: 1 } : {}),
      expiresAt: expiry,
    }),
  ).toString('base64url');
  jar.set('cart_session', {
    value: payload + '.' + createHmac('sha256', secret).update(payload).digest('hex') + suffix,
  });
}
it('does not mask configuration errors', async () => {
  vi.stubEnv('SESSION_SECRET', '');
  await expect(role()).rejects.toThrow('SESSION_SECRET');
});

it('redirects guest from the new cart page', () => expectDenied(NewPage(), '/login'));
it('redirects guest before reading the edit page', () =>
  expectDenied(EditPage({ params: Promise.resolve({ id: '1' }) }), '/login'));
it('denies guest creation before validation', () =>
  expectDenied(saveCart(undefined, { userId: 1, products: [] }), '/login'));
it('denies guest edits', () =>
  expectDenied(saveCart(1, { products: input.products }), '/login'));
it.each([1, 2])('redirects guest deleting %i to login', (id) =>
  expectDenied(deleteCart(id), '/login'),
);
it.each([1, 2])('redirects user deleting %i to access denied', (id) => {
  session('user');
  vi.mocked(deleteEffectiveCart).mockRejectedValueOnce(
    new CartFailure('FORBIDDEN', 'Нет доступа'),
  );
  return expect(deleteCart(id)).rejects.toMatchObject({
    digest: expect.stringContaining(';/access-denied;'),
  });
});
it('checks expiration again on submission', async () => {
  session('user');
  await requireSession();
  session('user', 1);
  await expectDenied(saveCart(1, { products: input.products }), '/login');
});
it.each([undefined, 1])('allows user save with id %s', async (id) => {
  session('user');
  vi.mocked(saveEffectiveCart).mockResolvedValue(cart);
  await expect(saveCart(id, { products: input.products })).resolves.toEqual({
    ok: true,
    value: cart,
  });
  expect(saveEffectiveCart).toHaveBeenCalledWith(
    expect.objectContaining({ customerId: 1 }),
    id,
    input,
    0,
  );
  expect(revalidatePath).toHaveBeenCalledOnce();
});
it.each([1, 2])('allows admin deletion of %i', async (id) => {
  session('admin');
  await expect(deleteCart(id)).resolves.toEqual({ ok: true, value: id });
  expect(deleteEffectiveCart).toHaveBeenCalledWith(
    expect.objectContaining({ role: 'admin' }),
    id,
    0,
  );
});
it.each(['CONFLICT', 'NOT_FOUND'] as const)('preserves %s', async (code) => {
  session('admin');
  vi.mocked(deleteEffectiveCart).mockRejectedValueOnce(new CartFailure(code, 'Ошибка'));
  await expect(deleteCart(1)).resolves.toMatchObject({
    ok: false,
    error: { code },
  });
  expect(revalidatePath).not.toHaveBeenCalled();
});
it('preserves API failures', async () => {
  session('user');
  vi.mocked(saveEffectiveCart).mockRejectedValueOnce(new ApiError('NETWORK_ERROR'));
  await expect(saveCart(1, { products: input.products })).resolves.toMatchObject({
    ok: false,
    error: { code: 'UNAVAILABLE' },
  });
});
it('permits admin', async () => {
  session('admin');
  await expect(requireSession()).resolves.toMatchObject({ role: 'admin' });
});
it('checks ids after authorization', async () => {
  session('admin');
  await expect(deleteCart(0)).resolves.toMatchObject({
    ok: false,
    error: { code: 'INVALID', message: 'Некорректный ID' },
  });
});
it('rejects unknown role', async () => {
  session('root');
  expect(await role()).toBe('guest');
});
it('rejects expired sessions', async () => {
  session('admin', 1);
  expect(await role()).toBe('guest');
});
it.each(['x', '.extra'])('rejects modified token %s', async (suffix) => {
  session('admin', undefined, suffix);
  expect(await role()).toBe('guest');
});
import { login, logout } from './login';
it('requires credentials', async () =>
  expect((await login(null, new FormData())).message).toContain('Заполните'));
it('limits failed attempts', async () => {
  vi.stubEnv('USER1_PASSWORD', randomUUID());
  vi.stubEnv('ADMIN_PASSWORD', randomUUID());
  const form = new FormData();
  form.set('username', 'unknown');
  form.set('password', 'wrong');
  for (let i = 0; i < 8; i++) expect((await login(null, form)).message).toContain('Неверный');
  expect((await login(null, form)).message).toContain('попыток');
});
it('signs login and clears on logout', async () => {
  const password = randomUUID();
  vi.stubEnv('USER1_PASSWORD', password);
  vi.stubEnv('ADMIN_PASSWORD', randomUUID());
  const form = new FormData();
  form.set('username', 'user1');
  form.set('password', password);
  await expect(login(null, form)).rejects.toMatchObject({
    digest: expect.stringContaining(';/carts;'),
  });
  expect(await role()).toBe('user');
  await expect(logout()).rejects.toMatchObject({
    digest: expect.stringContaining(';/;'),
  });
  expect(await role()).toBe('guest');
});
it('returns structured validation failures for authorized users', async () => {
  session('admin');
  await expect(
    saveCart(undefined, {
      userId: 0,
      products: [{ productId: 1, quantity: 0 }],
    }),
  ).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'INVALID',
      fields: {
        customer: 'Выберите покупателя',
        rows: { 0: 'Количество должно быть не меньше 1' },
      },
    },
  });
});

import { GET } from '../app/api/carts/route';
it('returns 401 for guests', async () =>
  expect((await GET(new Request('http://localhost/api/carts'))).status).toBe(401));
it.each([undefined, 1])('rejects a forged owner for %s', async (id) => {
  session('user');
  expect(await saveCart(id, { ...input, userId: 2 })).toMatchObject({
    ok: false,
    error: { code: 'INVALID' },
  });
  expect(saveEffectiveCart).not.toHaveBeenCalled();
});
it('admin has no customer id', async () => {
  session('admin');
  expect(await requireSession()).not.toHaveProperty('customerId');
});

it.each([
  { accountId: 'user1', role: 'user', customerId: 2 },
  { accountId: 'admin', role: 'admin', customerId: 1 },
])('rejects inconsistent signed identities %o', async (identity) => {
  const payload = Buffer.from(
    JSON.stringify({ ...identity, expiresAt: Date.now() + 60000 }),
  ).toString('base64url');
  jar.set('cart_session', {
    value: payload + '.' + createHmac('sha256', secret).update(payload).digest('hex'),
  });
  expect(await getSession()).toBeNull();
});
