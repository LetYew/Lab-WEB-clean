import { readResponse } from '../../../server/http';
import { getEffectivePage } from '../../../server/cart-service';

import { parseCartQuery } from '../../../shared/cartQuery';
export async function GET(req: Request) {
  const { page, limit, userId, id } = parseCartQuery(new URL(req.url).searchParams);
  return readResponse(() => getEffectivePage(page, limit, userId, id));
}
