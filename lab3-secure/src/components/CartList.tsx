'use client';
import { formatCurrency } from '../shared/formatCurrency';
import { totals, canEdit, canDelete, type Cart, type Customer, type Role } from '../domain/cart';
interface CartListProps {
  hasFilters?: boolean;
  isDeleting?: boolean;
  carts: Cart[];
  customers: Customer[];
  role: Role;
  onOpen: (id: number) => void;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
}
function CartRow({
  cart,
  customer,
  role,
  onOpen,
  onEdit,
  isDeleting,
  onDelete,
}: Omit<CartListProps, 'carts' | 'customers'> & { cart: Cart; customer?: Customer }) {
  const cartTotals = totals(cart.products);
  return (
    <tr>
      <td data-label="Корзина">
        <button className="link" onClick={() => onOpen(cart.id)}>
          № {cart.id}
        </button>
      </td>
      {role === 'admin' && (
        <td data-label="Покупатель">
          {customer ? `${customer.firstName} ${customer.lastName}` : `#${cart.userId}`}
        </td>
      )}
      <td data-label="Позиций">{cart.products.length}</td>
      <td data-label="Единиц">{cartTotals.quantity}</td>
      <td data-label="Итого" className="amount">
        {formatCurrency(cartTotals.net)}
      </td>
      <td data-label="Действия">
        <div className="actions">
          {canEdit(role) && (
            <button className="link" onClick={() => onEdit(cart.id)}>
              Изменить
            </button>
          )}
          {canDelete(role) && (
            <button disabled={isDeleting} className="link danger" onClick={() => onDelete(cart.id)}>
              Удалить
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
export function CartList({ carts, customers, hasFilters, ...actions }: CartListProps) {
  const customerById = new Map(customers.map((customer) => [customer.id, customer]));
  if (!carts.length)
    return (
      <div className="empty">
        <h2>{hasFilters ? 'Корзины не найдены' : 'Корзин пока нет'}</h2>
        {hasFilters && <p>Измените параметры поиска.</p>}
      </div>
    );
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Корзина</th>
            {actions.role === 'admin' && <th>Покупатель</th>}
            <th>Позиций</th>
            <th>Единиц</th>
            <th>Итого</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {carts.map((cart) => (
            <CartRow
              key={cart.id}
              cart={cart}
              customer={customerById.get(cart.userId)}
              {...actions}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
