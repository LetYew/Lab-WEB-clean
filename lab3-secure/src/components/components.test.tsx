import { afterEach, expect, test, vi } from 'vitest';
import { act, waitFor, render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartList } from './CartList';
import { CartForm } from './CartForm';
import { seed, customers, products } from '../test/seed';
import { totals } from '../domain/cart';
afterEach(cleanup);
const [cart] = seed;
const [product] = products;
if (!cart || !product) throw new Error('Missing fixture');
const props = {
  carts: [cart],
  customers,
  onOpen: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
};
test('отображает корзину', () => {
  render(<CartList {...props} role="guest" />);
  expect(screen.getByText('№ 1')).toBeTruthy();
});
test('покупатель видит удаление своей корзины', () => {
  render(<CartList {...props} role="user" />);
  expect(screen.getByText('Удалить')).toBeTruthy();
});
test('оператор удаляет', async () => {
  render(<CartList {...props} role="admin" />);
  await userEvent.click(screen.getByText('Удалить'));
  expect(props.onDelete).toHaveBeenCalledWith(1);
});
test('форма показывает ошибку Zod', async () => {
  render(
    <CartForm customers={customers} products={products} onSave={vi.fn()} onCancel={vi.fn()} />,
  );
  await userEvent.click(screen.getByText('Сохранить корзину'));
  expect(screen.getByRole('alert').textContent).toContain('Выберите покупателя');
});
test('валидная форма вызывает сохранение', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(
    <CartForm
      cart={cart}
      customers={customers}
      products={products}
      onSave={save}
      onCancel={vi.fn()}
    />,
  );
  await userEvent.click(screen.getByText('Сохранить корзину'));
  expect(save).toHaveBeenCalled();
});
test('расчёт скидки', () => {
  expect(totals([{ ...product, quantity: 2 }]).net).toBe(1798);
});

function editor(save = vi.fn()) {
  render(
    <CartForm
      cart={cart}
      customers={customers}
      products={products}
      onSave={save}
      onCancel={vi.fn()}
    />,
  );
}
test('возврат количества снимает предупреждение', async () => {
  editor();
  await userEvent.click(screen.getByLabelText('Увеличить ' + product.title));
  expect(screen.getByText(/несохранённые/)).toBeTruthy();
  await userEvent.click(screen.getByLabelText('Уменьшить ' + product.title));
  expect(screen.queryByText(/несохранённые/)).toBeNull();
});
test('пустое количество блокирует отправку', async () => {
  const save = vi.fn();
  editor(save);
  const [field] = screen.getAllByRole('spinbutton');
  if (!field) throw new Error('Нет количества');
  await userEvent.clear(field);
  await userEvent.click(screen.getByText('Сохранить корзину'));
  expect(save).not.toHaveBeenCalled();
  expect(field.getAttribute('aria-invalid')).toBe('true');
});
test('Escape закрывает каталог', async () => {
  editor();
  await userEvent.click(screen.getByText(/Добавить товар/));
  expect(screen.getByLabelText('Поиск товара')).toBeTruthy();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByLabelText('Поиск товара')).toBeNull();
});
test('повторное сохранение заблокировано', async () => {
  const save = vi.fn(() => new Promise<void>(() => {}));
  editor(save);
  const button = screen.getByText('Сохранить корзину');
  await userEvent.dblClick(button);
  expect(save).toHaveBeenCalledTimes(1);
  expect(button.hasAttribute('disabled')).toBe(true);
});
test('добавляет товар из каталога', async () => {
  editor();
  await userEvent.click(screen.getByText(/Добавить товар/));
  await userEvent.click(
    screen.getByText('Red Lipstick').closest('tr')!.querySelector('button')!,
  );
  expect(screen.getAllByRole('spinbutton')).toHaveLength(3);
});

test('сохраняет выбранного покупателя при поиске и игнорирует запоздавший ответ', async () => {
  let resolveSearch: (value: typeof customers) => void = () => {
    throw new Error('Search not started');
  };
  const pending = new Promise<typeof customers>((resolve) => {
    resolveSearch = resolve;
  });
  const search = vi.fn((query: string) =>
    query === 'a' ? pending : Promise.resolve(customers.slice(1, 2)),
  );
  render(
    <CartForm
      cart={cart}
      customers={customers}
      products={products}
      onSave={vi.fn()}
      onCancel={vi.fn()}
      searchCustomers={search}
    />,
  );
  const field = screen.getByLabelText('Поиск покупателя');
  await userEvent.type(field, 'a');
  await waitFor(() => expect(search).toHaveBeenCalledWith('a', 0, expect.anything()));
  await userEvent.type(field, 'b');
  await waitFor(() => expect(search).toHaveBeenCalledWith('ab', 0, expect.anything()));
  await act(async () => resolveSearch(customers.slice(2)));
  expect(screen.getByRole('option', { name: /Emily Johnson/, selected: true })).toBeTruthy();
  expect(screen.getByRole('option', { name: /Michael Williams/ })).toBeTruthy();
  expect(screen.queryByRole('option', { name: /Sophia Brown/ })).toBeNull();
});
test('защищает переход по ссылке с несохранёнными данными', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    editor();
    await userEvent.click(screen.getByLabelText('Увеличить ' + product.title));
    const link = document.createElement('a');
    link.href = '/carts';
    document.body.append(link);
    expect(
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    ).toBe(false);
    link.remove();
    expect(confirm).toHaveBeenCalledOnce();
  } finally {
    confirm.mockRestore();
  }
});

test('одновременно связывает ошибки покупателя и каждой строки с полями', async () => {
  const save = vi.fn();
  render(
    <CartForm
      cart={{
        ...cart,
        userId: 0,
        products: cart.products.map((item, index) => ({
          ...item,
          quantity: index ? 1000 : 0,
        })),
      }}
      customers={customers}
      products={products}
      onSave={save}
      onCancel={vi.fn()}
    />,
  );
  await userEvent.click(screen.getByText('Сохранить корзину'));
  const fields = [screen.getByRole('combobox'), ...screen.getAllByRole('spinbutton')];
  const messages = fields.map(
    (field) =>
      document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent,
  );
  expect(messages).toEqual([
    'Выберите покупателя',
    'Количество должно быть не меньше 1',
    'Количество не больше 999',
  ]);
  expect(save).not.toHaveBeenCalled();
});

import { Workspace } from './Workspace';
import { deleteCart } from '../app/carts/actions';
import { confirmDialog } from '../shared/confirmDialog';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../app/carts/actions', () => ({ deleteCart: vi.fn() }));
vi.mock('../shared/confirmDialog', () => ({ confirmDialog: vi.fn() }));
const workspace = {
  data: { carts: props.carts, total: 1 },
  customers,
  options: customers,
  page: 1,
  limit: 10,
};
test('покупатель сохраняет без выбора владельца', async () => {
  const save = vi.fn();
  render(
    <CartForm
      buyerId={1}
      cart={cart}
      customers={[]}
      products={products}
      onSave={save}
      onCancel={vi.fn()}
    />,
  );
  expect(screen.queryByText('Покупатель')).toBeNull();
  await userEvent.click(screen.getByText('Сохранить корзину'));
  expect(save).toHaveBeenCalledOnce();
});
test.each(['admin', 'user'] as const)(
  'список и подтверждение удаления для %s',
  async (role) => {
    render(<Workspace {...workspace} role={role} />);
    expect(screen.getByText('№ 1')).toBeTruthy();
    expect(!!screen.queryByRole('columnheader', { name: 'Покупатель' })).toBe(
      role === 'admin',
    );
    expect(!!screen.queryByLabelText('Номер корзины')).toBe(role === 'admin');
    expect(
      screen.getByText(role === 'admin' ? 'Корзины покупателей' : 'Мои корзины'),
    ).toBeTruthy();
    vi.mocked(deleteCart).mockClear().mockResolvedValue({ ok: true, value: 1 });
    vi.mocked(confirmDialog).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    await userEvent.click(screen.getByText('Удалить'));
    expect(deleteCart).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText('Удалить'));
    expect(deleteCart).toHaveBeenCalledWith(1, 0);
  },
);

import { CartFilters } from './CartFilters';
import { CustomerCombobox } from './CustomerCombobox';
test('выбор с клавиатуры, выход и очистка владельца', async () => {
  const filter = vi.fn();
  render(<CartFilters options={customers} userId={1} onFilter={filter} />);
  const field = screen.getByLabelText('Поиск покупателя');
  await userEvent.click(field);
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect((field as HTMLInputElement).value).toContain('Emily');
  await userEvent.click(screen.getByLabelText('Очистить покупателя'));
  await userEvent.click(screen.getByText('Найти'));
  expect(filter).toHaveBeenCalledWith(0, 0);
});
test('прокрутка подгружает без дублей', async () => {
  const rows = Array.from({ length: 21 }, (_, index) => ({
    id: index + 1,
    firstName: 'Buyer',
    lastName: String(index),
  }));
  const search = vi.fn(async (_: string, skip: number) =>
    rows.slice(skip ? 19 : 0, skip ? 21 : 20),
  );
  render(
    <CustomerCombobox
      customers={[]}
      customerId={0}
      onChange={vi.fn()}
      searchCustomers={search}
    />,
  );
  await userEvent.click(screen.getByRole('combobox'));
  await screen.findByText('Buyer 19 · ID 20');
  await act(async () => {
    screen.getByRole('listbox').dispatchEvent(new Event('scroll'));
  });
  await screen.findByText('Buyer 20 · ID 21');
  expect(screen.getAllByRole('option')).toHaveLength(21);
});

test('failed save keeps the form and enables another attempt', async () => {
  const save = vi.fn().mockResolvedValue({ message: 'Сервис временно недоступен' });
  render(
    <CartForm
      cart={cart}
      customers={customers}
      products={products}
      onSave={save}
      onCancel={vi.fn()}
    />,
  );
  await userEvent.click(screen.getByText('Сохранить корзину'));
  await waitFor(() =>
    expect(screen.getByRole('alert').textContent).toContain('Сервис временно недоступен'),
  );
  expect((screen.getByText('Сохранить корзину') as HTMLButtonElement).disabled).toBe(false);
  await userEvent.click(screen.getByText('Сохранить корзину'));
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[0]).toEqual(save.mock.calls[1]);
});
