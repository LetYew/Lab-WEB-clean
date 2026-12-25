import { readResponse, searchResponse } from '../../../server/http';
import { getCatalog, findProducts } from '../../../server/api';
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (params.has('catalog')) return readResponse(() => getCatalog(params));
  return searchResponse(request, findProducts);
}
