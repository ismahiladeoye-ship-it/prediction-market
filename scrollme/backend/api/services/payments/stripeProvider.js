const Stripe = require('stripe');
const { getConfig } = require('../../config/env');
const { HttpError } = require('../../utils/httpError');

let client;
const getClient = () => {
  const { STRIPE_SECRET_KEY } = getConfig();
  if (!STRIPE_SECRET_KEY) throw new HttpError(503, 'Payments are not configured (STRIPE_SECRET_KEY missing)');
  if (!client) client = new Stripe(STRIPE_SECRET_KEY);
  return client;
};

// Tests inject a fake client.
const setClient = (c) => {
  client = c;
};

// Apple Pay and Google Pay are wallets of Stripe's "card" method: Checkout shows
// them automatically on supported devices/browsers.
const STRIPE_METHOD_TYPES = {
  apple_pay: ['card'],
  google_pay: ['card'],
  card: ['card'],
  paypal: ['paypal'],
  klarna: ['klarna'],
};

// Stripe shows product photos only from public https URLs; uploaded photos
// are made absolute with the shop's address.
const stripeImage = (url, appUrl) => {
  const absolute = url?.startsWith('/api/uploads/') ? `${appUrl}${url}` : url;
  return absolute && /^https:\/\//.test(absolute) ? absolute : null;
};

// The items as Stripe charges them. Stripe has no minus lines, so a discount is
// shared over the items by price. Each item is then one line for its whole
// quantity, and rounding the running total keeps the sum right to the penny.
const itemLines = ({ items, amounts }) => {
  const lines = items.map((item) => ({ item, name: item.size ? `${item.name} (size ${item.size})` : item.name }));
  if (!amounts.discountCents) return lines.map(({ item, name }) => ({ item, name, quantity: item.quantity, cents: item.unitPriceCents }));
  let priced = 0;
  let takenOff = 0;
  return lines.map(({ item, name }) => {
    priced += item.lineTotalCents;
    const share = Math.round((amounts.discountCents * priced) / amounts.subtotalCents) - takenOff;
    takenOff += share;
    return {
      item,
      name: item.quantity > 1 ? `${name} × ${item.quantity}` : name,
      description: 'Price after your discount',
      quantity: 1,
      cents: item.lineTotalCents - share,
    };
  });
};

// Uses Stripe Checkout (hosted page): card data never touches this server.
const createCheckout = async (order) => {
  const config = getConfig();
  const lineItems = itemLines(order).map(({ item, name, description, quantity, cents }) => ({
    quantity,
    price_data: {
      currency: order.currency,
      unit_amount: cents,
      product_data: {
        name,
        ...(description ? { description } : {}),
        ...(stripeImage(item.imageUrl, config.APP_URL) ? { images: [stripeImage(item.imageUrl, config.APP_URL)] } : {}),
      },
    },
  }));
  if (order.amounts.taxCents > 0) {
    lineItems.push({ quantity: 1, price_data: { currency: order.currency, unit_amount: order.amounts.taxCents, product_data: { name: 'Tax' } } });
  }
  if (order.amounts.shippingCents > 0) {
    lineItems.push({
      quantity: 1,
      price_data: { currency: order.currency, unit_amount: order.amounts.shippingCents, product_data: { name: `Delivery (${order.deliveryMethod})` } },
    });
  }
  const session = await getClient().checkout.sessions.create(
    {
      mode: 'payment',
      payment_method_types: STRIPE_METHOD_TYPES[order.payment?.method] || ['card'],
      customer_email: order.email,
      client_reference_id: order._id.toString(),
      metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
      line_items: lineItems,
      expires_at: Math.floor(new Date(order.reservationExpiresAt).getTime() / 1000) - 60,
      success_url: `${config.APP_URL}/orders/${order._id}?checkout=success`,
      cancel_url: `${config.APP_URL}/orders/${order._id}?checkout=cancelled`,
    },
    { idempotencyKey: `checkout-${order._id}-${order.payment?.method || 'card'}-${order.payment?.attempts || 0}` }
  );
  return { sessionId: session.id, url: session.url };
};

// Returns { paid, reference, amountTotal } for a Checkout Session.
const getSessionStatus = async (sessionId) => {
  const session = await getClient().checkout.sessions.retrieve(sessionId);
  return {
    paid: session.payment_status === 'paid',
    expired: session.status === 'expired',
    reference: session.payment_intent || session.id,
    amountTotal: session.amount_total,
    orderId: session.metadata?.orderId || session.client_reference_id,
  };
};

// Closes an unpaid session so it can no longer be paid (e.g. before opening a
// new one for the same order). Already completed/expired sessions are ignored.
const expireSession = async (sessionId) => {
  try {
    await getClient().checkout.sessions.expire(sessionId);
  } catch (err) {
    if (err?.code !== 'resource_missing' && !/status|expire/i.test(err?.message || '')) throw err;
  }
};

const constructWebhookEvent = (rawBody, signature) => {
  const { STRIPE_WEBHOOK_SECRET } = getConfig();
  if (!STRIPE_WEBHOOK_SECRET) throw new HttpError(503, 'Webhook secret not configured');
  // Signature verification uses only the secret, so a bare instance is enough.
  return Stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET);
};

module.exports = { name: 'stripe', createCheckout, getSessionStatus, expireSession, constructWebhookEvent, setClient };
