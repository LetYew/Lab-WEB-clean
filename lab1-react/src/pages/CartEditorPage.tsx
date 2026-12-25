import { useNavigate, useParams, Link } from 'react-router-dom';
import { products } from '../infrastructure/seed';
import { CartForm } from '../components/CartForm';
import { saveLocalCart } from '../application/carts';
import type { Cart } from '../domain/cart';
import { customers } from '../infrastructure/seed';
export function CartEditorPage({
  readOnly,
  carts,
  editing,
  commit,
  setNotice,
}: {
  readOnly: boolean;
  carts: Cart[];
  editing: boolean;
  commit: (next: Cart[]) => void;
  setNotice: (message: string) => void;
}) {
  const navigate = useNavigate();
  const params = useParams();
  if (readOnly)
    return (
      <>
        <h1>Редактор недоступен</h1>
        <Link to="/carts">К списку корзин</Link>
      </>
    );
  const id = Number(params.id);
  const cart = editing ? carts.find((option) => option.id === id) : undefined;
  if (editing && (!Number.isSafeInteger(id) || !cart)) return <h1>Корзина не найдена</h1>;
  return (
    <>
      <Link to="/carts">← Все корзины</Link>
      <h1>{editing ? `Редактирование #${id}` : 'Новая корзина'}</h1>
      <CartForm
        key={editing ? `edit-${id}` : 'new'}
        cart={cart}
        customers={customers}
        products={products}
        onCancel={() => navigate('/carts')}
        onSave={async (input, items) => {
          const { id: nextId, carts: updated } = saveLocalCart(
            carts,
            cart?.id,
            input.userId,
            items,
          );
          commit(updated);
          setNotice('Корзина сохранена');
          navigate(`/carts/${nextId}`);
        }}
      />
    </>
  );
}
