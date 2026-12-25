const assert = require('node:assert/strict');
async function request(path, method = 'GET', body) {
  const response = await fetch('https://dummyjson.com' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  console.log(method, path, response.status);
  assert.ok(response.ok);
  return response.json();
}
async function main() {
  const { parsePayload } = await import('../lab3-secure/src/server/dto-validation.ts');
  for (const path of [
    '/carts?limit=10&skip=0',
    '/carts?limit=50&skip=0',
    '/users/search?q=&limit=20&skip=0',
    '/products/search?q=&limit=20&skip=0',
  ]) {
    const data = await request(path);
    const { normalizePayload } = await import('../lab3-secure/src/server/normalize.ts');
    assert.ok(parsePayload(path, normalizePayload(path, data)), path);
    for (const cart of data.carts ?? [])
      if (!parsePayload('/carts/' + cart.id, cart)) console.log('Normalized cart', cart.id);
  }
  const { carts, total } = await request('/carts?skip=0&limit=10');
  assert.equal(carts.length, 10);
  assert.ok(total >= 10);
  const cart = await request('/carts/1');
  assert.equal(cart.id, 1);
  const filtered = await request('/carts/user/' + cart.userId + '?limit=10&skip=0');
  assert.ok(filtered.carts.some((row) => row.id === 1));
  const { users } = await request('/users/search?q=Em&limit=20&skip=0');
  const { products } = await request('/products/search?q=lip&limit=20&skip=0');
  assert.ok(users.length && products.length);
  const input = {
    userId: cart.userId,
    products: [{ id: products[0].id, quantity: 2 }],
    merge: false,
  };
  for (const [path, method] of [
    ['/carts/add', 'POST'],
    ['/carts/1', 'PUT'],
    ['/carts/1', 'DELETE'],
  ]) {
    const result = await request(path, method, method === 'DELETE' ? undefined : input);
    assert.ok(result.id && result.userId && result.products?.length);
    if (method === 'DELETE') assert.equal(result.isDeleted, true);
    else assert.equal(result.products[0].quantity, 2);
  }
  assert.deepEqual(await request('/carts/1'), cart);
}
main().catch((error) => {
  console.error(error.message, error.cause?.code);
  process.exitCode = 1;
});
