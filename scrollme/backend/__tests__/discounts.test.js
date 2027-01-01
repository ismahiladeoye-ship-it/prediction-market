const request = require('supertest');
const Product = require('../api/models/productModel');
const Order = require('../api/models/orderModel');
const GuestCart = require('../api/models/guestCartModel');
const Subscriber = require('../api/models/subscriberModel');
const DiscountCode = require('../api/models/discountCodeModel');
const mailer = require('../api/services/mailer');
const { resetConfig } = require('../api/config/env');
const { stripeProvider } = require('../api/services/payments');
const { applyDiscount, computeTotals } = require('../api/services/pricing');
const { markOrderPaid, changeStatus, releaseExpiredOrders } = require('../api/services/orders');
const { useTestApp, createUser, signedInAgent, createProduct, changeOffer, createOfferProduct, STRONG_PASSWORD } = require('./helpers/setup');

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
const DAY_MS = 24 * 60 * 60 * 1000;

describe('joining the mailing list', () => {
  it('gives a code that is already on the bag when something goes in it', async () => {
    const agent = guest();
    const product = await createOfferProduct();
    const discount = await join(agent);
    expect(discount).toMatchObject({ percent: 10, maxOff: null, emailed: true });
    expect(discount.code).toMatch(/^GIS10-[A-HJKMNP-Z2-9]{6}$/);
    const days = (new Date(discount.expiresAt) - Date.now()) / DAY_MS;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThan(31.1);
    expect(await bagOf(agent)).toMatchObject({
      items: [],
      discountCode: discount.code,
      discountPercent: 10,
      discountProblem: null,
      summary: { discount: 0, total: 0 },
    });
    expect((await add(agent, product)).body).toMatchObject({
      items: [{ price: 75, discount: 7.5 }],
      discountCode: discount.code,
      discountProblem: null,
      summary: { subtotal: 75, discount: 7.5, shipping: 0, total: 67.5 },
    });
  });

  it('works on a bag that is already full, and keeps to a limit the owner has set', async () => {
    const agent = guest();
    await add(agent, await createOfferProduct({ price: 245 }));
    await changeOffer({ percent: 15, maxOff: 10, days: 7 });
    const discount = await join(agent);
    expect(discount).toMatchObject({ percent: 15, maxOff: 10 });
    expect(discount.code).toMatch(/^GIS15-/);
    expect((await bagOf(agent)).summary).toMatchObject({ subtotal: 245, discount: 10, total: 235 });
  });

  it('judges free delivery by the price before the discount, and rounds to the penny', async () => {
    const product = await createOfferProduct({ price: 50 });
    const cap = await createOfferProduct({ price: 24.99 });
    const agent = guest();
    await join(agent);
    expect((await add(agent, product)).body.summary).toMatchObject({ discount: 5, shipping: 0, total: 45 });
    const small = guest();
    await join(small, 'small@example.com');
    expect((await add(small, cap)).body.summary).toMatchObject({ discount: 2.5, shipping: 2.99, total: 25.48 });
  });

  it('answers the same way for an address already on the list, with a fresh code', async () => {
    await createOfferProduct();
    const first = await join(guest());
    const second = await join(guest());
    expect(second.code).not.toBe(first.code);
    expect(Object.keys(second)).toEqual(Object.keys(first));
    expect(await Subscriber.countDocuments({ email: EMAIL })).toBe(1);
  });

  it('gives no code while the offer is off, or when nothing in it can be bought', async () => {
    const product = await createOfferProduct();
    await changeOffer({ on: false });
    expect(await join(guest())).toBeNull();
    await changeOffer({ on: true });
    for (const change of [{ stock: 0 }, { stock: 5, isActive: false }, { isActive: true, priceOnRequest: true }]) {
      await Product.updateOne({ _id: product.id }, { $set: change });
      expect(await join(guest())).toBeNull();
    }
    expect(await GuestCart.countDocuments()).toBe(0);
    expect(await DiscountCode.countDocuments()).toBe(0);
    expect(await Subscriber.countDocuments()).toBe(1);
    await Product.updateOne({ _id: product.id }, { $set: { priceOnRequest: false } });
    expect(await join(guest())).toMatchObject({ percent: 10 });
  });

  it('gives no second code to an account that has used one', async () => {
    const product = await createOfferProduct();
    const customer = await signedInAgent(ctx.app);
    const buy = async () => {
      await add(customer.agent, product);
      await pay(customer.agent, (await placeOrder(customer.agent)).body.order.id);
    };
    // Someone who has only bought at full price still gets one.
    await buy();
    expect(await join(customer.agent, customer.user.email)).toMatchObject({ percent: 10 });
    await buy();
    expect(await join(customer.agent, customer.user.email)).toBeNull();
    expect(await bagOf(customer.agent)).toMatchObject({ discountCode: null, discountProblem: null });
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
  it('takes money off the products in the offer, and nothing off the rest', async () => {
    const agent = guest();
    await add(agent, await createProduct({ name: 'Hoodie', sizes: [], price: 60 }));
    await add(agent, await createOfferProduct(), 2);
    await join(agent);
    expect(await bagOf(agent)).toMatchObject({
      items: [
        { name: 'Hoodie', lineTotal: 60, discount: 0 },
        { name: 'Trainers', lineTotal: 150, discount: 15 },
      ],
      summary: { subtotal: 210, discount: 15, total: 195 },
    });
  });

  it('waits on a bag with nothing from the offer in it, and is not used up by that order', async () => {
    const product = await createOfferProduct();
    const agent = guest();
    await add(agent, await createProduct({ sizes: [], price: 60 }));
    const { code } = await join(agent);
    const waiting = { discountCode: code, discountPercent: 10, discountProblem: null };
    expect(await bagOf(agent)).toMatchObject({ ...waiting, summary: { discount: 0, total: 60 } });
    const { order } = (await placeOrder(agent)).body;
    expect(order).toMatchObject({ discountCode: null, summary: { discount: 0, total: 60 } });
    await pay(agent, order.id);
    expect((await DiscountCode.findOne({ code })).orderId).toBeUndefined();
    expect(await bagOf(agent)).toMatchObject({ items: [], ...waiting });
    await add(agent, product);
    expect((await placeOrder(agent)).body.order).toMatchObject({ discountCode: code, summary: { discount: 7.5, total: 67.5 } });
  });

  it('works on what it was given out for and on whatever joins the offer later', async () => {
    const first = await createOfferProduct({ name: 'First' });
    const agent = guest();
    await add(agent, first);
    await join(agent);
    const second = await createProduct({ name: 'Second', sizes: [], price: 40 });
    await add(agent, second);
    const discounts = async () => (await bagOf(agent)).items.map((i) => [i.name, i.discount]);
    expect(await discounts()).toEqual([['First', 7.5], ['Second', 0]]); // prettier-ignore
    await changeOffer({ productIds: [second.id] });
    expect(await discounts()).toEqual([['First', 7.5], ['Second', 4]]); // prettier-ignore
    await changeOffer({ on: false });
    expect(await discounts()).toEqual([['First', 7.5], ['Second', 0]]); // prettier-ignore
  });

  it('can be typed in by hand, taken off again, and moved to another browser', async () => {
    const product = await createOfferProduct();
    const { code } = await join(guest());
    const agent = guest();
    expect((await agent.post('/api/cart/discount').send({ code })).body.message).toBe('Your bag is empty');
    await add(agent, product);
    const typed = await agent.post('/api/cart/discount').send({ code: ` ${code.toLowerCase().replace('-', ' - ')} ` });
    expect(typed.status).toBe(200);
    expect(typed.body).toMatchObject({ discountCode: code, summary: { discount: 7.5, total: 67.5 } });
    const removed = await agent.delete('/api/cart/discount');
    expect(removed.body).toMatchObject({ discountCode: null, discountPercent: null, summary: { discount: 0, total: 75 } });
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
    await add(agent, await createOfferProduct());
    const { code } = await join(agent);
    const user = await createUser();
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    expect(await bagOf(agent)).toMatchObject({ guest: false, totalQuantity: 1, discountCode: code, summary: { total: 67.5 } });
    expect(await GuestCart.countDocuments()).toBe(0);
  });

  it('a code alone moves too, when nothing is in the bag yet', async () => {
    await createOfferProduct();
    const agent = guest();
    const { code } = await join(agent);
    const user = await createUser();
    await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
    expect(await bagOf(agent)).toMatchObject({ guest: false, items: [], discountCode: code });
  });

  it('stops working after its last day, and the order is refused, not charged more', async () => {
    const agent = guest();
    const product = await createOfferProduct({ stock: 3 });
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

  it('is not mentioned once it has run out, when it would have taken nothing off', async () => {
    await createOfferProduct();
    const agent = guest();
    await add(agent, await createProduct({ sizes: [], price: 60 }));
    const { code } = await join(agent);
    await DiscountCode.updateOne({ code }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const silent = { discountCode: null, discountPercent: null, discountProblem: null, summary: { total: 60 } };
    expect(await bagOf(agent)).toMatchObject(silent);
    await DiscountCode.deleteOne({ code }); // as happens 90 days later
    expect(await bagOf(agent)).toMatchObject(silent);
    expect((await placeOrder(agent)).status).toBe(201);
  });
});

describe('ordering with a code', () => {
  // A guest with a code on a £75 item, as far as the payment page.
  const order = async ({ agent = guest(), email = EMAIL, product, quantity = 1 } = {}) => {
    await add(agent, product || (await createOfferProduct()), quantity);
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
    await add(other, await createOfferProduct());
    const again = await other.post('/api/cart/discount').send({ code });
    expect(again.status).toBe(400);
    expect(again.body.message).toBe('That code has already been used.');
    const stored = await Order.findById(placed.id).lean();
    expect(stored.amounts).toMatchObject({ subtotalCents: 7500, discountCents: 750, totalCents: 6750 });
    expect(stored.items[0].discountCents).toBe(750);
    expect(placed.items[0]).toMatchObject({ lineTotal: 75, discount: 7.5 });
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
    await add(refunded.agent, await createOfferProduct());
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
    const product = await createOfferProduct({ stock: 5 });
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

  it('is one each, by account or by email address', async () => {
    const first = await order();
    await pay(first.agent, first.order.id);

    // The same address again, without an account: only known once they give it.
    const again = guest();
    await add(again, await createOfferProduct());
    await join(again, 'another@example.com');
    const refused = await placeOrder(again);
    expect(refused.status).toBe(409);
    expect(refused.body.message).toBe("You've already used one of our codes. Remove it to carry on.");

    // An account that has used one is told in the bag.
    const customer = await signedInAgent(ctx.app);
    await add(customer.agent, await createOfferProduct());
    await join(customer.agent, customer.user.email);
    await pay(customer.agent, (await placeOrder(customer.agent)).body.order.id);
    await add(customer.agent, await createOfferProduct());
    const { code } = await join(guest(), 'third@example.com');
    const told = await customer.agent.post('/api/cart/discount').send({ code });
    expect(told.status).toBe(400);
    expect(told.body.message).toBe("You've already used one of our codes.");
  });

  it('is given back when the payment page will not open', async () => {
    const agent = guest();
    const product = await createOfferProduct({ stock: 2 });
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

  it('takes the discount off the items it is for, and adds up to the order total', async () => {
    const agent = guest();
    await add(agent, await createOfferProduct({ name: 'Cap', price: 24.99 }), 3);
    await add(agent, await createProduct({ name: 'Socks', sizes: [], price: 7.5 }), 2);
    await add(agent, await createOfferProduct({ sizes: ['9'], price: 9.99 }), 1, '9');
    await join(agent);
    const res = await placeOrder(agent);
    // 10% of 84.96 is 8.50; the socks are full price, and delivery is free.
    expect(res.body.order.summary).toMatchObject({ subtotal: 99.96, discount: 8.5, total: 91.46 });
    const params = sent.at(-1);
    expect(totalOf(params)).toBe(9146);
    expect(params.line_items.map((l) => [l.price_data.product_data.name, l.quantity, l.price_data.unit_amount])).toEqual([
      ['Cap × 3', 1, 6747],
      ['Socks', 2, 750],
      ['Trainers (size 9)', 1, 899],
    ]);
    expect(params.line_items.map((l) => l.price_data.product_data.description)).toEqual(['Price after your discount', undefined, 'Price after your discount']);
  });

  it('is exact to the penny for any bag', async () => {
    let seed = 7;
    const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
    for (let run = 0; run < 400; run += 1) {
      const lines = Array.from({ length: 1 + random(6) }, (_, i) => {
        const unitPriceCents = 1 + random(random(2) ? 300 : 90000);
        const quantity = 1 + random(5);
        return { productId: `p${i}`, name: `Item ${i}`, quantity, unitPriceCents, lineTotalCents: unitPriceCents * quantity };
      });
      const discount = {
        percent: 1 + random(50),
        maxOffCents: random(2) ? 1 + random(3000) : undefined,
        productIds: new Set(lines.filter(() => random(2)).map((l) => l.productId)),
      };
      const items = applyDiscount(lines, discount);
      const amounts = computeTotals(items);
      const inOffer = items.filter((i) => discount.productIds.has(i.productId));
      const fullPrice = inOffer.reduce((n, i) => n + i.lineTotalCents, 0);
      expect(amounts.discountCents).toBe(Math.min(Math.round((fullPrice * discount.percent) / 100), discount.maxOffCents ?? Infinity));
      expect(items.filter((i) => !inOffer.includes(i) && i.discountCents !== 0)).toEqual([]);
      const order = new Order({
        items: items.map(({ productId: _id, ...item }) => item),
        currency: 'gbp',
        amounts,
        reservationExpiresAt: new Date(),
      });
      await stripeProvider.createCheckout(order);
      const params = sent.at(-1);
      expect(totalOf(params)).toBe(amounts.totalCents);
      expect(Math.min(...params.line_items.map((l) => l.price_data.unit_amount))).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('the code email', () => {
  const emailed = () => mailSpy.mock.calls.map(([m]) => m).find((m) => m.to === EMAIL);
  const linkIn = (mail) => new URL(mail.text.match(/Unsubscribe: (\S+)/)[1]);
  beforeEach(() => createOfferProduct());

  it('has the code, its terms, a link to the items and a way to unsubscribe', async () => {
    const { code, expiresAt } = await join(guest());
    await settle();
    const mail = emailed();
    expect(mail.subject).toBe(`Your 10% off code: ${code}`);
    expect(mail.text).toContain(code);
    expect(mail.html).toContain(code);
    const day = new Date(expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    expect(mail.text).toContain("Here's 10% off select items");
    expect(mail.text).toContain(`Add it in your bag or at the checkout. It works once and lasts until ${day}.`);
    expect(mail.text).toMatch(/See the items: \S+\/offer\n/);
    expect(linkIn(mail).pathname).toBe('/unsubscribe');
    expect(mail.html).toContain('>Unsubscribe</a>');
    expect(mail.unsubscribeUrl).toBe(linkIn(mail).toString());
  });

  it('gives the limit when there is one', async () => {
    await changeOffer({ maxOff: 10 });
    await join(guest());
    await settle();
    expect(emailed().text).toContain('It works once, takes up to £10 off and lasts until');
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
  const admin = async () => (await signedInAgent(ctx.app, { roles: ['admin'] })).agent;
  const terms = { on: true, percent: 10, maxOff: null, days: 30 };

  it('is on the public shop details only while it is on and has something to sell', async () => {
    const publicOffer = async () => (await request(ctx.app).get('/api/site/business')).body.welcomeOffer;
    expect(await publicOffer()).toBeNull(); // none of its products are in this shop
    const agent = await admin();
    const cap = await createProduct({ name: 'Cap', price: 25, brand: 'Supreme' });
    const gone = await createProduct({ name: 'Gone', stock: 0 });
    const offer = { on: true, percent: 20, maxOff: 15, days: 14, productIds: [gone.id, cap.id] };
    const saved = await agent.put('/api/admin/offer').send(offer);
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({
      offer,
      products: [
        { _id: gone.id, inStock: false },
        { _id: cap.id, name: 'Cap', price: 25, inStock: true },
      ],
    });
    const shown = await publicOffer();
    expect(shown).toMatchObject({ percent: 20, maxOff: 15, days: 14, products: [{ _id: cap.id, name: 'Cap', brand: 'Supreme', price: 25, inStock: true }] });
    expect(Object.keys(shown)).toEqual(['percent', 'maxOff', 'days', 'products']);
    expect(Object.keys(shown.products[0])).not.toContain('stock');
    await agent.put('/api/admin/offer').send({ ...offer, on: false });
    expect(await publicOffer()).toBeNull();
    expect((await agent.get('/api/admin/offer')).body.offer).toEqual({ ...offer, on: false });
  });

  it('starts as 10% off five products, with no limit, for 30 days', async () => {
    const { offer, products } = (await (await admin()).get('/api/admin/offer')).body;
    expect(offer).toMatchObject(terms);
    expect(new Set(offer.productIds).size).toBe(5);
    expect(products).toEqual([]);
  });

  it('can be changed by admins only, within sensible limits', async () => {
    const offer = { ...terms, productIds: [(await createProduct()).id] };
    expect((await request(ctx.app).put('/api/admin/offer').send(offer)).status).toBe(401);
    const customer = await signedInAgent(ctx.app);
    expect((await customer.agent.put('/api/admin/offer').send(offer)).status).toBe(403);
    expect((await customer.agent.get('/api/admin/offer')).status).toBe(403);
    const agent = await admin();
    expect((await agent.put('/api/admin/offer').send(offer)).status).toBe(200);
    for (const bad of [
      { percent: 0 },
      { percent: 51 },
      { percent: 7.5 },
      { maxOff: 0 },
      { days: 0 },
      { days: 400 },
      { on: 'yes' },
      { extra: 1 },
      { productIds: [] },
      { productIds: ['GIS-5371'] },
      { productIds: undefined },
      { productIds: Array(21).fill(offer.productIds[0]) },
    ]) {
      expect((await agent.put('/api/admin/offer').send({ ...offer, ...bad })).status).toBe(400);
    }
  });

  it('leaves codes already given out as they were promised', async () => {
    const agent = guest();
    await add(agent, await createOfferProduct());
    await join(agent);
    await changeOffer({ on: false, percent: 5, productIds: [(await createProduct()).id] });
    expect((await bagOf(agent)).summary.discount).toBe(7.5);
  });

  it('counts what the codes have done, here and in the order book', async () => {
    const shopper = guest();
    await add(shopper, await createOfferProduct());
    await join(shopper);
    const { order } = (await placeOrder(shopper)).body;
    const agent = await admin();
    expect((await agent.get('/api/admin/offer')).body.used).toEqual({ orders: 0, off: 0 });
    await pay(shopper, order.id);
    expect((await agent.get('/api/admin/offer')).body.used).toEqual({ orders: 1, off: 7.5 });
    expect((await agent.get('/api/admin/order-book')).body.summary).toMatchObject({ productSales: 75, discounts: 7.5, delivery: 0, total: 67.5 });
    expect((await agent.get(`/api/admin/orders/${order.id}`)).body.order).toMatchObject({ discountCode: order.discountCode, summary: { discount: 7.5 } });
  });
});
