import { CartDetailsPage } from './pages/CartDetailsPage';
import { CartEditorPage } from './pages/CartEditorPage';
import { CartListPage } from './pages/CartListPage';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useState } from 'react';

import { type Cart } from './domain/cart';
import { getStorageIssue, load, save, restoreDemoData } from './infrastructure/storage';
import { confirmDialog } from './shared/confirmDialog';

export function App() {
  const [carts, setCarts] = useState(load);
  const [issue, setIssue] = useState(getStorageIssue);
  const [notice, setNotice] = useState('');
  const readOnly = issue?.readOnly ?? false;
  async function handleRestore() {
    if (!(await confirmDialog('Заменить содержимое cartmanager.v2 демонстрационными корзинами?')))
      return;
    try {
      setCarts(restoreDemoData());
      setIssue(undefined);
      setNotice('Данные восстановлены');
    } catch {
      setIssue(getStorageIssue());
      setNotice('');
    }
  }
  const navigate = useNavigate();

  function commit(next: Cart[]) {
    try {
      save(next);
    } finally {
      setIssue(getStorageIssue());
      setNotice('');
    }
    setCarts(next);
  }

  async function removeCart(id: number) {
    if (readOnly || !(await confirmDialog(`Удалить корзину #${id}?`))) return;
    try {
      commit(carts.filter((cart) => cart.id !== id));
      setNotice('Корзина удалена');
      navigate('/carts');
    } catch {
      setNotice('');
    }
  }

  return (
    <>
      <header>
        <Link className="brand" to="/carts">
          Cart<span>Manager</span>
        </Link>
        <span className="muted">Локальное приложение</span>
      </header>
      <main>
        {issue && (
          <div role="alert" className="notice">
            {issue.message}
            {readOnly && (
              <p>Доступен только просмотр. Создание, изменение и удаление заблокированы.</p>
            )}
            {readOnly && issue.kind !== 'unavailable' && issue.kind !== 'changed' && (
              <button onClick={handleRestore}>Восстановить демо-данные</button>
            )}
          </div>
        )}
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        <Routes>
          <Route path="/" element={<Navigate to="/carts" replace />} />
          <Route
            path="/carts"
            element={<CartListPage carts={carts} readOnly={readOnly} removeCart={removeCart} />}
          />
          <Route
            path="/carts/new"
            element={
              <CartEditorPage
                readOnly={readOnly}
                carts={carts}
                commit={commit}
                setNotice={setNotice}
                editing={false}
              />
            }
          />
          <Route
            path="/carts/:id"
            element={<CartDetailsPage carts={carts} readOnly={readOnly} removeCart={removeCart} />}
          />
          <Route
            path="/carts/:id/edit"
            element={
              <CartEditorPage
                readOnly={readOnly}
                carts={carts}
                commit={commit}
                setNotice={setNotice}
                editing
              />
            }
          />
          <Route path="*" element={<h1>Страница не найдена</h1>} />
        </Routes>
      </main>
    </>
  );
}
