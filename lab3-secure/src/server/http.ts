import 'server-only';
import { publicFailure, statuses } from './errors';
import type { Failure } from '../application/result';
export function failureResponse(error: Failure, status: number) {
  return Response.json({ ok: false, error }, { status });
}
export async function readResponse<T>(operation: () => Promise<T>) {
  try {
    return Response.json(await operation());
  } catch (error) {
    const failure = publicFailure(error, 'HTTP read');
    return failureResponse(failure, statuses[failure.code]);
  }
}
export function searchResponse(
  request: Request,
  find: (query: string, skip: number) => Promise<unknown>,
) {
  const params = new URL(request.url).searchParams;
  const offset = params.get('skip') ?? '0';
  const skip = Number(offset);
  if (!/^\d+$/.test(offset) || !Number.isSafeInteger(skip))
    return failureResponse({ code: 'INVALID', message: 'Некорректное смещение' }, 400);
  return readResponse(() => find((params.get('q') ?? '').slice(0, 100), skip));
}
