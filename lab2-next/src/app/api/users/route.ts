import { searchResponse } from '../../../server/http';
import { findCustomers } from '../../../server/api';
export function GET(request: Request) {
  return searchResponse(request, findCustomers);
}
