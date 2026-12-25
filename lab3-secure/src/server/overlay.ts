import { fromRemote, remoteNumber } from '../domain/identity';
import 'server-only';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Overlay } from '../application/cart-service';
import type { Cart } from '../domain/cart';
import { CartFailure } from '../application/result';

function connect() {
  const file = resolve(process.env.CART_DB_PATH || '.data/carts.sqlite');
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec('PRAGMA busy_timeout=5000');
    const version = db.prepare('PRAGMA user_version').get()?.user_version;
    if (version !== 2) {
      db.exec('BEGIN IMMEDIATE');
      const current = db.prepare('PRAGMA user_version').get()?.user_version;
      if (current === 0) {
        db.exec(
          "CREATE TABLE shop(id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, state TEXT NOT NULL); INSERT INTO shop VALUES(1,0,'[[],[],2]');",
        );
      } else if (current === 1) {
        const row = db.prepare('SELECT state FROM shop WHERE id=1').get();
        if (typeof row?.state !== 'string') throw new Error('Нет снимка магазина');
        const [entries, deleted] = JSON.parse(row.state) as [[number, Cart][], number[]];
        let nextId = 2;
        const changes = entries.map(([id, cart]) => {
          if (!Number.isSafeInteger(id) || !id || id !== cart.id)
            throw new Error('Некорректный номер');
          const updated = id > 0 ? fromRemote(cart) : { ...cart, id: nextId };
          if (id < 0) nextId += 2;
          return [updated.id, updated];
        });
        db.prepare('UPDATE shop SET state=?,revision=revision+1 WHERE id=1').run(
          JSON.stringify([changes, deleted.map(remoteNumber), nextId]),
        );
      } else if (current !== 2) throw new Error('Неизвестная версия базы');
      db.exec('PRAGMA user_version=2;COMMIT');
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
function snapshot() {
  const db = connect();
  try {
    const row = db.prepare('SELECT revision,state FROM shop WHERE id=1').get();
    if (!row || typeof row.state !== 'string' || typeof row.revision !== 'number')
      throw new Error('Ошибка чтения магазина');
    const [changes, deleted, nextId] = JSON.parse(row.state) as [
      [number, Cart][],
      number[],
      number,
    ];
    return {
      revision: row.revision,
      overlay: { changes: new Map(changes), deleted: new Set(deleted), nextId },
    };
  } finally {
    db.close();
  }
}
export async function getOverlay() {
  return snapshot().overlay;
}
export async function withMutation<T>(operation: (overlay: Overlay) => Promise<T>) {
  // Не держим блокировку во время запросов к DummyJSON.
  const { overlay, revision } = snapshot();
  const result = await operation(overlay);
  const state = JSON.stringify([[...overlay.changes], [...overlay.deleted], overlay.nextId]);
  const db = connect();
  try {
    if (
      !db
        .prepare('UPDATE shop SET state=?,revision=revision+1 WHERE id=1 AND revision=?')
        .run(state, revision).changes
    )
      throw new CartFailure('CONFLICT', 'Данные изменились. Обновите страницу');
    return result;
  } finally {
    db.close();
  }
}

export async function insertCart(data: Cart) {
  const db = connect();
  try {
    db.exec('BEGIN IMMEDIATE');
    const row = db.prepare('SELECT state FROM shop WHERE id=1').get();
    if (typeof row?.state !== 'string') throw new Error('Нет снимка магазина');
    const [entries, deleted, id] = JSON.parse(row.state) as [
      [number, Cart][],
      number[],
      number,
    ];
    if (!Number.isSafeInteger(id + 2) || id <= 0 || id % 2)
      throw new RangeError('Исчерпаны номера');
    const cart = { ...data, id, version: 1 };
    entries.push([id, cart]);
    db.prepare('UPDATE shop SET state=?,revision=revision+1 WHERE id=1').run(
      JSON.stringify([entries, deleted, id + 2]),
    );
    db.exec('COMMIT');
    return cart;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* No active transaction. */
    }
    throw error;
  } finally {
    db.close();
  }
}
