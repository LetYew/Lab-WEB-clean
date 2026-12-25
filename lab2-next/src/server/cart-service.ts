import 'server-only';
import { createCartService } from '../application/cart-service';
import { getOverlay, withMutation } from './overlay';
import { list, getCart, mutate, resolveItems, request, ApiError } from './api';
export const { getEffectiveCart, getEffectivePage, saveEffectiveCart, deleteEffectiveCart } =
  createCartService(
    {
      list,
      save: mutate,
      resolveItems,
      async find(id) {
        try {
          return await getCart(id);
        } catch (error) {
          if (error instanceof ApiError && error.code === 'NOT_FOUND') return undefined;
          throw error;
        }
      },
      async remove(id) {
        await request('/carts/' + id, { method: 'DELETE' });
      },
    },
    { read: getOverlay, write: withMutation },
  );
