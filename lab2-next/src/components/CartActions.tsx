'use client';
import Link from 'next/link';
import { useDeleteCart } from './useDeleteCart';
export function CartActions({ id, canDelete }: { id: number; canDelete: boolean }) {
  const { isDeleting, error, handleDeleteCart } = useDeleteCart(true);
  return (
    <div className="actions">
      <Link href={'/carts/' + id + '/edit'}>Изменить</Link>
      {canDelete && (
        <button className="danger" disabled={isDeleting} onClick={() => handleDeleteCart(id)}>
          Удалить
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
