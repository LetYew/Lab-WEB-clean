// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { ApiError } from './api';
import { CartFailure } from '../application/result';
import { normalizeFailure, publicFailure, statuses } from './errors';
import { readResponse } from './http';

it.each([400, 401, 403, 429, 500, 503])('maps upstream HTTP %i', (status) => {
  const error = new ApiError('UPSTREAM_ERROR', status);
  expect(normalizeFailure(error, 'list')).toMatchObject({
    code: status >= 429 ? 'UNAVAILABLE' : 'UPSTREAM',
    cause: error,
  });
});
it('preserves application failures and cancellation', () => {
  const failure = new CartFailure('CONFLICT', 'Conflict');
  expect(normalizeFailure(failure, 'save')).toBe(failure);
  const abort = new DOMException('cancelled', 'AbortError');
  expect(() => normalizeFailure(abort, 'save')).toThrow(abort);
});
it('classifies SQLite lock codes', () => {
  expect(normalizeFailure(Object.assign(new Error(), { errcode: 5 }), 'sqlite')).toMatchObject(
    { code: 'UNAVAILABLE' },
  );
});
it('does not disclose internal error messages', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const error = new Error('secret-password');
    expect(publicFailure(error, 'test')).toEqual({
      code: 'INTERNAL',
      message: 'Произошла внутренняя ошибка',
    });
    const response = await readResponse(async () => {
      throw error;
    });
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret-password');
  } finally {
    log.mockRestore();
  }
});
it.each(Object.entries(statuses))('maps public code %s to HTTP %i', async (code, status) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const response = await readResponse(async () => {
      throw new CartFailure(code as keyof typeof statuses, 'test');
    });
    expect(response.status).toBe(status);
  } finally {
    log.mockRestore();
  }
});
