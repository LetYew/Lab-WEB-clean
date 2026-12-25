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
          Array.from(
            new Map([...(skip ? previous : []), ...batch].map((row) => [row.id, row])).values(),
          ),
        );
        setMore(batch.length === 20);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, skip, search, retry]);
  function handleQuery(value: string) {
    setQuery(value);
    setResults([]);
    setSkip(0);
  }
  return {
    query,
    handleQuery,
    results,
    status,
    more() {
      if (hasMore && status === 'ready') setSkip(skip + 20);
    },
    retry: () => setRetry(retry + 1),
  };
}
