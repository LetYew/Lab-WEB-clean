import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
export function secret() {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret || sessionSecret.length < 32) throw new Error('Настройте SESSION_SECRET');
  return sessionSecret;
}
export function sign(payload: string) {
  return createHmac('sha256', secret()).update(payload).digest('hex');
}
export function equal(left: string, right: string) {
  const leftBytes = Buffer.from(left),
    rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

const attempts = new Map<string, { until: number; count: number }>();
export function allowAttempt(name: string) {
  const key = name === 'admin' || name === 'user1' || name === 'user2' ? name : 'unknown';
  const previous = attempts.get(key);
  if (!previous || previous.until <= Date.now()) {
    attempts.set(key, { until: Date.now() + 60000, count: 1 });
    return true;
  }
  return ++previous.count <= 8;
}
