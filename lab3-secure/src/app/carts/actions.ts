'use server';
import {
  saveEffectiveCart,
  deleteEffectiveCart,
  getEffectiveCart,
} from '../../server/cart-service';
import { InputFailure, checkId, runMutation } from '../../server/mutation';
import { validateFields } from '../../domain/fields';
import { buyerSchema, cartSchema } from '../../domain/schema';
import { requireSession } from '../../server/auth';
export async function saveCart(id: number | undefined, input: unknown, version = 0) {
  const actor = await requireSession();
  return runMutation(async () => {
    if (id !== undefined) {
      checkId(id);
      await getEffectiveCart(actor, id);
    }
    const fields = validateFields(input, actor.role === 'user');
    if (Object.keys(fields).length) throw new InputFailure(fields);
    const data =
      actor.role === 'user'
        ? { ...buyerSchema.parse(input), userId: actor.customerId }
        : cartSchema.parse(input);
    return saveEffectiveCart(actor, id, data, version);
  });
}
export async function deleteCart(id: number, version = 0) {
  const actor = await requireSession();
  return runMutation(async () => {
    checkId(id);
    await deleteEffectiveCart(actor, id, version);
    return id;
  });
}
