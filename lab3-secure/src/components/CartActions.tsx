'use client';
import Link from 'next/link';
import { useDeleteCart } from './useDeleteCart';
export function CartActions({
  id,
  canDelete,
  version,
}: {
  version?: number;
  id: number;
  canDelete: boolean;
}) {
  const { isDeleting, handleDeleteCart } = useDeleteCart(true);
  return (
    <div className="actions">
      <Link className="button" href={'/carts/' + id + '/edit'}>
        Изменить
      </Link>
      {canDelete && (
        <button
          className="danger"
          disabled={isDeleting}
          onClick={() => handleDeleteCart(id, version)}
        >
          Удалить
        </button>
      )}
    </div>
  );
}
