import 'server-only';
import { CartFailure, type ErrorCode, type Failure } from '../application/result';
import { ApiError } from './api';

export const statuses: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  INVALID: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMIT: 429,
  UPSTREAM: 502,
  UNAVAILABLE: 503,
  INTERNAL: 500,
};
const messages: Record<ErrorCode, string> = {
  UNAUTHORIZED: 'Необходимо войти в систему',
  FORBIDDEN: 'Недостаточно прав',
  INVALID: 'Проверьте введённые данные',
  NOT_FOUND: 'Запись не найдена',
  CONFLICT: 'Данные изменились. Обновите страницу',
  RATE_LIMIT: 'Слишком много запросов',
  UPSTREAM: 'Не удалось получить данные внешнего сервиса',
  UNAVAILABLE: 'Сервис временно недоступен',
  INTERNAL: 'Произошла внутренняя ошибка',
};
const contexts = new WeakMap<CartFailure, string>();
export function isAbort(error: unknown) {
  return error instanceof Error && error.name === 'AbortError';
}
export function normalizeFailure(error: unknown, context: string): CartFailure {
  if (isAbort(error)) throw error;
  if (error instanceof CartFailure) return error;
  let code: ErrorCode = 'INTERNAL';
  let message: string | undefined;
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'INVALID_INPUT':
        code = 'INVALID';
        break;
      case 'TIMEOUT':
      case 'NETWORK_ERROR':
        code = 'UNAVAILABLE';
        break;
      case 'INVALID_RESPONSE':
        code = 'INTERNAL';
        break;
      case 'UPSTREAM_ERROR':
        code =
          error.status === 429 || [500, 502, 503, 504].includes(error.status ?? 0)
            ? 'UNAVAILABLE'
            : 'UPSTREAM';
        break;
      case 'NOT_FOUND': {
        const match = /^\/(users|products)\/(\d+)$/.exec(error.resource ?? '');
        if (match && (context === 'save' || context === 'resolveItems')) {
          code = 'INVALID';
          message = `${match[1] === 'users' ? 'Покупатель' : 'Товар'} № ${match[2]} не найден`;
        } else code = context === 'save' ? 'NOT_FOUND' : 'UPSTREAM';
        break;
      }
    }
  } else if (
    error instanceof Error &&
    'errcode' in error &&
    typeof error.errcode === 'number'
  ) {
    if ([5, 6].includes(error.errcode & 255)) code = 'UNAVAILABLE';
  }
  const failure = new CartFailure(code, message ?? messages[code], { cause: error });
  contexts.set(failure, context);
  return failure;
}
export async function guarded<T>(context: string, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw normalizeFailure(error, context);
  }
}
export function publicFailure(error: unknown, context: string): Failure {
  const failure = normalizeFailure(error, context);
  if (['INTERNAL', 'UPSTREAM', 'UNAVAILABLE'].includes(failure.code)) {
    // Do not log arbitrary exception messages, which may contain secrets.
    const cause = failure.cause;
    console.error({
      time: new Date().toISOString(),
      code: failure.code,
      context: contexts.get(failure) ?? context,
      cause:
        cause instanceof ApiError ? { code: cause.code, status: cause.status } : typeof cause,
      stack: failure.stack?.split('\n').slice(1).join('\n'),
      causeStack:
        cause instanceof Error
          ? cause.stack
              ?.split('\n')
              .slice(1)
              .filter((line) => /^\s+at /.test(line))
              .join('\n')
          : undefined,
    });
  }
  return {
    code: failure.code,
    message: ['INTERNAL', 'UPSTREAM', 'UNAVAILABLE'].includes(failure.code)
      ? messages[failure.code]
      : failure.message,
  };
}
