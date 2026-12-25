import { failureResponse } from '../../../server/http';
import { getSession } from '../../../server/auth';
import { readResponse } from '../../../server/http';
import { getEffectivePage } from '../../../server/cart-service';

import { parseCartQuery } from '../../../shared/cartQuery';
export async function GET(req: Request) {
  const actor = await getSession();
  if (!actor) return failureResponse({ code: 'UNAUTHORIZED', message: 'Войдите в систему' }, 401);

  const { page, limit, userId, id } = parseCartQuery(new URL(req.url).searchParams);
  return readResponse(() => getEffectivePage(actor, page, limit, userId, id));
}
