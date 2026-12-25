import type { CartErrors } from '../domain/fields';
export type ErrorCode =
  | 'INVALID'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UPSTREAM'
  | 'RATE_LIMIT';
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
  ) {
    super(message);
  }
}
