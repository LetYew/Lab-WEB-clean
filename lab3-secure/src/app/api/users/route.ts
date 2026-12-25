import { failureResponse } from '../../../server/http';
import { getSession } from '../../../server/auth';
import { searchResponse } from '../../../server/http';
import { findCustomers } from '../../../server/api';
export async function GET(request: Request) {
  const actor = await getSession();
  if (!actor) return failureResponse({ code: 'UNAUTHORIZED', message: 'Войдите в систему' }, 401);
  if (actor.role !== 'admin')
    return failureResponse({ code: 'FORBIDDEN', message: 'Нет доступа' }, 403);
  return searchResponse(request, findCustomers);
}
