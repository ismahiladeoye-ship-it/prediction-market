const request = require('supertest');
const Product = require('../api/models/productModel');
const Order = require('../api/models/orderModel');
const GuestCart = require('../api/models/guestCartModel');
const Subscriber = require('../api/models/subscriberModel');
const DiscountCode = require('../api/models/discountCodeModel');
const mailer = require('../api/services/mailer');
const { resetConfig } = require('../api/config/env');
const { stripeProvider } = require('../api/services/payments');
const { markOrderPaid, changeStatus, releaseExpiredOrders } = require('../api/services/orders');
const { useTestApp, createUser, signedInAgent, createProduct, STRONG_PASSWORD } = require('./helpers/setup');

const ctx = useTestApp();

const address = { fullName: 'Ada Lovelace', line1: '12 Analytical Street', city: 'London', postalCode: 'N1 9GU', country: 'GB', phone: '+44 20 7946 0958' };
const EMAIL = 'ada@example.com';
// The shop's own terms, without the test settings' tax and £20 delivery.
const PRICES = { TAX_RATE: '0', SHIPPING_STANDARD: '2.99', FREE_SHIPPING_THRESHOLD: '50' };
const saved = {};

let mailSpy;
beforeAll(() => {
  Object.keys(PRICES).forEach((k) => (saved[k] = process.env[k]));
  Object.assign(process.env, PRICES);
  resetConfig();
});
afterAll(() => {
  Object.assign(process.env, saved);
  resetConfig();
});
beforeEach(() => {
  mailSpy = jest.spyOn(mailer, 'sendMail').mockResolvedValue({ delivered: true });
});
afterEach(() => mailSpy.mockRestore());

const settle = () => new Promise((r) => setTimeout(r, 50));
const guest = () => request.agent(ctx.app);
const add = (agent, product, quantity = 1, size = '') => agent.post('/api/cart/add').send({ productId: product.id, quantity, size });
const join = async (agent, email = EMAIL) => {
  const res = await agent.post('/api/newsletter').send({ email });
  expect(res.status).toBe(200);
  return res.body.discount;
};
const bagOf = async (agent) => (await agent.get('/api/cart')).body;
const placeOrder = (agent, email = EMAIL) => agent.post('/api/orders').send({ email, shippingAddress: address });
const pay = (agent, orderId) => agent.post(`/api/payments/mock/${orderId}/complete`);
const setOffer = async (offer) => {
  const { agent } = await signedInAgent(ctx.app, { roles: ['admin'] });
  const res = await agent.put('/api/admin/offer').send({ on: true, percent: 10, maxOff: 10, days: 30, ...offer });
  expect(res.status).toBe(200);
  return agent;
};
const DAY_MS = 24 * 60 * 60 * 1000;

describe('joining the mailing list', () => {
  it('gives a code that is already on the bag when something goes in it', async () => {
    const agent = guest();
    const discount = await join(agent);
    expect(discount).toMatchObject({ percent: 10, maxOff: 10, emailed: true });
    expect(discount.code).toMatch(/^GIS10-[A-HJKMNP-Z2-9]{6}$/);
    const days = (new Date(discount.expiresAt) - Date.now()) / DAY_MS;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThan(31.1);
    expect(await bagOf(agent)).toMatchObject({ items: [], discountCode: discount.code, discountProblem: null, summary: { discount: 0, total: 0 } });

    const product = await createProduct({ sizes: [], price: 75 });
    expect((await add(agent, product)).body).toMatchObject({
      discountCode: discount.code,
      discountProblem: null,
      summary: { subtotal: 75, discount: 7.5, shipping: 0, total: 67.5 },
    });
  });

  it('works on a bag that is already full, and keeps to the limit', async () => {
    const agent = guest();
    await add(agent, await createProduct({ sizes: [], price: 245 }));
    await join(agent);
    expect((await bagOf(agent)).summary).toMatchObject({ subtotal: 245, discount: 10, total: 235 });
  });

  it('takes the whole percentage when the owner sets no limit', async () => {
    await setOffer({ percent: 15, maxOff: null, days: 7 });
    const agent = guest();
    await add(agent, await createProduct({ sizes: [], price: 245 }));
    const discount = await join(agent);
    expect(discount).toMatchObject({ percent: 15, maxOff: null });
    expect(discount.code).toMatch(/^GIS15-/);
    expect((await bagOf(agent)).summary).toMatchObject({ discount: 36.75, total: 208.25 });
  });

  it('judges free delivery by the price before the discount, and rounds to the penny', async () => {
    const agent = guest();
    await join(agent);
    const product = await createProduct({ sizes: [], price: 50 });
    expect((await add(agent, product)).body.summary).toMatchObject({ discount: 5, shipping: 0, total: 45 });
    const small = guest();
    await join(small, 'small@example.com');
    const cap = await createProduct({ sizes: [], price: 24.99 });
    expect((await add(small, cap)).body.summary).toMatchObject({ discount: 2.5, shipping: 2.99, total: 25.48 });
  });

  it('answers the same way for an address already on the list, with a fresh code', async () => {
    const first = await join(guest());
    const second = await join(guest());
    expect(second.code).not.toBe(first.code);
    expect(Object.keys(second)).toEqual(Object.keys(first));
    expect(await Subscriber.countDocuments({ email: EMAIL })).toBe(1);
  });

  it('gives no code while the offer is off, or to a customer who has already ordered', async () => {
    const product = await createProduct({ sizes: [] });
    const customer = await signedInAgent(ctx.app);
    await add(customer.agent, product);
    await pay(customer.agent, (await placeOrder(customer.agent)).body.order.id);
    expect(await join(customer.agent, customer.user.email)).toBeNull();
    expect(await bagOf(customer.agent)).toMatchObject({ discountCode: null, discountProblem: null });

    await setOffer({ on: false });
    const agent = guest();
    expect(await join(agent)).toBeNull();
    expect(await GuestCart.countDocuments()).toBe(0);
    expect(await DiscountCode.countDocuments()).toBe(0);
    expect(await Subscriber.countDocuments()).toBe(2);
  });

  it('records which form was used and refuses made-up ones', async () => {
    const body = { email: EMAIL, source: 'popup' };
    expect((await request(ctx.app).post('/api/newsletter').send(body)).status).toBe(200);
    expect(await Subscriber.findOne({ email: EMAIL }).lean()).toMatchObject({ source: 'popup' });
    expect(
      (
        await request(ctx.app)
          .post('/api/newsletter')
          .send({ ...body, source: 'anything' })
      ).status
    ).toBe(400);
  });
});

describe('a code on the bag', () => {
  it('can be typed in by hand, taken off again, and moved to another browser', async () => {
    const { code } = await join(guest());
    const agent = guest();
    const product = await createProduct({ sizes: [], price: 75 });
    expect((await agent.post('/api/cart/discount').send({ code })).body.message).toBe('Your bag is empty');
    await add(agent, product);
    const typed = await agent.post('/api/cart/discount').send({ code: ` ${code.toLowerCase().replace('-', ' - ')} ` });
    expect(typed.status).toBe(200);
    expect(typed.body).toMatchObject({ discountCode: code, summary: { discount: 7.5, total: 67.5 } });
    const removed = await agent.delete('/api/cart/discount');
    expect(removed.body).toMatchObject({ discountCode: null, summary: { discount: 0, total: 75 } });
    expect((await agent.delete('/api/cart/discount')).status).toBe(200);
  });

  it('says what is wrong with a bad code and leaves the bag as it was', async () => {
    const agent = guest();
    await add(agent, await createProduct({ sizes: [], price: 75 }));
    const wrong = await agent.post('/api/cart/discount').send({ code: 'GIS10-NOTONE' });
    expect(wrong.status).toBe(400);
    expect(wrong.body).toMatchObject({ message: "We don't recognise that code. Check it and try again.", details: [{ field: 'code' }] });
    expect((await agent.post('/api/cart/discount').send({ code: '  ' })).body.details[0].message).toBe('Enter your code');
    expect((await agent.post('/api/cart/discount').send({ code: { $ne: null } })).status).toBe(400);
    expect(await bagOf(agent)).toMatchObject({ discountCode: null, summary: { discount: 0, total: 75 } });
  });

  it('follows the shopper when they sign in', async () => {
    const agent = guest();
    const product = await createProduct({ sizes: [], price: 75 });
    await add(agent, product);
    const { code } = await join(agent);
    const user = await createUser();
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    expect(await bagOf(agent)).toMatchObject({ guest: false, totalQuantity: 1, discountCode: code, summary: { total: 67.5 } });
    expect(await GuestCart.countDocuments()).toBe(0);
  });

  it('a code alone moves too, when nothing is in the bag yet', async () => {
    const agent = guest();
    const { code } = await join(agent);
    const user = await createUser();
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    expect(await bagOf(agent)).toMatchObject({ guest: false, items: [], discountCode: code });
  });

  it('stops working after its last day, and the order is refused, not charged more', async () => {
    const agent = guest();
    const product = await createProduct({ sizes: [], price: 75, stock: 3 });
    await add(agent, product);
    const { code } = await join(agent);
    await DiscountCode.updateOne({ code }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await bagOf(agent)).toMatchObject({ discountCode: code, discountProblem: 'That code has expired.', summary: { discount: 0, total: 75 } });
    const refused = await placeOrder(agent);
    expect(refused.status).toBe(409);
    expect(refused.body).toMatchObject({ message: 'That code has expired. Remove it to carry on.', details: [{ field: 'discountCode' }] });
    expect((await Product.findById(product.id)).stock).toBe(3);
    await agent.delete('/api/cart/discount');
    expect((await placeOrder(agent)).body.order.summary.total).toBe(75);
  });
});

describe('ordering with a code', () => {
  // A guest with a code on a £75 item, as far as the payment page.
  const order = async ({ agent = guest(), email = EMAIL, product, quantity = 1 } = {}) => {
    await add(agent, product || (await createProduct({ sizes: [], price: 75 })), quantity);
    const { code } = await join(agent, email);
    const res = await placeOrder(agent, email);
    expect(res.status).toBe(201);
    return { agent, code, order: res.body.order };
  };
  const holder = async (code) => (await DiscountCode.findOne({ code })).orderId;

  it('charges the discounted total and uses the code up', async () => {
    const { agent, code, order: placed } = await order();
    expect(placed).toMatchObject({ discountCode: code, summary: { subtotal: 75, discount: 7.5, shipping: 0, total: 67.5 } });
    expect(String(await holder(code))).toBe(placed.id);
    await pay(agent, placed.id);
    expect(await bagOf(agent)).toMatchObject({ items: [], discountCode: null });

    // Nobody else can use it now.
    const other = guest();
    await add(other, await createProduct({ sizes: [] }));
    const again = await other.post('/api/cart/discount').send({ code });
    expect(again.status).toBe(400);
    expect(again.body.message).toBe('That code has already been used.');
    const stored = await Order.findById(placed.id).lean();
    expect(stored.amounts).toMatchObject({ subtotalCents: 7500, discountCents: 750, totalCents: 6750 });
  });

  it('shows the discount in the emails to the customer and the owner', async () => {
    process.env.NOTIFY_EMAIL = 'owner@example.com';
    resetConfig();
    try {
      const { agent, order: placed } = await order();
      await pay(agent, placed.id);
      await settle();
      for (const to of [EMAIL, 'owner@example.com']) {
        const mail = mailSpy.mock.calls.map(([m]) => m).find((m) => m.to === to && m.subject.includes(placed.orderNumber));
        expect(mail.text).toContain('Discount  −£7.50');
        expect(mail.text).toContain('Total  £67.50');
      }
    } finally {
      delete process.env.NOTIFY_EMAIL;
      resetConfig();
    }
  });

  it('is still there for a shopper who comes back from the payment page', async () => {
    const { agent, code, order: first } = await order();
    expect(await bagOf(agent)).toMatchObject({ discountCode: code, discountProblem: null, summary: { total: 67.5 } });
    const second = await placeOrder(agent);
    expect(second.status).toBe(201);
    expect(second.body.order.summary.total).toBe(67.5);
    expect((await Order.findById(first.id)).status).toBe('cancelled');
    expect(String(await holder(code))).toBe(second.body.order.id);
  });

  it('can be used again when the order is cancelled, refunded or never paid', async () => {
    const cancelled = await order();
    await cancelled.agent.post(`/api/orders/${cancelled.order.id}/cancel`);
    expect(await holder(cancelled.code)).toBeUndefined();

    const refunded = await order({ email: 'refund@example.com' });
    await pay(refunded.agent, refunded.order.id);
    await changeStatus(await Order.findById(refunded.order.id), 'refunded');
    expect(await holder(refunded.code)).toBeUndefined();
    await add(refunded.agent, await createProduct({ sizes: [], price: 75 }));
    expect((await refunded.agent.post('/api/cart/discount').send({ code: refunded.code })).body.summary.total).toBe(67.5);

    const abandoned = await order({ email: 'gone@example.com' });
    await releaseExpiredOrders(new Date(Date.now() + 60 * 60 * 1000));
    expect((await Order.findById(abandoned.order.id)).status).toBe('cancelled');
    expect(await holder(abandoned.code)).toBeUndefined();
  });

  it('stands when the payment arrives late, whoever has the code by then', async () => {
    const late = await order();
    await late.agent.post(`/api/orders/${late.order.id}/cancel`);
    const paid = await markOrderPaid(late.order.id, { reference: 'pi_late', amountTotal: 6750 });
    expect(paid).toMatchObject({ status: 'paid', attention: undefined });
    expect(String(await holder(late.code))).toBe(late.order.id);
  });

  it('goes to one order only when two are placed at the same moment', async () => {
    const product = await createProduct({ sizes: [], price: 75, stock: 5 });
    const { code } = await join(guest());
    const shoppers = [guest(), guest()];
    for (const agent of shoppers) {
      await add(agent, product);
      expect((await agent.post('/api/cart/discount').send({ code })).status).toBe(200);
    }
    const results = await Promise.all(shoppers.map((agent, i) => placeOrder(agent, `shopper${i}@example.com`)));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409).body.message).toBe('That code has already been used. Remove it to carry on.');
    expect(await Order.countDocuments({ status: 'pending_payment' })).toBe(1);
    expect((await Product.findById(product.id)).stock).toBe(4);
  });

  it('works on a first order only, by account or by email address', async () => {
    const first = await order();
    await pay(first.agent, first.order.id);

    // The same address again, without an account: only known once they give it.
    const again = guest();
    await add(again, await createProduct({ sizes: [], price: 75 }));
    await join(again, 'another@example.com');
    const refused = await placeOrder(again);
    expect(refused.status).toBe(409);
    expect(refused.body.message).toBe('That code is for a first order only. Remove it to carry on.');

    // An account that has ordered is told in the bag.
    const customer = await signedInAgent(ctx.app);
    await add(customer.agent, await createProduct({ sizes: [] }));
    await pay(customer.agent, (await placeOrder(customer.agent)).body.order.id);
    await add(customer.agent, await createProduct({ sizes: [], price: 75 }));
    const { code } = await join(guest(), 'third@example.com');
    const told = await customer.agent.post('/api/cart/discount').send({ code });
    expect(told.status).toBe(400);
    expect(told.body.message).toBe('That code is for a first order only.');
  });

  it('is given back when the payment page will not open', async () => {
    const agent = guest();
    const product = await createProduct({ sizes: [], price: 75, stock: 2 });
    await add(agent, product);
    const { code } = await join(agent);
    Object.assign(process.env, { PAYMENT_PROVIDER: 'stripe', STRIPE_SECRET_KEY: 'sk_test_dummy' });
    resetConfig();
    stripeProvider.setClient({ checkout: { sessions: { create: jest.fn().mockRejectedValue(new Error('down')) } } });
    try {
      expect((await placeOrder(agent)).status).toBe(502);
    } finally {
      Object.assign(process.env, { PAYMENT_PROVIDER: 'mock', STRIPE_SECRET_KEY: '' });
      resetConfig();
    }
    expect(await holder(code)).toBeUndefined();
    expect((await Product.findById(product.id)).stock).toBe(2);
    expect((await placeOrder(agent)).status).toBe(201);
  });
});

describe('what Stripe is asked to charge', () => {
  const sent = [];
  beforeAll(() => {
    Object.assign(process.env, { PAYMENT_PROVIDER: 'stripe', STRIPE_SECRET_KEY: 'sk_test_dummy' });
    resetConfig();
    stripeProvider.setClient({
      checkout: { sessions: { create: async (p) => (sent.push(p), { id: 'cs_test', url: 'https://checkout.stripe.com/c/pay/x' }) } },
    });
  });
  afterAll(() => {
    Object.assign(process.env, { PAYMENT_PROVIDER: 'mock', STRIPE_SECRET_KEY: '' });
    resetConfig();
  });
  const totalOf = (p) => p.line_items.reduce((n, l) => n + l.price_data.unit_amount * l.quantity, 0);

  it('shares the discount over the items and adds up to the order total', async () => {
    const agent = guest();
    await add(agent, await createProduct({ name: 'Cap', sizes: [], price: 24.99 }), 3);
    await add(agent, await createProduct({ name: 'Trainers', sizes: ['9'], price: 9.99 }), 1, '9');
    await join(agent);
    const res = await placeOrder(agent);
    // 84.96 less 10% (8.50): delivery is free.
    expect(res.body.order.summary).toMatchObject({ subtotal: 84.96, discount: 8.5, total: 76.46 });
    const params = sent.at(-1);
    expect(totalOf(params)).toBe(7646);
    expect(params.line_items.map((l) => [l.price_data.product_data.name, l.quantity, l.price_data.unit_amount])).toEqual([
      ['Cap × 3', 1, 6747],
      ['Trainers (size 9)', 1, 899],
    ]);
    expect(params.line_items[0].price_data.product_data.description).toBe('Price after your discount');
  });

  it('is exact to the penny for any bag', async () => {
    let seed = 7;
    const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
    for (let run = 0; run < 400; run += 1) {
      const items = Array.from({ length: 1 + random(6) }, (_, i) => {
        const unitPriceCents = 1 + random(random(2) ? 300 : 90000);
        const quantity = 1 + random(5);
        return { name: `Item ${i}`, quantity, unitPriceCents, lineTotalCents: unitPriceCents * quantity };
      });
      const subtotalCents = items.reduce((n, i) => n + i.lineTotalCents, 0);
      const discountCents = Math.round((subtotalCents * (1 + random(50))) / 100);
      const shippingCents = random(2) * 299;
      const totalCents = subtotalCents - discountCents + shippingCents;
      const order = new Order({
        items,
        currency: 'gbp',
        amounts: { subtotalCents, discountCents, taxCents: 0, shippingCents, totalCents },
        reservationExpiresAt: new Date(),
      });
      await stripeProvider.createCheckout(order);
      const params = sent.at(-1);
      expect(totalOf(params)).toBe(totalCents);
      expect(Math.min(...params.line_items.map((l) => l.price_data.unit_amount))).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('the code email', () => {
  const emailed = () => mailSpy.mock.calls.map(([m]) => m).find((m) => m.to === EMAIL);
  const linkIn = (mail) => new URL(mail.text.match(/Unsubscribe: (\S+)/)[1]);

  it('has the code, its terms and a way to unsubscribe', async () => {
    const { code, expiresAt } = await join(guest());
    await settle();
    const mail = emailed();
    expect(mail.subject).toBe(`Your 10% off code: ${code}`);
    expect(mail.text).toContain(code);
    expect(mail.html).toContain(code);
    const day = new Date(expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    expect(mail.text).toContain(`It works once, takes up to £10 off and lasts until ${day}.`);
    expect(linkIn(mail).pathname).toBe('/unsubscribe');
    expect(mail.html).toContain('>Unsubscribe</a>');
    expect(mail.unsubscribeUrl).toBe(linkIn(mail).toString());
  });

  it('unsubscribes from the button, not by opening the link, and only with its own key', async () => {
    await join(guest());
    await settle();
    const { id, key } = Object.fromEntries(linkIn(emailed()).searchParams);
    const unsubscribe = (body) => request(ctx.app).post('/api/newsletter/unsubscribe').send(body);
    await join(guest(), 'someone.else@example.com');
    const other = await Subscriber.findOne({ email: 'someone.else@example.com' });
    expect((await unsubscribe({ id: other.id, key })).status).toBe(400);
    expect((await unsubscribe({ id, key: '' })).status).toBe(400);
    expect((await unsubscribe({ id: 'nope', key })).status).toBe(400);
    expect((await Subscriber.findById(id)).unsubscribedAt).toBeUndefined();

    expect((await unsubscribe({ id, key })).body.message).toMatch(/^You've been unsubscribed/);
    const when = (await Subscriber.findById(id)).unsubscribedAt;
    expect(when).toBeInstanceOf(Date);
    expect((await unsubscribe({ id, key })).status).toBe(200);
    expect((await Subscriber.findById(id)).unsubscribedAt).toEqual(when);
    expect((await Subscriber.findById(other.id)).unsubscribedAt).toBeUndefined();

    // Signing up again puts them back.
    await join(guest());
    expect((await Subscriber.findById(id)).unsubscribedAt).toBeUndefined();
  });

  it('a failed email is not an error for the shopper', async () => {
    mailSpy.mockRejectedValue(new Error('mail server down'));
    expect((await join(guest())).code).toMatch(/^GIS10-/);
    await settle();
  });
});

describe('the offer in the admin', () => {
  it('is on the public shop details only while it is on', async () => {
    const publicOffer = async () => (await request(ctx.app).get('/api/site/business')).body.welcomeOffer;
    expect(await publicOffer()).toEqual({ percent: 10, maxOff: 10, days: 30 });
    const admin = await setOffer({ percent: 20, maxOff: null, days: 14 });
    expect(await publicOffer()).toEqual({ percent: 20, maxOff: null, days: 14 });
    await admin.put('/api/admin/offer').send({ on: false, percent: 20, maxOff: null, days: 14 });
    expect(await publicOffer()).toBeNull();
    expect((await admin.get('/api/admin/offer')).body.offer).toEqual({ on: false, percent: 20, maxOff: null, days: 14 });
  });

  it('can be changed by admins only, within sensible limits', async () => {
    const offer = { on: true, percent: 10, maxOff: 10, days: 30 };
    expect((await request(ctx.app).put('/api/admin/offer').send(offer)).status).toBe(401);
    const customer = await signedInAgent(ctx.app);
    expect((await customer.agent.put('/api/admin/offer').send(offer)).status).toBe(403);
    expect((await customer.agent.get('/api/admin/offer')).status).toBe(403);
    const { agent } = await signedInAgent(ctx.app, { roles: ['admin'] });
    for (const bad of [{ percent: 0 }, { percent: 51 }, { percent: 7.5 }, { maxOff: 0 }, { days: 0 }, { days: 400 }, { on: 'yes' }, { extra: 1 }]) {
      expect((await agent.put('/api/admin/offer').send({ ...offer, ...bad })).status).toBe(400);
    }
  });

  it('leaves codes already given out as they were promised', async () => {
    const agent = guest();
    await add(agent, await createProduct({ sizes: [], price: 75 }));
    await join(agent);
    await setOffer({ on: false, percent: 5 });
    expect((await bagOf(agent)).summary.discount).toBe(7.5);
  });

  it('counts what the codes have done, here and in the order book', async () => {
    const agent = guest();
    await add(agent, await createProduct({ sizes: [], price: 75 }));
    await join(agent);
    const { order } = (await placeOrder(agent)).body;
    const admin = await setOffer({});
    expect((await admin.get('/api/admin/offer')).body.used).toEqual({ orders: 0, off: 0 });
    await pay(agent, order.id);
    expect((await admin.get('/api/admin/offer')).body.used).toEqual({ orders: 1, off: 7.5 });
    expect((await admin.get('/api/admin/order-book')).body.summary).toMatchObject({ productSales: 75, discounts: 7.5, delivery: 0, total: 67.5 });
    expect((await admin.get(`/api/admin/orders/${order.id}`)).body.order).toMatchObject({ discountCode: order.discountCode, summary: { discount: 7.5 } });
  });
});
