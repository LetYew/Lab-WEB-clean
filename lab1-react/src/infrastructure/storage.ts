import { seed, customers, products } from './seed';
import type { Cart } from '../domain/cart';
const storageKey = 'cartmanager.v2';
const legacyStorageKey = 'cartmanager.v1';
export interface StorageIssue {
  kind: 'json' | 'structure' | 'legacy' | 'unavailable' | 'changed' | 'write';
  readOnly: boolean;
  message: string;
}
let lastStorageIssue: StorageIssue | undefined;
export function getStorageIssue(): StorageIssue | undefined {
  return lastStorageIssue;
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function isCart(value: unknown): value is Cart {
  if (
    !isRecord(value) ||
    !isPositiveInteger(value.id) ||
    !customers.some((customer) => customer.id === value.userId) ||
    !Array.isArray(value.products) ||
    !value.products.length
  )
    return false;
  const ids = new Set<number>();
  for (const item of value.products as unknown[]) {
    if (
      !isRecord(item) ||
      !isPositiveInteger(item.id) ||
      ids.has(item.id) ||
      !products.some((product) => product.id === item.id) ||
      typeof item.title !== 'string' ||
      !item.title.trim() ||
      (item.thumbnail !== undefined && typeof item.thumbnail !== 'string') ||
      typeof item.price !== 'number' ||
      !Number.isFinite(item.price) ||
      item.price < 0 ||
      typeof item.discountPercentage !== 'number' ||
      !Number.isFinite(item.discountPercentage) ||
      item.discountPercentage < 0 ||
      item.discountPercentage > 100 ||
      !isPositiveInteger(item.quantity) ||
      item.quantity > 999
    )
      return false;
    ids.add(item.id);
  }
  return true;
}

type Snapshot =
  | { kind: 'ready'; carts: Cart[]; migrate: boolean }
  | { kind: 'blocked'; issue: StorageIssue; raw: string | null };

function validCarts(value: unknown): value is Cart[] {
  return (
    Array.isArray(value) &&
    value.every(isCart) &&
    new Set(value.map((cart) => cart.id)).size === value.length
  );
}

function readSnapshot(): Snapshot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(storageKey);
    if (raw === null) {
      if (localStorage.getItem(legacyStorageKey) !== null)
        return {
          kind: 'blocked',
          raw,
          issue: {
            kind: 'legacy',
            readOnly: true,
            message: 'Обнаружены данные v0.1. При восстановлении старый ключ сохранится.',
          },
        };
      return { kind: 'ready', carts: structuredClone(seed), migrate: false };
    }
  } catch {
    return {
      kind: 'blocked',
      raw: null,
      issue: {
        kind: 'unavailable',
        readOnly: true,
        message: 'LocalStorage недоступен. Разрешите доступ к хранилищу и обновите страницу.',
      },
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      kind: 'blocked',
      raw,
      issue: {
        kind: 'json',
        readOnly: true,
        message: 'Не удалось разобрать JSON сохранённых корзин.',
      },
    };
  }
  if (isRecord(parsed) && parsed.version === 2 && validCarts(parsed.carts))
    return { kind: 'ready', carts: parsed.carts, migrate: false };
  if (validCarts(parsed)) return { kind: 'ready', carts: parsed, migrate: true };
  return {
    kind: 'blocked',
    raw,
    issue: {
      kind: 'structure',
      readOnly: true,
      message: 'Сохранённые данные имеют неверную структуру.',
    },
  };
}

// Сравниваем значение повторно, чтобы не заменить данные, изменившиеся в другой вкладке.
let blocked: Extract<Snapshot, { kind: 'blocked' }> | undefined;
function write(carts: Cart[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ version: 2, carts }));
  } catch {
    const message = blocked
      ? 'Не удалось восстановить данные в LocalStorage. Исходное значение сохранено.'
      : 'Не удалось сохранить данные в LocalStorage.';
    lastStorageIssue = { kind: 'write', readOnly: !!blocked, message };
    throw new Error(message);
  }
  blocked = undefined;
  lastStorageIssue = undefined;
}

export function load(): Cart[] {
  const snapshot = readSnapshot();
  if (snapshot.kind === 'blocked') {
    blocked = snapshot;
    lastStorageIssue = snapshot.issue;
    return structuredClone(seed);
  }
  blocked = undefined;
  lastStorageIssue = undefined;
  if (snapshot.migrate) {
    try {
      write(snapshot.carts);
    } catch {
      lastStorageIssue = {
        kind: 'write',
        readOnly: false,
        message: 'Данные прочитаны, но обновить формат LocalStorage не удалось.',
      };
    }
  }
  return snapshot.carts;
}

export function save(carts: Cart[]): void {
  if (blocked) throw new Error('Хранилище доступно только для чтения.');
  const snapshot = readSnapshot();
  if (snapshot.kind === 'blocked') {
    blocked = snapshot;
    lastStorageIssue = snapshot.issue;
    throw new Error(snapshot.issue.message);
  }
  if (!validCarts(carts)) throw new Error('Некорректные данные корзин');
  write(carts);
}

export function restoreDemoData(): Cart[] {
  if (!blocked || blocked.issue.kind === 'unavailable')
    throw new Error('Восстановление недоступно. Обновите страницу.');
  const current = readSnapshot();
  if (
    current.kind !== 'blocked' ||
    current.issue.kind !== blocked.issue.kind ||
    current.raw !== blocked.raw
  ) {
    lastStorageIssue =
      current.kind === 'blocked' && current.issue.kind === 'unavailable'
        ? current.issue
        : {
            kind: 'changed',
            readOnly: true,
            message: 'Содержимое хранилища изменилось. Обновите страницу.',
          };
    throw new Error(lastStorageIssue.message);
  }
  const carts = structuredClone(seed);
  write(carts);
  return carts;
}
