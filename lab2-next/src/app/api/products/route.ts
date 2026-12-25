import { searchResponse } from '../../../server/http';
import { findProducts } from '../../../server/api';
export function GET(request: Request) {
  return searchResponse(request, findProducts);
}
