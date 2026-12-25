import { useState, useEffect, useId, useRef } from 'react';
import type { Customer } from '../domain/cart';
import { useSearch, type Search } from './useSearch';
function label(row: Customer) {
  return row.firstName + ' ' + row.lastName + ' · ID ' + row.id;
}
export function CustomerCombobox({
  customers,
  searchCustomers,
  customerId,
  onChange,
  error,
}: {
  customers: Customer[];
  searchCustomers?: Search<Customer>;
  customerId: number;
  onChange: (id: number) => void;
  error?: string;
}) {
  const [selected, setSelected] = useState<Customer>();
  const current =
    selected?.id === customerId ? selected : customers.find((row) => row.id === customerId);
  const [up, setUp] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const search = useSearch(customers, open ? searchCustomers : undefined);
  const rows = current
    ? [current, ...search.results.filter((row) => row.id !== current.id)]
    : search.results;
  function close() {
    setOpen(false);
    setActive(-1);
  }
  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = field.current?.getBoundingClientRect();
      if (rect)
        setUp(
          window.innerHeight - rect.bottom < Math.min(325, innerHeight * 0.42) &&
            rect.top > innerHeight - rect.bottom,
        );
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place);
    };
  }, [open]);
  function start() {
    if (!open) {
      search.handleQuery('');
      setOpen(true);
    }
  }
  function choose(row?: Customer) {
    setSelected(row);
    onChange(row?.id ?? 0);
    close();
    field.current?.focus();
  }
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) close();
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  useEffect(() => {
    if (active >= 0)
      document.getElementById(id + '-' + active)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, id]);
  return (
    <div
      className="combo"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <input
        ref={field}
        autoComplete="off"
        aria-label="Поиск покупателя"
        placeholder="Имя или ID покупателя"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && rows[active] ? id + '-' + active : undefined}
        aria-invalid={!!error}
        aria-describedby={error ? id + '-error' : undefined}
        value={open ? search.query : current ? label(current) : ''}
        onClick={start}
        onFocus={(event) => event.target.select()}
        onChange={(e) => {
          setOpen(true);
          setActive(-1);
          search.handleQuery(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Tab') {
            close();
            return;
          }
          if (e.key === 'Escape') {
            close();
            return;
          }
          if (e.key === 'Enter' && open) {
            e.preventDefault();
            if (rows[active]) choose(rows[active]);
            else close();
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            start();
            const next =
              e.key === 'ArrowDown'
                ? Math.min(rows.length - 1, active + 1)
                : active < 0
                  ? rows.length - 1
                  : Math.max(0, active - 1);
            setActive(next);
            if (next === rows.length - 1) search.more();
          }
        }}
      />
      <button
        type="button"
        className="ghost clear"
        aria-label={current ? 'Очистить покупателя' : 'Открыть список покупателей'}
        onClick={() => {
          if (current) choose();
          else {
            field.current?.focus();
            start();
          }
        }}
      >
        {current ? '×' : '⌄'}
      </button>
      {open && (
        <div className={up ? 'dropdown up' : 'dropdown'}>
          <div
            role="listbox"
            aria-label="Покупатели"
            id={id}
            onScroll={(e) => {
              const box = e.currentTarget;
              if (box.scrollTop + box.clientHeight >= box.scrollHeight - 45) search.more();
            }}
          >
            {rows.map((row, index) => (
              <div
                role="option"
                key={row.id}
                id={id + '-' + index}
                aria-selected={row.id === customerId}
                className={index === active ? 'active' : ''}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(row)}
              >
                {label(row)}
              </div>
            ))}
          </div>
          {search.status === 'loading' && <p role="status">Поиск…</p>}
          {search.status === 'error' && (
            <button type="button" className="secondary" onClick={search.retry}>
              Ошибка поиска. Повторить
            </button>
          )}
          {search.status === 'ready' && !search.results.length && (
            <p role="status">Ничего не найдено</p>
          )}
        </div>
      )}
      {error && (
        <p role="alert" id={id + '-error'} className="error">
          {error}
        </p>
      )}
    </div>
  );
}
