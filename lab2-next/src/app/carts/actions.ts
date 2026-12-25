'use server';
import { saveEffectiveCart, deleteEffectiveCart } from '../../server/cart-service';
import { InputFailure, checkId, runMutation } from '../../server/mutation';
import type { CartInput } from '../../domain/cart';
import { validateFields } from '../../domain/fields';

export async function saveCart(id: number | undefined, input: CartInput) {
  return runMutation(async () => {
    if (id !== undefined) checkId(id);
    const fields = validateFields(input);
    if (Object.keys(fields).length) throw new InputFailure(fields);
    return saveEffectiveCart(id, input);
  });
}
export async function deleteCart(id: number) {
  return runMutation(async () => {
    checkId(id);
    await deleteEffectiveCart(id);
    return id;
  });
}
