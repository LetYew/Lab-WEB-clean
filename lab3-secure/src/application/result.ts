import type { CartErrors } from '../domain/fields';
export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'INVALID'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UPSTREAM'
  | 'RATE_LIMIT'
  | 'UNAVAILABLE'
  | 'INTERNAL';
export interface Failure {
  code: ErrorCode;
  message: string;
  fields?: CartErrors;
}
export type Result<T> = { ok: true; value: T } | { ok: false; error: Failure };
export class CartFailure extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'CartFailure';
  }
}
