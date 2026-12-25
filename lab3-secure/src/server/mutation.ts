import 'server-only';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { CartFailure, type Result } from '../application/result';
import { publicFailure } from './errors';
import type { CartErrors } from '../domain/fields';
export class InputFailure extends Error {
  constructor(readonly fields: CartErrors) {
    super('Проверьте поля корзины');
  }
}
export async function runMutation<T>(operation: () => Promise<T>): Promise<Result<T>> {
  try {
    const value = await operation();
    revalidatePath('/carts', 'layout');
    return { ok: true, value };
  } catch (error) {
    if (error instanceof InputFailure)
      return {
        ok: false,
        error: {
          code: 'INVALID',
          fields: error.fields,
          message: error.message,
        },
      };
    if (error instanceof CartFailure && error.code === 'FORBIDDEN') redirect('/access-denied');
    return { ok: false, error: publicFailure(error, 'Server Action') };
  }
}
export function checkId(id: number) {
  if (!Number.isSafeInteger(id) || id <= 0)
    throw new CartFailure('INVALID', 'Некорректный ID');
}
