import { it, expect } from 'vitest';
import { parseCartQuery } from './cartQuery';
it.each(['0', '-1', '1.5', 'Infinity', '1e2', '0xff', '9007199254740992'])(
  'normalizes invalid page %s',
  (value) =>
    expect(
      parseCartQuery(new URLSearchParams({ page: value, limit: value, userId: value })),
    ).toMatchObject({ page: 1, limit: 10, userId: undefined }),
);
it('keeps local cart ids', () =>
  expect(parseCartQuery(new URLSearchParams('id=-3&limit=50&page=2'))).toMatchObject({
    id: -3,
    page: 2,
    limit: 50,
  }));
it('ignores repeated parameters', () =>
  expect(parseCartQuery(new URLSearchParams('page=3&page=4&id=1&id=2'))).toMatchObject({
    page: 1,
    id: undefined,
  }));
