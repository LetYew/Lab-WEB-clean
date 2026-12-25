import type { Product, Customer } from './cart';
export function matchCustomers(rows: Customer[], query: string, skip = 0) {
  const term = query.trim().toLowerCase().replace(/^№\s*/, '').replace(/\s+/g, ' ');
  return rows
    .filter(
      (row) =>
        String(row.id) === term ||
        [row.firstName + ' ' + row.lastName, row.lastName + ' ' + row.firstName].some((name) =>
          name.toLowerCase().includes(term),
        ),
    )
    .slice(skip, skip + 20);
}
export function catalog(rows: Product[], params: URLSearchParams) {
  const q = params.get('q')?.trim().toLowerCase() ?? '';
  const category = params.get('category');
  const sort = params.get('sort');
  const limit = [20, 50].includes(Number(params.get('limit'))) ? Number(params.get('limit')) : 10;
  const filtered = rows.filter(
    (row) =>
      (!category || row.category === category) &&
      (/^\d+$/.test(q) ? String(row.id) === q : row.title.toLowerCase().includes(q)),
  );
  if (sort === 'title' || sort === 'titleDesc')
    filtered.sort((a, b) => a.title.localeCompare(b.title) * (sort === 'title' ? 1 : -1));
  if (sort === 'price' || sort === 'priceDesc')
    filtered.sort((a, b) => (a.price - b.price) * (sort === 'price' ? 1 : -1));
  const total = filtered.length,
    pages = Math.max(1, Math.ceil(total / limit)),
    page = Math.min(pages, Math.max(1, Math.floor(Number(params.get('page')) || 1)));
  return {
    products: filtered.slice((page - 1) * limit, page * limit),
    total,
    page,
    pages,
    limit,
    categories: [...new Set(rows.flatMap((row) => (row.category ? [row.category] : [])))].sort(),
  };
}
