import { useState, useEffect } from 'react';
export type Search<T> = (query: string, skip: number, signal: AbortSignal) => Promise<T[]>;
export function useSearch<T extends { id: number }>(initial: T[], search?: Search<T>) {
  const [query, setQuery] = useState(''),
    [skip, setSkip] = useState(0),
    [results, setResults] = useState(initial),
    [status, setStatus] = useState('idle'),
    [hasMore, setMore] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!search) return;
    const controller = new AbortController();
    setStatus('loading');
    const timer = setTimeout(async () => {
      try {
        const batch = await search(query, skip, controller.signal);
        if (controller.signal.aborted) return;
        setResults((previous) =>
          skip
            ? [...previous, ...batch.filter((row) => !previous.some((p) => p.id === row.id))]
            : batch,
        );
        setMore(batch.length === 20);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }, 275);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, skip, search, retry]);
  function handleQuery(value: string) {
    setQuery(value);
    setSkip(0);
  }
  const feedback = search && (
    <>
      {status === 'loading' && <p role="status">Поиск…</p>}
      {status === 'error' && (
        <button type="button" onClick={() => setRetry(retry + 1)}>
          Ошибка поиска. Повторить
        </button>
      )}
      {status === 'ready' && !results.length && <p role="status">Ничего не найдено</p>}
      {hasMore && status === 'ready' && (
        <button type="button" onClick={() => setSkip(skip + 20)}>
          Показать ещё
        </button>
      )}
    </>
  );
  return { query, handleQuery, results, feedback };
}
