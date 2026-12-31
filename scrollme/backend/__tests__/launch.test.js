const request = require('supertest');
const Order = require('../api/models/orderModel');
const ContactMessage = require('../api/models/contactMessageModel');
const mailer = require('../api/services/mailer');
const { markOrderPaid, releaseExpiredOrders } = require('../api/services/orders');
const { resetConfig } = require('../api/config/env');
const { useTestApp, createUser, signedInAgent, createProduct } = require('./helpers/setup');

const ctx = useTestApp();

// Emails are sent in the background, so wait for them.
const waitFor = async (check, ms = 3000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error('timed out waiting');
};

const SHOP = {
  name: 'Get It Sourced',
  legalName: 'Get It Sourced Ltd',
  address: '16 Benton Street\nManchester\nM9 4NG',
  email: 'hello@getitsourced.example',
  phone: '+44 7700 900000',
  companyNumber: '12345678',
  vatNumber: 'GB123456789',
  deliveryEstimate: '2–4 working days',
  returnPostage: 'free',
  socials: { instagram: 'https://www.instagram.com/getitsourced', tiktok: '', whatsapp: 'https://wa.me/447700900000' },
};

const adminAgent = async () => (await signedInAgent(ctx.app, { roles: ['user', 'admin'] })).agent;

let mailSpy;
beforeEach(() => {
  mailSpy = jest.spyOn(mailer, 'sendMail').mockResolvedValue({ delivered: true });
});
afterEach(() => mailSpy.mockRestore());

describe('shop details', () => {
  it('has sensible defaults and the real delivery terms', async () => {
    const res = await request(ctx.app).get('/api/site/business');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Get It Sourced', address: '', email: '', configured: false, returnPostage: 'customer' });
    // From the API settings (the test environment uses £20/£40 and no free threshold).
    expect(res.body.delivery).toEqual({ currency: 'gbp', standard: 20, express: 40, freeOver: null, countries: ['GB'] });
    expect(res.body.klarnaMaxItemPrice).toBe(115);
  });

  it('is saved by admins and checked', async () => {
    const agent = await adminAgent();
    const saved = await agent.put('/api/admin/business').send(SHOP);
    expect(saved.status).toBe(200);
    const res = (await request(ctx.app).get('/api/site/business')).body;
    expect(res).toMatchObject({ ...SHOP, configured: true });

    expect((await agent.put('/api/admin/business').send({ ...SHOP, email: 'not-an-email' })).status).toBe(400);
    expect((await agent.put('/api/admin/business').send({ ...SHOP, socials: { instagram: 'https://evil.example/instagram.com' } })).status).toBe(400);
    expect((await agent.put('/api/admin/business').send({ ...SHOP, socials: { instagram: 'javascript://instagram.com/%0aalert(1)' } })).status).toBe(400);
    expect((await agent.put('/api/admin/business').send({ ...SHOP, name: '' })).status).toBe(400);

    const { agent: shopper } = await signedInAgent(ctx.app);
    expect((await shopper.put('/api/admin/business').send(SHOP)).status).toBe(403);
  });
});

describe('contact form', () => {
  const question = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Do you have the black tracksuit in medium?' };

  it('saves the message and emails the shop a link to answer it', async () => {
    await (await adminAgent()).put('/api/admin/business').send(SHOP);
    const res = await request(ctx.app)
      .post('/api/contact')
      .send({ ...question, orderNumber: 'gis-abc-123' });
    expect(res.status).toBe(201);
    const [saved] = await ContactMessage.find().lean();
    expect(saved).toMatchObject({ kind: 'general', name: 'Ada Lovelace', email: 'ada@example.com', orderNumber: 'GIS-ABC-123', status: 'new' });

    await waitFor(() => mailSpy.mock.calls.length === 1);
    const mail = mailSpy.mock.calls[0][0];
    expect(mail).toMatchObject({ to: SHOP.email, subject: 'New message from Ada Lovelace' });
    // Replying from the inbox would show the customer the owner's address.
    expect(mail.replyTo).toBeUndefined();
    expect(mail.text).toContain(`/admin/messages?message=${saved._id}`);
    expect(mail.text).toContain('Do you have the black tracksuit in medium?');
    expect(mail.text).toContain('GIS-ABC-123');
  });

  it('takes sourcing requests, which must name the item', async () => {
    const sourcing = { ...question, kind: 'sourcing', message: 'Looking for these for my birthday please' };
    expect((await request(ctx.app).post('/api/contact').send(sourcing)).status).toBe(400);
    const res = await request(ctx.app)
      .post('/api/contact')
      .send({ ...sourcing, item: 'Essentials hoodie in black', size: 'L', budget: '£120' });
    expect(res.status).toBe(201);
    expect(await ContactMessage.findOne({ kind: 'sourcing' }).lean()).toMatchObject({ item: 'Essentials hoodie in black', size: 'L', budget: '£120' });
  });

  it('takes price requests for price-on-request items and tells the shop which item', async () => {
    await (await adminAgent()).put('/api/admin/business').send(SHOP);
    const ask = { ...question, kind: 'price', message: 'Hi, please could you send me a price for this.' };
    expect((await request(ctx.app).post('/api/contact').send(ask)).status).toBe(400);
    const res = await request(ctx.app)
      .post('/api/contact')
      .send({ ...ask, item: 'Louis Vuitton Toiletry Pouch' });
    expect(res.status).toBe(201);
    expect(await ContactMessage.findOne({ kind: 'price' }).lean()).toMatchObject({ item: 'Louis Vuitton Toiletry Pouch' });
    await waitFor(() => mailSpy.mock.calls.length === 1);
    expect(mailSpy.mock.calls[0][0]).toMatchObject({ to: SHOP.email, subject: 'Price request: Louis Vuitton Toiletry Pouch' });
  });

  it('quietly drops bots that fill in the hidden field', async () => {
    const res = await request(ctx.app)
      .post('/api/contact')
      .send({ ...question, website: 'http://spam.example' });
    expect(res.status).toBe(201);
    expect(await ContactMessage.countDocuments()).toBe(0);
    await new Promise((r) => setTimeout(r, 100));
    expect(mailSpy).not.toHaveBeenCalled();
  });

  it('limits each address to 5 messages an hour', async () => {
    process.env.RATE_LIMIT_ENABLED = 'true';
    resetConfig();
    try {
      for (let i = 0; i < 5; i += 1) expect((await request(ctx.app).post('/api/contact').send(question)).status).toBe(201);
      expect((await request(ctx.app).post('/api/contact').send(question)).status).toBe(429);
    } finally {
      process.env.RATE_LIMIT_ENABLED = 'false';
      resetConfig();
    }
  });

  it('lets admins read messages and mark them replied', async () => {
    await request(ctx.app).post('/api/contact').send(question);
    const agent = await adminAgent();
    const list = (await agent.get('/api/admin/messages')).body;
    expect(list.counts).toEqual({ new: 1, replied: 0, closed: 0 });
    expect(list.messages[0]).toMatchObject({ name: 'Ada Lovelace', status: 'new' });

    const updated = await agent.patch(`/api/admin/messages/${list.messages[0].id}`).send({ status: 'replied' });
    expect(updated.body.item.status).toBe('replied');
    expect((await agent.get('/api/admin/messages')).body.messages).toHaveLength(0);
    expect((await agent.get('/api/admin/messages?status=all')).body.counts).toEqual({ new: 0, replied: 1, closed: 0 });

    const { agent: shopper } = await signedInAgent(ctx.app);
    expect((await shopper.get('/api/admin/messages')).status).toBe(403);
  });
});

describe('answering messages from Admin', () => {
  const PRIVATE = 'owner-private@example.net';
  const ANSWER = "Yes, we have it in medium.\n\nIt's £120 & I can hold it until Friday.";
  beforeEach(() => {
    process.env.NOTIFY_EMAIL = PRIVATE;
    resetConfig();
  });
  afterEach(() => {
    delete process.env.NOTIFY_EMAIL;
    resetConfig();
  });
  const newMessage = (fields = {}) =>
    ContactMessage.create({ name: 'Ada Lovelace', email: 'ada@example.com', message: 'Do you have the black tracksuit in medium?', ...fields });
  const answer = (agent, msg, text = ANSWER) => agent.post(`/api/admin/messages/${msg._id}/replies`).send({ text });
  const sent = () => mailSpy.mock.calls.map(([m]) => m);

  it("sends the answer from the shop, never showing the owner's own address", async () => {
    const res = await request(ctx.app)
      .post('/api/contact')
      .send({ name: 'Ada Lovelace', email: 'ada@example.com', message: 'Do you have the black tracksuit in medium?' });
    expect(res.status).toBe(201);
    await waitFor(() => sent().length === 1);
    expect(sent()[0].to).toBe(PRIVATE);

    const agent = await adminAgent();
    const [msg] = await ContactMessage.find().lean();
    const reply = await answer(agent, msg);
    expect(reply.status).toBe(201);
    expect(reply.body.item).toMatchObject({ status: 'replied', replies: [{ text: ANSWER }] });

    const mail = sent()[1];
    expect(mail).toMatchObject({ to: 'ada@example.com', subject: 'Re: your message to Get It Sourced' });
    expect(mail.replyTo).toBeUndefined();
    expect(JSON.stringify([mail, reply.body, res.body])).not.toContain(PRIVATE);
    expect(mail.text).toContain('Hi Ada,');
    expect(mail.text).toContain(ANSWER);
    expect(mail.text).toContain('> Do you have the black tracksuit in medium?');
    expect(mail.text).toContain("we can't see replies to this email");
    expect(mail.text).toMatch(/Write back: \S+\/contact-us\n/);
    expect(mail.html).toContain('It&#39;s £120 &amp; I can hold it until Friday.');

    // Kept with the message, which moves from New to Replied.
    const lists = await Promise.all(['new', 'replied'].map(async (s) => (await agent.get(`/api/admin/messages?status=${s}`)).body.messages));
    expect(lists.map((l) => l.length)).toEqual([0, 1]);
    expect(lists[1][0].replies[0]).toEqual({ text: ANSWER, sentAt: expect.any(String) });
  });

  it("takes replies at the shop's own contact email once there is one, and names the item asked about", async () => {
    const agent = await adminAgent();
    await agent.put('/api/admin/business').send(SHOP);
    const price = await newMessage({ kind: 'price', item: 'Dior B30 Trainers, size 8', message: 'Hi, how much are these?' });
    expect((await answer(agent, price)).status).toBe(201);
    expect(sent()[0]).toMatchObject({ to: 'ada@example.com', replyTo: SHOP.email, subject: 'Your price request: Dior B30 Trainers, size 8' });
    expect(sent()[0].text).toContain('> Dior B30 Trainers, size 8\n> Hi, how much are these?');
    expect(sent()[0].text).toContain('/contact-us?about=Dior%20B30%20Trainers%2C%20size%208');
  });

  it('sends the same answer once when a phone sends it twice, but a new answer goes', async () => {
    const agent = await adminAgent();
    const msg = await newMessage();
    expect((await answer(agent, msg)).status).toBe(201);
    const again = await answer(agent, msg);
    expect(again.status).toBe(201);
    expect(again.body.item.replies).toHaveLength(1);
    expect(sent()).toHaveLength(1);

    expect((await answer(agent, msg, 'Friday has come round: still want it?')).body.item.replies).toHaveLength(2);
    expect(sent()).toHaveLength(2);
  });

  it("says so when the email doesn't send, and leaves the message new", async () => {
    const agent = await adminAgent();
    const msg = await newMessage();
    mailSpy.mockRejectedValueOnce(new Error('smtp down'));
    const res = await answer(agent, msg);
    expect(res.status).toBe(502);
    expect(res.body.message).toMatch(/didn't send/);
    expect(await ContactMessage.findById(msg._id).lean()).toMatchObject({ status: 'new', replies: [] });

    expect((await answer(agent, msg)).status).toBe(201);
    expect(await ContactMessage.findById(msg._id).lean()).toMatchObject({ status: 'replied' });
  });

  it('is for staff only, and needs an answer and a real message', async () => {
    const msg = await newMessage();
    expect((await answer(request(ctx.app), msg)).status).toBe(401);
    const { agent: shopper } = await signedInAgent(ctx.app);
    expect((await answer(shopper, msg)).status).toBe(403);
    const agent = await adminAgent();
    expect((await answer(agent, msg, '   ')).status).toBe(400);
    expect((await answer(agent, msg, 'x'.repeat(5001))).status).toBe(400);
    expect((await answer(agent, { _id: '64b000000000000000000000' })).status).toBe(404);
    expect(sent()).toHaveLength(0);
  });

  it('opens one message by its link, whatever its status', async () => {
    const agent = await adminAgent();
    const [first] = await Promise.all([newMessage({ status: 'closed' }), newMessage({ name: 'Grace Hopper' })]);
    const one = (await agent.get(`/api/admin/messages?id=${first._id}`)).body;
    expect(one.messages.map((m) => m.id)).toEqual([String(first._id)]);
    expect(one.counts).toEqual({ new: 1, replied: 0, closed: 1 });
    expect((await agent.get('/api/admin/messages?id=nope')).status).toBe(400);
  });
});

describe('order emails', () => {
  const makeOrder = async (overrides = {}) => {
    const user = await createUser();
    const product = await createProduct({ name: 'Relaxed <b>Tracksuit</b>', price: 100 });
    return Order.create({
      orderNumber: `GIS-TEST-${Date.now()}`,
      userId: user._id,
      email: user.email,
      items: [{ productId: product._id, name: product.name, size: 'M', quantity: 2, unitPriceCents: 10000, lineTotalCents: 20000 }],
      shippingAddress: { fullName: 'Ada Lovelace', line1: '16 Benton Street', city: 'Manchester', postalCode: 'M9 4NG', country: 'GB', phone: '+447700900000' },
      deliveryMethod: 'standard',
      currency: 'gbp',
      amounts: { subtotalCents: 20000, taxCents: 0, shippingCents: 0, totalCents: 20000 },
      status: 'pending_payment',
      reservationExpiresAt: new Date(Date.now() + 60000),
      payment: { provider: 'mock', status: 'pending' },
      ...overrides,
    });
  };
  const sentTo = (to) => mailSpy.mock.calls.map(([m]) => m).filter((m) => m.to === to);

  it('confirms payment to the customer once and alerts the shop', async () => {
    await (await adminAgent()).put('/api/admin/business').send(SHOP);
    const order = await makeOrder();
    await markOrderPaid(order._id, { reference: 'pi_1' });
    await markOrderPaid(order._id, { reference: 'pi_1' }); // webhook and return page
    await waitFor(() => mailSpy.mock.calls.length >= 2);
    await new Promise((r) => setTimeout(r, 100));

    const [confirmation, ...more] = sentTo(order.email);
    expect(more).toHaveLength(0);
    expect(confirmation.subject).toBe(`Order confirmed: ${order.orderNumber}`);
    expect(confirmation.replyTo).toBe(SHOP.email);
    for (const text of [
      order.orderNumber,
      'Relaxed <b>Tracksuit</b> (size M) × 2',
      '£200.00',
      'Delivery  Free',
      'Manchester M9 4NG',
      'United Kingdom',
      '2–4 working days',
      'cancel within 14 days',
      '/returns',
      `/orders/${order._id}`,
      'Get It Sourced is a trading name of Get It Sourced Ltd',
      'Company number 12345678 · VAT number GB123456789',
    ]) {
      expect(confirmation.text).toContain(text);
    }
    // Product names are escaped in the HTML version.
    expect(confirmation.html).toContain('Relaxed &lt;b&gt;Tracksuit&lt;/b&gt;');
    expect(confirmation.html).not.toContain('<b>Tracksuit</b>');

    const [alert] = sentTo(SHOP.email);
    expect(alert.subject).toBe(`New order ${order.orderNumber}`);
    expect(alert.text).toContain(order.email);
  });

  it('tells the customer when the order ships (with tracking) and when it is refunded', async () => {
    const order = await makeOrder();
    await markOrderPaid(order._id, { reference: 'pi_2' });
    const agent = await adminAgent();
    await agent.patch(`/api/admin/orders/${order._id}/status`).send({ status: 'shipped', trackingNumber: '1Z999AA10123456784' });
    await waitFor(() => sentTo(order.email).some((m) => m.subject.startsWith('Your order is out for delivery')));
    const shipped = sentTo(order.email).find((m) => m.subject.startsWith('Your order is out for delivery'));
    expect(shipped.text).toContain('Tracking number: 1Z999AA10123456784');

    await agent.patch(`/api/admin/orders/${order._id}/status`).send({ status: 'refunded' });
    await waitFor(() => sentTo(order.email).some((m) => m.subject.startsWith('Refund issued')));
    expect(sentTo(order.email).find((m) => m.subject.startsWith('Refund issued')).text).toContain('£200.00');
  });

  it('sends nothing for orders that were never paid', async () => {
    await makeOrder({ reservationExpiresAt: new Date(Date.now() - 1000) });
    await releaseExpiredOrders();
    await new Promise((r) => setTimeout(r, 150));
    expect(mailSpy).not.toHaveBeenCalled();
  });

  it('never fails a payment because email is down', async () => {
    mailSpy.mockRejectedValue(new Error('SMTP down'));
    const order = await makeOrder();
    const paid = await markOrderPaid(order._id, { reference: 'pi_3' });
    expect(paid.status).toBe('paid');
    await waitFor(() => mailSpy.mock.calls.length >= 1);
  });
});
