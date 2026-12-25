import 'server-only';
import { fromRemote, externalNumber } from '../domain/identity';
import { createCartService } from '../application/cart-service';
import { getOverlay, withMutation, insertCart } from './overlay';
import { list, getCart, mutate, resolveItems, request, ApiError } from './api';
import { guarded } from './errors';
export const { getEffectiveCart, getEffectivePage, saveEffectiveCart, deleteEffectiveCart } =
  createCartService(
    {
      list: (...args) =>
        guarded('list', async () => {
          const data = await list(...args);
          return { ...data, carts: data.carts.map(fromRemote) };
        }),
      save: (...args) => guarded('save', () => mutate(...args)),
      resolveItems: (...args) => guarded('resolveItems', () => resolveItems(...args)),
      find: (id) =>
        guarded('find', async () => {
          try {
            const external = externalNumber(id);
            return external ? fromRemote(await getCart(external)) : undefined;
          } catch (error) {
            if (error instanceof ApiError && error.code === 'NOT_FOUND') return undefined;
            throw error;
          }
        }),
      remove: (id) =>
        guarded('remove', async () => {
          try {
            await request('/carts/' + id, { method: 'DELETE' });
          } catch (error) {
            if (error instanceof ApiError && error.code === 'NOT_FOUND') return;
            throw error;
          }
        }),
    },
    {
      insert: (cart) => guarded('sqlite.insert', () => insertCart(cart)),
      read: () => guarded('sqlite.read', getOverlay),
      write: (operation) => guarded('sqlite.write', () => withMutation(operation)),
    },
  );
