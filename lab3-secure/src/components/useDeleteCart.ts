import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { confirmDialog } from '../shared/confirmDialog';
import { deleteCart } from '../app/carts/actions';
import { useCartUi } from './store';
export function useDeleteCart(returnToList = false) {
  const router = useRouter();
  const locked = useRef(false);
  const [isDeleting, setDeleting] = useState(false);

  const announce = useCartUi((state) => state.announce);
  async function handleDeleteCart(id: number, version = 0) {
    if (locked.current) return;
    locked.current = true;
    setDeleting(true);

    try {
      if (!(await confirmDialog('Удалить корзину № ' + id + '?'))) return;
      const result = await deleteCart(id, version);
      if (!result.ok) {
        announce(result.error.message, true);
        return;
      }
      announce('Корзина № ' + id + ' удалена');
      if (returnToList) router.replace('/carts');
      else router.refresh();
    } catch (error) {
      // Preserve Next.js navigation control flow.
      if (
        error instanceof Error &&
        'digest' in error &&
        typeof error.digest === 'string' &&
        error.digest.startsWith('NEXT_REDIRECT;')
      )
        throw error;
      announce('Не удалось удалить корзину', true);
    } finally {
      locked.current = false;
      setDeleting(false);
    }
  }
  return { handleDeleteCart, isDeleting };
}
