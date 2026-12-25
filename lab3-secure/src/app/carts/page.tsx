import { getEffectivePage } from '../../server/cart-service';
import { parseCartQuery } from '../../shared/cartQuery';
import { getCustomer, findCustomers, ApiError } from '../../server/api';
import { Workspace } from '../../components/Workspace';
import { requireSession, forPage } from '../../server/auth';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const actor = await requireSession();
  const parameters = await searchParams;
  const { page, limit, userId, id } = parseCartQuery(
    new URLSearchParams(
      Object.entries(parameters).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    ),
  );
  const data = await forPage(() => getEffectivePage(actor, page, limit, userId, id));
  const customers = await Promise.all(
    [...new Set(data.carts.map((cart) => cart.userId))].map(getCustomer),
  );
  const options = actor.role === 'admin' ? await findCustomers('') : [];
  if (actor.role === 'admin' && userId && !options.some((option) => option.id === userId))
    options.push(
      customers.find((customer) => customer.id === userId) ??
        (await getCustomer(userId).catch((error: unknown) => {
          if (!(error instanceof ApiError && error.code === 'NOT_FOUND')) throw error;
          return {
            id: userId,
            firstName: '#' + userId,
            lastName: '',
          };
        })),
    );
  return (
    <Workspace
      key={[id, userId, page, limit].join('-')}
      data={data}
      customers={customers}
      options={options}
      page={data.page}
      limit={limit}
      userId={userId}
      id={id}
      role={actor.role}
    />
  );
}
