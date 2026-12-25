// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request } from './api';

afterEach(() => vi.unstubAllGlobals());

describe('DummyJSON HTTP client', () => {
  it('returns only runtime-validated DTOs', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(Response.json({ id: 3, firstName: 'Grace', lastName: 'Hopper' })),
    );
    await expect(request('/users/3')).resolves.toEqual({
      id: 3,
      firstName: 'Grace',
      lastName: 'Hopper',
    });
  });

  it('distinguishes upstream 404 and 500 responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(request('/users/99')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    await expect(request('/users/99')).rejects.toMatchObject({
      code: 'UPSTREAM_ERROR',
      status: 500,
    });
  });

  it('classifies invalid JSON and invalid DTO structures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{invalid', { status: 200 })),
    );
    await expect(request('/users/1')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ id: 1, name: 'unknown' })),
    );
    await expect(request('/users/1')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('classifies timeouts and network failures without exposing low-level errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new DOMException('timed out', 'TimeoutError')),
    );
    await expect(request('/users/1')).rejects.toMatchObject({
      code: 'TIMEOUT',
    });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('secret network detail')));
    const operation = request('/users/1');
    await expect(operation).rejects.toBeInstanceOf(ApiError);
    await expect(operation).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});

it('removes private fields from user search', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      Response.json({
        users: [{ id: 1, firstName: 'A', lastName: 'B', password: 'hidden' }],
      }),
    ),
  );
  expect(await request('/users/search?q=a')).toEqual({
    users: [{ id: 1, firstName: 'A', lastName: 'B' }],
  });
});
it('keeps only display fields of a single customer', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      Response.json({
        id: 1,
        firstName: 'Ada',
        lastName: 'L',
        email: 'private',
      }),
    ),
  );
  expect(await request('/users/1')).toEqual({
    id: 1,
    firstName: 'Ada',
    lastName: 'L',
  });
});

it('merges matching duplicate lines from DummyJSON without mutating input', async () => {
  const item = {
    id: 56,
    title: 'Item',
    quantity: 2,
    price: 4,
    discountPercentage: 5,
  };
  const cart = { id: 7, userId: 1, products: [item, { ...item, quantity: 3 }] };
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(Response.json({ carts: [cart], total: 1 })),
  );
  expect(await request('/carts?limit=10')).toEqual({
    carts: [{ ...cart, products: [{ ...item, quantity: 5 }] }],
    total: 1,
  });
});
it.each([{ price: 9 }, { quantity: 999 }, { quantity: -1 }])(
  'rejects unsafe duplicate rows %j',
  async (patch) => {
    const item = {
      id: 110,
      title: 'Item',
      quantity: 2,
      price: 4,
      discountPercentage: 5,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          id: 38,
          userId: 1,
          products: [item, { ...item, ...patch }],
        }),
      ),
    );
    await expect(request('/carts/38')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  },
);

it('preserves cancellation rather than classifying it as a network failure', async () => {
  const error = new DOMException('cancelled', 'AbortError');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));
  await expect(request('/users/1')).rejects.toBe(error);
});
