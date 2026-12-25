import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { confirmDialog } from '../shared/confirmDialog';
import { deleteCart } from '../app/carts/actions';
import { useCartUi } from './store';
export function useDeleteCart(returnToList = false) {
  const router = useRouter();
  const locked = useRef(false);
  const [isDeleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const announce = useCartUi((state) => state.announce);
  async function handleDeleteCart(id: number) {
    if (locked.current) return;
    locked.current = true;
    setDeleting(true);
    setError('');
    try {
      if (!(await confirmDialog('Удалить корзину #' + id + '?'))) return;
      const result = await deleteCart(id);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      announce('Корзина #' + id + ' удалена');
      if (returnToList) router.replace('/carts');
      else router.refresh();
    } catch {
      setError('Не удалось удалить корзину');
    } finally {
      locked.current = false;
      setDeleting(false);
    }
  }
  return { handleDeleteCart, isDeleting, error };
}
