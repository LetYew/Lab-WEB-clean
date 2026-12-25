export function parseCartQuery(params: URLSearchParams) {
  const single = (key: string) => (params.getAll(key).length === 1 ? params.get(key) : null);
  const positive = (value: string | null) => {
    if (!value || !/^\d+$/.test(value)) return undefined;
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : undefined;
  };
  const rawLimit = positive(single('limit'));
  const id = single('id') ?? '';
  const rawId = /^-?\d+$/.test(id) ? Number(id) : 0;
  return {
    page: positive(single('page')) ?? 1,
    limit: rawLimit && [10, 20, 50].includes(rawLimit) ? rawLimit : 10,
    userId: positive(single('userId')),
    id: Number.isSafeInteger(rawId) && rawId !== 0 ? rawId : undefined,
  };
}
