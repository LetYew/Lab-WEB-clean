const original = global.fetch;
global.fetch = async function (input, ...args) {
  const url = new URL(input.url || input);
  if (url.hostname !== 'dummyjson.com') return original(input, ...args);
  const customer = { id: 1, firstName: 'Emily', lastName: 'Johnson' };
  const product = { id: 1, title: 'Red Lipstick', price: 12.99, discountPercentage: 10 };
  const cart = { id: 1, userId: 1, products: [{ ...product, quantity: 1 }] };
  const routes = {
    '/carts': { carts: [cart], total: 1 },
    '/carts/user/1': { carts: [cart], total: 1 },
    '/carts/user/2': { carts: [], total: 0 },
    '/users/2': { ...customer, id: 2, firstName: 'Michael' },
    '/carts/add': cart,
    '/carts/1': cart,
    '/users': { users:[customer,{...customer,id:2,firstName:'Michael'}] },
    '/products': { products:[{...product,category:'beauty',thumbnail:'https://cdn.dummyjson.com/products-images/beauty/red-lipstick/thumbnail.webp'}] },
    '/users/search': { users: [customer] },
    '/users/1': customer,
    '/products/search': { products: [product] },
    '/products/1': product,
  };
  if(process.env.SHOP_COPY==='1' && /^\/users\/\d+$/.test(url.pathname))return Response.json({...customer,id:Number(url.pathname.split('/')[2])});
  return Response.json(routes[url.pathname] || {}, { status: routes[url.pathname] ? 200 : 404 });
};
