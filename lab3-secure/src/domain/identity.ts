import type { Cart } from './cart.types';
export function remoteNumber(externalId: number) {
  const id = 2 * externalId - 1;
  if (!Number.isSafeInteger(id) || id <= 0) throw new RangeError('Номер корзины вне диапазона');
  return id;
}
export function fromRemote(cart: Cart) {
  return { ...cart, externalId: cart.id, id: remoteNumber(cart.id) };
}
export function externalNumber(id: number) {
  return id % 2 === 1 ? (id + 1) / 2 : undefined;
}
