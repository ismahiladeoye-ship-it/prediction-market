const request = require('supertest');
const jwt = require('jsonwebtoken');
const Product = require('../api/models/productModel');
const Order = require('../api/models/orderModel');
const Cart = require('../api/models/cartModel');
const GuestCart = require('../api/models/guestCartModel');
const mailer = require('../api/services/mailer');
const { guestOrderPath } = require('../api/services/guests');
const { markOrderPaid } = require('../api/services/orders');
const { useTestApp, createUser, signedInAgent, createProduct, STRONG_PASSWORD } = require('./helpers/setup');

const ctx = useTestApp();

const address = { fullName: 'Ada Lovelace', line1: '12 Analytical Street', city: 'London', postalCode: 'N1 9GU', country: 'GB', phone: '+44 20 7946 0958' };
const EMAIL = 'ada@example.com';

let mailSpy;
beforeEach(() => {
  mailSpy = jest.spyOn(mailer, 'sendMail').mockResolvedValue({ delivered: true });
});
afterEach(() => mailSpy.mockRestore());

const guest = () => request.agent(ctx.app);
const add = (agent, product, quantity = 1, size = '') => agent.post('/api/cart/add').send({ productId: product.id, quantity, size });
const cookiesSet = (res) => Object.fromEntries((res.headers['set-cookie'] || []).map((c) => [c.split('=')[0], c]));
const valueOf = (cookie) => cookie.split(';')[0].split('=').slice(1).join('=');

// A guest who has filled a bag and got as far as the payment page.
const guestOrder = async (agent, { product, quantity = 1, email = EMAIL } = {}) => {
  const p = product || (await createProduct({ sizes: [], price: 60 }));
  expect((await add(agent, p, quantity)).status).toBe(200);
  const res = await agent.post('/api/orders').send({ email, shippingAddress: address });
  expect(res.status).toBe(201);
  return { order: res.body.order, res, product: p };
};
const pay = (agent, orderId) => agent.post(`/api/payments/mock/${orderId}/complete`);

describe("a guest's bag", () => {
  it('works without an account and is found by a private cookie', async () => {
    const product = await createProduct({ price: 60 });
    const agent = guest();
    // Looking at an empty bag stores nothing.
    const empty = await agent.get('/api/cart');
    expect(empty.status).toBe(200);
    expect(empty.body.items).toEqual([]);
    expect(empty.headers['set-cookie']).toBeUndefined();
    expect(await GuestCart.countDocuments()).toBe(0);

    const added = await add(agent, product, 2, 'M');
    expect(added.status).toBe(200);
    const cookie = cookiesSet(added).guestBag;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/api;/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Max-Age=2592000/);
    // The database holds only a hash, so it cannot be used to open a bag.
    const stored = await GuestCart.findOne().lean();
    expect(JSON.stringify(stored)).not.toContain(valueOf(cookie));
    expect(stored.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60 * 1000);
    // The pages can read that there is a bag, and nothing else about it.
    const flag = cookiesSet(added).hasBag;
    expect(flag).toMatch(/^hasBag=yes;/);
    expect(flag).toMatch(/Path=\/;/);
    expect(flag).toMatch(/Max-Age=2592000/);
    expect(flag).not.toMatch(/HttpOnly/);

    expect((await agent.get('/api/cart')).body).toMatchObject({ guest: true, totalQuantity: 2, summary: { subtotal: 120 } });
    expect((await agent.put('/api/cart/update').send({ productId: product.id, size: 'M', quantity: 3 })).body.totalQuantity).toBe(3);
    expect((await agent.delete('/api/cart/delete').send({ productId: product.id, size: 'M' })).body.items).toEqual([]);
    await add(agent, product, 1, 'S');
    const cleared = await agent.delete('/api/cart/clear');
    expect(cleared.body.items).toEqual([]);
    expect(valueOf(cookiesSet(cleared).hasBag)).toBe('');
    const emptied = await agent.get('/api/cart');
    expect(emptied.body.items).toEqual([]);
    expect(emptied.headers['set-cookie']).toBeUndefined();

    // Somebody else has their own bag.
    expect((await guest().get('/api/cart')).body.items).toEqual([]);
    expect(await GuestCart.countDocuments()).toBe(1);
  });

  it('never takes a made-up cookie as given', async () => {
    const product = await createProduct({ sizes: [] });
    const planted = 'A'.repeat(43);
    for (const value of [planted, 'short', '../../etc', encodeURIComponent('j:{"$ne":null}')]) {
      const res = await request(ctx.app).post('/api/cart/add').set('Cookie', `guestBag=${value}`).send({ productId: product.id });
      expect(res.status).toBe(200);
      expect(res.body.totalQuantity).toBe(1);
      expect(valueOf(cookiesSet(res).guestBag)).not.toBe(value);
    }
  });

  it('moves into the account at sign-in, once, keeping the larger quantity', async () => {
    const [shirt, cap] = [await createProduct({ sizes: [] }), await createProduct({ name: 'Cap', sizes: [] })];
    const user = await createUser();
    await Cart.create({ userId: user._id, items: [{ productId: shirt._id, quantity: 3 }] });
    const agent = guest();
    await add(agent, shirt, 2);
    await add(agent, cap, 1);
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });

    const res = await agent.get('/api/cart');
    expect(res.body.items.map((i) => [i.name, i.quantity])).toEqual([
      ['Slim Fit Casual Shirt', 3],
      ['Cap', 1],
    ]);
    expect(valueOf(cookiesSet(res).guestBag)).toBe('');
    expect(valueOf(cookiesSet(res).hasBag)).toBe('');
    expect(await GuestCart.countDocuments()).toBe(0);
    expect((await agent.get('/api/cart')).body.totalQuantity).toBe(4);
  });

  it('brings an order left unpaid into the account, where checking out again replaces it', async () => {
    const user = await createUser();
    const last = await createProduct({ sizes: [], price: 60, stock: 1 });
    const agent = guest();
    const { order } = await guestOrder(agent, { product: last });
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    expect((await agent.get('/api/cart')).body).toMatchObject({ totalQuantity: 1, issues: [{ message: expect.stringMatching(/out of stock/) }] });
    expect((await agent.get(`/api/orders/${order.id}`)).body.order).toMatchObject({ guest: false, status: 'pending_payment' });

    const again = await agent.post('/api/orders').send({ shippingAddress: address });
    expect(again.status).toBe(201);
    expect(again.body.order.email).toBe(user.email);
    expect((await Order.findById(order.id)).status).toBe('cancelled');
    expect((await Product.findById(last.id)).stock).toBe(0);
  });

  it('starts an account bag when the account had none', async () => {
    const product = await createProduct({ sizes: [] });
    const user = await createUser();
    const agent = guest();
    await add(agent, product, 2);
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    expect((await agent.get('/api/cart')).body.totalQuantity).toBe(2);
    expect((await Cart.findOne({ userId: user._id })).items).toHaveLength(1);
  });
});

describe('a session that has run out', () => {
  it("is renewed, not shown a guest's empty bag", async () => {
    const expired = jwt.sign({ typ: 'access', id: 'x' }, process.env.JWT_SECRET, { expiresIn: -10 });
    for (const token of [expired, 'garbage']) {
      const as = (req) => req.set('Cookie', `accessToken=${token}`);
      expect((await as(request(ctx.app).get('/api/cart'))).status).toBe(401);
      expect((await as(request(ctx.app).post('/api/cart/add')).send({})).status).toBe(401);
      expect((await as(request(ctx.app).post('/api/orders')).send({ email: EMAIL, shippingAddress: address })).status).toBe(401);
    }
  });

  it('keeps its cookie as long as the sign-in, so the server can tell', async () => {
    const user = await createUser();
    const res = await guest().post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    const { accessToken, refreshToken } = cookiesSet(res);
    expect(accessToken).toMatch(/Max-Age=604800/);
    expect(refreshToken).toMatch(/Max-Age=604800/);
    // The token inside still runs out after 15 minutes.
    const { exp, iat } = jwt.decode(valueOf(accessToken));
    expect(exp - iat).toBe(15 * 60);
  });

  it('that can no longer be renewed is cleared, so they can carry on as a guest', async () => {
    const { agent, user } = await signedInAgent(ctx.app);
    user.tokenVersion += 1; // signed out everywhere, e.g. after a new password
    await user.save();
    expect((await agent.get('/api/cart')).status).toBe(401);
    expect((await agent.post('/api/auth/refresh-token')).status).toBe(401);
    expect((await agent.get('/api/cart')).status).toBe(200);
    // Likewise when only the short-lived cookie is left.
    const res = await request(ctx.app).post('/api/auth/refresh-token').set('Cookie', 'accessToken=old');
    expect(res.status).toBe(401);
    expect(valueOf(cookiesSet(res).accessToken)).toBe('');
  });
});

describe('guest checkout', () => {
  it('asks for an email address, then takes the order and the payment', async () => {
    const product = await createProduct({ sizes: [], price: 60, stock: 10 });
    const agent = guest();
    await add(agent, product, 2);
    for (const [email, message] of [
      [undefined, 'Enter your email address'],
      ['', 'Enter a valid email address'],
      ['ada@example', 'Enter a valid email address'],
    ]) {
      const refused = await agent.post('/api/orders').send({ email, shippingAddress: address });
      expect(refused.status).toBe(400);
      expect(refused.body.details).toEqual([{ field: 'email', message }]);
    }

    const res = await agent.post('/api/orders').send({ email: ' Ada@Example.com ', shippingAddress: address });
    expect(res.status).toBe(201);
    expect(res.body.checkoutUrl).toMatch(/\/checkout\/mock\?order=/);
    expect(res.body.order).toMatchObject({ email: EMAIL, guest: true, status: 'pending_payment', summary: { subtotal: 120 } });
    expect(JSON.stringify(res.body)).not.toMatch(/guestKey/);
    expect((await Product.findById(product.id)).stock).toBe(8);

    const { id } = res.body.order;
    const paid = await pay(agent, id);
    expect(paid.status).toBe(200);
    expect(paid.body.order.status).toBe('paid');
    expect((await agent.get(`/api/orders/${id}`)).body.order.status).toBe('paid');
    expect((await agent.get('/api/cart')).body.items).toEqual([]);
    expect((await Order.findById(id).lean()).userId).toBeUndefined();
  });

  it('refuses an empty bag, and more than 10 items at a time', async () => {
    const body = { email: EMAIL, shippingAddress: address };
    expect((await guest().post('/api/orders').send(body)).body.message).toMatch(/empty/);
    const agent = guest();
    for (let i = 0; i < 3; i += 1) await add(agent, await createProduct({ name: `Tee ${i}`, sizes: [] }), 4);
    const res = await agent.post('/api/orders').send(body);
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/more than 10 items need an account/);
    // A confirmed account can.
    const user = await createUser();
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    await agent.get('/api/cart');
    expect((await agent.post('/api/orders').send({ shippingAddress: address })).status).toBe(201);
  });

  it("uses an account's own address, whatever email is sent", async () => {
    const product = await createProduct({ sizes: [] });
    const { agent, user } = await signedInAgent(ctx.app);
    await add(agent, product);
    const res = await agent.post('/api/orders').send({ email: 'someone@else.com', shippingAddress: address });
    expect(res.body.order).toMatchObject({ email: user.email, guest: false });
  });

  it('lets a guest pay later, or cancel and give the stock back', async () => {
    const agent = guest();
    const { order, product } = await guestOrder(agent, { quantity: 2 });
    const again = await agent.post(`/api/orders/${order.id}/pay`).send({ paymentMethod: 'klarna' });
    expect(again.status).toBe(200);
    expect(again.body.checkoutUrl).toBeTruthy();
    expect((await agent.post(`/api/orders/${order.id}/cancel`)).body.order.status).toBe('cancelled');
    expect((await Product.findById(product.id)).stock).toBe(10);
  });

  it('replaces the order left unpaid when they check out again, even for the last one in stock', async () => {
    const product = await createProduct({ sizes: [], stock: 1 });
    const agent = guest();
    const { order: first } = await guestOrder(agent, { product });
    expect((await Product.findById(product.id)).stock).toBe(0);
    // Back from the payment page, with the bag still full.
    const res = await agent.post('/api/orders').send({ email: EMAIL, shippingAddress: address });
    expect(res.status).toBe(201);
    expect((await agent.get(`/api/orders/${first.id}`)).body.order.status).toBe('cancelled');
    expect((await Product.findById(product.id)).stock).toBe(0);
    expect(await Order.countDocuments({ status: 'pending_payment' })).toBe(1);
  });

  it('places one order when the button is pressed many times at once', async () => {
    const product = await createProduct({ sizes: [], stock: 20 });
    const agent = guest();
    await add(agent, product);
    const press = () => agent.post('/api/orders').send({ email: EMAIL, shippingAddress: address });
    const results = await Promise.all(Array.from({ length: 8 }, press));
    expect(results.some((r) => r.status === 201)).toBe(true);
    expect(results.every((r) => [201, 409].includes(r.status))).toBe(true);
    expect(await Order.countDocuments({ status: 'pending_payment' })).toBe(1);
    expect((await Product.findById(product.id)).stock).toBe(19);
  });
});

describe("who can open a guest's order", () => {
  const tryAll = async (agent, id) => [
    (await agent.get(`/api/orders/${id}`)).status,
    (await agent.post(`/api/orders/${id}/cancel`)).status,
    (await agent.post(`/api/orders/${id}/pay`).send({})).status,
    (await pay(agent, id)).status,
  ];
  const REFUSED = [404, 404, 404, 403];

  it('is the browser that placed it, and nobody who only knows its number', async () => {
    const agent = guest();
    const { order, res } = await guestOrder(agent);
    const listed = cookiesSet(res).guestOrders;
    expect(listed).toMatch(/HttpOnly/);
    expect(listed).toMatch(/Max-Age=604800/);

    expect(await tryAll(guest(), order.id)).toEqual(REFUSED);
    // Another guest with an order of their own, and a signed-in customer.
    const other = guest();
    await guestOrder(other, { email: 'other@example.com' });
    expect(await tryAll(other, order.id)).toEqual(REFUSED);
    expect(await tryAll((await signedInAgent(ctx.app)).agent, order.id)).toEqual(REFUSED);
    expect((await agent.get(`/api/orders/${order.id}`)).status).toBe(200);
    // There is no list of orders without an account.
    expect((await agent.get('/api/orders')).status).toBe(401);
  });

  it('is not given away by the bag cookie, or by a forged list', async () => {
    const agent = guest();
    const added = await add(agent, await createProduct({ sizes: [] }));
    const { order } = await guestOrder(agent);
    const bag = valueOf(cookiesSet(added).guestBag);
    const forged = (secret, payload = { typ: 'guest-orders', ids: [order.id] }) => jwt.sign(payload, secret);
    for (const cookie of [
      `guestBag=${bag}`,
      `guestOrders=${forged('guess')}`,
      // Signed with the shop's session key, but not the key for this list.
      `guestOrders=${forged(process.env.JWT_SECRET)}`,
      `guestOrders=${Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')}.${Buffer.from(JSON.stringify({ typ: 'guest-orders', ids: [order.id] })).toString('base64url')}.`,
    ]) {
      expect((await request(ctx.app).get(`/api/orders/${order.id}`).set('Cookie', cookie)).status).toBe(404);
    }
  });

  it('includes whoever opens the private link in the order email', async () => {
    const { order } = await guestOrder(guest());
    const link = guestOrderPath(order.id);
    const phone = guest();
    const opened = await phone.get(link);
    expect(opened.status).toBe(302);
    // The key is gone from the address they end up on.
    expect(opened.headers.location).toBe(`http://localhost:3000/orders/${order.id}`);
    expect((await phone.get(`/api/orders/${order.id}`)).body.order.id).toBe(order.id);

    // A key opens only its own order.
    const { order: another } = await guestOrder(guest(), { email: 'other@example.com' });
    const key = new URL(link, 'http://x').searchParams.get('key');
    for (const bad of [`/api/orders/${another.id}/open?key=${key}`, `/api/orders/${another.id}/open`, `/api/orders/${another.id}/open?key[]=${key}`]) {
      const thief = guest();
      const res = await thief.get(bad);
      expect(res.status).toBe(302);
      expect(res.headers['set-cookie']).toBeUndefined();
      expect((await thief.get(`/api/orders/${another.id}`)).status).toBe(404);
    }
  });

  it('includes the account that has proven the email address is its own, once the order is paid', async () => {
    const { order } = await guestOrder(guest());
    const confirmed = await signedInAgent(ctx.app, { email: EMAIL, emailVerified: true });
    // Anyone can type somebody's address at checkout, so unpaid orders stay out of their account.
    expect((await confirmed.agent.get('/api/orders')).body.orders).toEqual([]);
    expect((await confirmed.agent.get(`/api/orders/${order.id}`)).status).toBe(404);
    await markOrderPaid(order.id, { reference: 'pi_1' });
    expect((await confirmed.agent.get('/api/orders')).body.orders.map((o) => o.id)).toEqual([order.id]);
    expect((await confirmed.agent.get(`/api/orders/${order.id}`)).status).toBe(200);
  });

  it.each([
    ['has not confirmed it', false],
    ['was made before addresses were confirmed', undefined],
  ])('leaves out an account with that email address that %s', async (_, emailVerified) => {
    const { order } = await guestOrder(guest());
    await markOrderPaid(order.id, { reference: 'pi_1' });
    const { agent } = await signedInAgent(ctx.app, { email: EMAIL, emailVerified });
    expect((await agent.get('/api/orders')).body.orders).toEqual([]);
    expect((await agent.get(`/api/orders/${order.id}`)).status).toBe(404);
  });

  it('is forgotten by the browser when someone signs out of it', async () => {
    const agent = guest();
    const { order } = await guestOrder(agent);
    const user = await createUser();
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    expect((await agent.get(`/api/orders/${order.id}`)).status).toBe(200);
    await agent.post('/api/auth/logout');
    expect((await agent.get(`/api/orders/${order.id}`)).status).toBe(404);
  });

  it('includes the shop, which can see it was a guest but cannot pay for it', async () => {
    const { order } = await guestOrder(guest());
    const { agent } = await signedInAgent(ctx.app, { roles: ['user', 'admin'] });
    const seen = await agent.get(`/api/admin/orders/${order.id}`);
    expect(seen.body.order).toMatchObject({ guest: true, email: EMAIL });
    expect(JSON.stringify(seen.body)).not.toMatch(/guestKey/);
    expect((await agent.post(`/api/orders/${order.id}/pay`).send({})).status).toBe(403);
  });
});

describe('order emails to guests', () => {
  it('link straight to the order, and go out only once it is paid', async () => {
    const agent = guest();
    const { order } = await guestOrder(agent);
    expect(mailSpy).not.toHaveBeenCalled();
    await pay(agent, order.id);
    for (let i = 0; i < 100 && !mailSpy.mock.calls.length; i += 1) await new Promise((r) => setTimeout(r, 10));
    const [email] = mailSpy.mock.calls.find(([m]) => m.to === EMAIL);
    const link = `http://localhost:3000${guestOrderPath(order.id)}`;
    expect(email.text).toContain(link);
    expect(email.html).toContain(link);
    const phone = guest();
    await phone.get(link.replace('http://localhost:3000', ''));
    expect((await phone.get(`/api/orders/${order.id}`)).body.order.status).toBe('paid');
  });
});
