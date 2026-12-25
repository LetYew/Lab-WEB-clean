import { afterEach, describe, expect, it, vi } from 'vitest';
import { getStorageIssue, load, save, restoreDemoData } from './storage';
import { seed } from './seed';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  load();
});

describe('LocalStorage repository', () => {
  it('loads the deterministic seed when storage is empty', () => {
    expect(load()).toEqual(seed);
  });

  it('round-trips saved carts', () => {
    const carts = seed.slice(0, 2);
    save(carts);
    expect(load()).toEqual(carts);
    expect(getStorageIssue()).toBeUndefined();
  });

  it('preserves corrupt JSON and reports a recoverable issue', () => {
    localStorage.setItem('cartmanager.v2', '{broken');
    expect(load()).toEqual(seed);
    expect(getStorageIssue()?.kind).toBe('json');
    expect(localStorage.getItem('cartmanager.v2')).toBe('{broken');
  });

  it('rejects duplicate cart identifiers', () => {
    localStorage.setItem(
      'cartmanager.v2',
      JSON.stringify({ version: 2, carts: [seed[0], seed[0]] }),
    );
    expect(load()).toEqual(seed);
    expect(getStorageIssue()?.message).toContain('структуру');
  });

  it('warns about the previous storage format without deleting it', () => {
    localStorage.setItem('cartmanager.v1', JSON.stringify(seed));
    expect(load()).toEqual(seed);
    expect(getStorageIssue()?.message).toContain('v0.1');
    expect(localStorage.getItem('cartmanager.v1')).not.toBeNull();
  });

  it('migrates valid candidate arrays to an explicitly versioned payload', () => {
    localStorage.setItem('cartmanager.v2', JSON.stringify(seed));
    expect(load()).toEqual(seed);
    expect(JSON.parse(localStorage.getItem('cartmanager.v2') ?? '{}')).toMatchObject({
      version: 2,
      carts: seed,
    });
  });

  it('reports write failures instead of pretending to save', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    expect(() => save(seed)).toThrow('Не удалось сохранить данные');
    expect(getStorageIssue()?.kind).toBe('write');
  });
});

it.each([
  { quantity: 0 },
  { quantity: 1000 },
  { quantity: 1.5 },
  { id: 9999 },
  { price: -1 },
  { discountPercentage: 101 },
  { discountPercentage: -1 },
  { title: ' ' },
  { thumbnail: 12 },
])('rejects invalid stored item %j', (patch) => {
  const item = seed[0]?.products[0];
  const raw = JSON.stringify({
    version: 2,
    carts: [{ id: 1, userId: 1, products: [{ ...item, ...patch }] }],
  });
  localStorage.setItem('cartmanager.v2', raw);
  expect(load()).toEqual(seed);
  expect(getStorageIssue()?.kind).toBe('structure');
  expect(localStorage.getItem('cartmanager.v2')).toBe(raw);
});
it('recovers after explicit reset', () => {
  localStorage.setItem('cartmanager.v2', '!');
  load();
  expect(restoreDemoData()).toEqual(seed);
  expect(load()).toEqual(seed);
  expect(getStorageIssue()).toBeUndefined();
});
it('supports an intentionally empty collection', () => {
  save([]);
  expect(load()).toEqual([]);
});
it('rejects repeated products', () => {
  const item = seed[0]?.products[0];
  if (!item) throw new Error('fixture');
  expect(() => save([{ id: 1, userId: 1, products: [item, item] }])).toThrow();
});

describe('read-only recovery', () => {
  it.each(['{broken', '', '{"version":2,"carts":null}', '[{}]'])(
    'blocks normal writes and preserves %j',
    (raw) => {
      localStorage.setItem('cartmanager.v2', raw);
      const demo = load();
      expect(getStorageIssue()?.readOnly).toBe(true);
      expect(() => save(demo.slice(1))).toThrow('только для чтения');
      expect(localStorage.getItem('cartmanager.v2')).toBe(raw);
    },
  );
  it('checks storage even before load or after another tab changes it', () => {
    localStorage.setItem('cartmanager.v2', 'bad');
    expect(() => save([])).toThrow('JSON');
    const replacement = JSON.stringify({ version: 2, carts: [] });
    localStorage.setItem('cartmanager.v2', replacement);
    expect(() => restoreDemoData()).toThrow('изменилось');
    expect(localStorage.getItem('cartmanager.v2')).toBe(replacement);
    expect(load()).toEqual([]);
  });
  it('keeps the lock on failed recovery and allows retry and ordinary CRUD', () => {
    localStorage.setItem('cartmanager.v2', 'bad');
    load();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('quota');
    });
    expect(() => restoreDemoData()).toThrow('восстановить');
    expect(getStorageIssue()).toMatchObject({ kind: 'write', readOnly: true });
    expect(() => save([])).toThrow('только для чтения');
    expect(localStorage.getItem('cartmanager.v2')).toBe('bad');
    const restored = restoreDemoData();
    expect(getStorageIssue()).toBeUndefined();
    save(restored.slice(1));
    expect(load()).toEqual(seed.slice(1));
    save(seed);
    expect(load()).toEqual(seed);
  });
  it('never writes when reading storage is denied', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(load()).toEqual(seed);
    expect(getStorageIssue()).toMatchObject({ kind: 'unavailable', readOnly: true });
    expect(() => save([])).toThrow();
    expect(() => restoreDemoData()).toThrow();
    expect(write).not.toHaveBeenCalled();
  });
  it('preserves valid arrays if migration cannot be written', () => {
    const raw = JSON.stringify(seed.slice(0, 2));
    localStorage.setItem('cartmanager.v2', raw);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('quota');
    });
    expect(load()).toEqual(seed.slice(0, 2));
    expect(getStorageIssue()).toMatchObject({ kind: 'write', readOnly: false });
    expect(localStorage.getItem('cartmanager.v2')).toBe(raw);
  });
  it('does not replace v0.1 data when explicitly restoring v2', () => {
    localStorage.setItem('cartmanager.v1', 'legacy');
    load();
    expect(() => save([])).toThrow();
    restoreDemoData();
    expect(localStorage.getItem('cartmanager.v1')).toBe('legacy');
  });
});

it('does not overwrite anything if access is lost during confirmation',()=>{
 localStorage.setItem('cartmanager.v2','{bad');
 load();
 const write=vi.spyOn(Storage.prototype,'setItem');
 vi.spyOn(Storage.prototype,'getItem').mockImplementationOnce(()=>{throw new DOMException('denied','SecurityError')});
 expect(()=>restoreDemoData()).toThrow('недоступен');
 expect(getStorageIssue()).toMatchObject({kind:'unavailable',readOnly:true});
 expect(()=>save([])).toThrow('только для чтения');
 expect(write).not.toHaveBeenCalled();
 expect(localStorage.getItem('cartmanager.v2')).toBe('{bad');
});
