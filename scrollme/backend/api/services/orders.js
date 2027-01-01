const crypto = require('node:crypto');
const mongoose = require('mongoose');
const Order = require('../models/orderModel');
const GuestCart = require('../models/guestCartModel');
const User = require('../models/userModel');
const { getConfig } = require('../config/env');
const { buildCartView } = require('../controllers/cartController');
const { computeTotals, deliveryMethods } = require('./pricing');
const { reserveStock, releaseStock } = require('./inventory');
const { findBag } = require('./guests');
const { claimCode, releaseCode, USED } = require('./discounts');
const { getProvider } = require('./payments');
const { checkPaymentMethod } = require('./payments/methods');
const { badRequest, conflict, HttpError } = require('../utils/httpError');
const logger = require('../utils/logger');
// Emails are sent in the background; they never hold up or fail an order.
const { notifyOrderPaid, notifyOrderStatus } = require('./notifications');

// Order numbers look like GIS-MH3K2Q1A-4F2C9B (Get It Sourced).
const newOrderNumber = () => `GIS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

// Unpaid orders hold stock, and anyone can start again as a new guest, so an
// order placed without a confirmed account may hold only this many items.
const MAX_ITEMS_UNCONFIRMED = 10;

// One checkout at a time per shopper, so sending many at once cannot hold stock
// many times over. The lock lapses on its own after a minute in case a request
// dies part-way.
const CHECKOUT_LOCK_MS = 60 * 1000;
const lockOf = ({ userId, guestKey }) => (userId ? [User, { _id: userId }] : [GuestCart, { key: guestKey }]);
const lockCheckout = async (shopper) => {
  const [model, filter] = lockOf(shopper);
  const now = new Date();
  const locked = await model.updateOne(
    { ...filter, checkoutLockUntil: { $not: { $gt: now } } },
    { $set: { checkoutLockUntil: new Date(now.getTime() + CHECKOUT_LOCK_MS) } }
  );
  if (locked.modifiedCount !== 1) throw conflict('Your order is already being placed. Please wait a moment.');
};
const unlockCheckout = async (shopper) => {
  const [model, filter] = lockOf(shopper);
  await model.updateOne(filter, { $unset: { checkoutLockUntil: 1 } });
};

// Creates an order from the shopper's server-side cart, reserves its stock and
// opens a payment session. Nothing the client sends is used for prices.
// `shopper` is { userId or guestKey, email, confirmed }.
const createOrderFromCart = async (shopper, { shippingAddress, deliveryMethod, paymentMethod = 'card' }) => {
  const config = getConfig();
  checkPaymentMethod(paymentMethod);
  if (!deliveryMethods().includes(deliveryMethod)) {
    throw badRequest('That delivery method is not available', [{ field: 'deliveryMethod', message: 'That delivery method is not available' }]);
  }
  if (!config.shipToCountries.includes(shippingAddress.country)) {
    const message = config.shipToCountries.join() === 'GB' ? 'We deliver to UK addresses only' : 'We do not deliver to that country';
    throw badRequest(message, [{ field: 'shippingAddress.country', message }]);
  }
  // Checked before the lock, which a guest without a bag has nowhere to keep.
  if (!(await findBag(shopper))?.items.length) throw badRequest('Your cart is empty');
  await lockCheckout(shopper);
  try {
    return await placeOrder(shopper, { shippingAddress, deliveryMethod, paymentMethod });
  } finally {
    await unlockCheckout(shopper);
  }
};

// Someone who comes back from the payment page and checks out again is still
// buying the same things, so the new order replaces the one they left unpaid.
// Without this, their own unpaid order could make the last one look sold out.
// Returns that order instead if it turns out to have been paid for.
const replaceUnpaidOrder = async ({ userId, guestKey }) => {
  const provider = getProvider();
  const unpaid = await Order.find({ ...(userId ? { userId } : { guestKey }), status: 'pending_payment' });
  for (const order of unpaid) {
    if (order.payment.sessionId && provider.expireSession) {
      // Closed before looking, so it cannot be paid just after.
      await provider.expireSession(order.payment.sessionId);
      const status = await provider.getSessionStatus(order.payment.sessionId);
      if (status.paid) return markOrderPaid(order._id, status);
    }
    await changeStatus(order, 'cancelled', { by: userId, note: 'Replaced by a newer checkout' });
  }
  return null;
};

const discountRefused = (problem) => {
  const message = `${problem} Remove it to carry on.`;
  return conflict(message, [{ field: 'discountCode', message }]);
};

const placeOrder = async (shopper, { shippingAddress, deliveryMethod, paymentMethod }) => {
  const config = getConfig();
  const { userId, guestKey, email, confirmed } = shopper;
  const alreadyPaid = await replaceUnpaidOrder(shopper);
  if (alreadyPaid) return { order: alreadyPaid, checkoutUrl: null };
  const view = await buildCartView(await findBag(shopper), { deliveryMethod, email });
  if (!view.lines.length) throw badRequest('Your cart is empty');
  if (view.issues.length) throw conflict(view.issues[0].message, view.issues);
  // Never quietly charge more than they expect: they take the code off themselves.
  if (view.discountProblem) throw discountRefused(view.discountProblem);
  if (!confirmed && view.totalQuantity > MAX_ITEMS_UNCONFIRMED) {
    throw conflict(`Orders of more than ${MAX_ITEMS_UNCONFIRMED} items need an account with a confirmed email address. Please take some out, or sign in.`);
  }

  const items = view.lines.map((l) => ({
    productId: l.productId,
    name: l.name,
    brand: l.brand,
    category: l.category,
    imageUrl: l.imageUrl,
    size: l.size,
    quantity: l.quantity,
    unitPriceCents: l.unitPriceCents,
    lineTotalCents: l.unitPriceCents * l.quantity,
    discountCents: l.discountCents,
  }));
  checkPaymentMethod(paymentMethod, items);
  // Only a code that took something off is used up.
  const { codeUsed } = view;
  const amounts = computeTotals(items, deliveryMethod);

  const orderId = new mongoose.Types.ObjectId();
  await reserveStock(items);
  const provider = getProvider();
  let order;
  try {
    if (codeUsed && !(await claimCode(codeUsed, orderId))) throw discountRefused(USED);
    order = await Order.create({
      _id: orderId,
      orderNumber: newOrderNumber(),
      userId,
      guestKey: userId ? undefined : guestKey,
      email,
      items,
      shippingAddress,
      deliveryMethod,
      currency: config.CURRENCY,
      amounts,
      discountCode: codeUsed,
      status: 'pending_payment',
      statusHistory: [{ status: 'pending_payment', by: userId }],
      stockReserved: true,
      reservationExpiresAt: new Date(Date.now() + config.RESERVATION_MINUTES * 60 * 1000),
      payment: { provider: provider.name, method: paymentMethod, status: 'pending' },
    });
    const session = await provider.createCheckout(order);
    order.payment.sessionId = session.sessionId;
    await order.save();
    return { order, checkoutUrl: session.url };
  } catch (err) {
    // Payment session could not be opened: give the stock and the code back, and void the order.
    await releaseStock(items);
    if (codeUsed) await releaseCode(orderId);
    if (order) {
      await Order.updateOne(
        { _id: order._id },
        {
          $set: { status: 'cancelled', stockReserved: false, 'payment.status': 'failed' },
          $push: { statusHistory: { status: 'cancelled', note: 'Payment session failed' } },
        }
      );
    }
    logger.error('checkout_failed', { err, userId: userId ? String(userId) : 'guest' });
    if (err instanceof HttpError) throw err;
    throw new HttpError(502, 'We could not start the payment. Please try again.');
  }
};

const removePurchasedFromCart = async (order) => {
  const cart = await findBag(order);
  if (!cart) return;
  cart.items = cart.items.filter((i) => !order.items.some((o) => o.productId.equals(i.productId) && (o.size || '') === (i.size || '')));
  if (cart.discountCode === order.discountCode) cart.discountCode = undefined;
  await cart.save();
};

// Idempotent: safe to call from the webhook, the return page and tests.
const markOrderPaid = async (orderId, { reference, amountTotal } = {}) => {
  const order = await Order.findById(orderId);
  if (!order) return null;
  if (order.payment.status === 'paid') {
    // A second, different payment for the same order (e.g. two checkout tabs) must be refunded.
    if (reference && order.payment.reference && reference !== order.payment.reference && !order.attention) {
      order.attention = `A second payment (${reference}) was received for this order and needs refunding`;
      await Order.updateOne({ _id: order._id }, { $set: { attention: order.attention } });
      logger.error('duplicate_payment', { orderId: String(order._id), reference, first: order.payment.reference });
    }
    return order;
  }

  if (amountTotal !== undefined && amountTotal !== null && amountTotal !== order.amounts.totalCents) {
    order.attention = `Amount paid (${amountTotal}) differs from order total (${order.amounts.totalCents})`;
    logger.error('payment_amount_mismatch', { orderId: String(order._id), amountTotal, expected: order.amounts.totalCents });
  }

  if (order.status === 'pending_payment') {
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, status: 'pending_payment' },
      {
        $set: { status: 'paid', 'payment.status': 'paid', 'payment.reference': reference, 'payment.paidAt': new Date(), attention: order.attention },
        $push: { statusHistory: { status: 'paid', note: 'Payment confirmed' } },
      },
      { new: true }
    );
    if (updated) {
      await removePurchasedFromCart(updated);
      logger.info('order_paid', { orderId: String(updated._id), orderNumber: updated.orderNumber });
      notifyOrderPaid(updated);
      return updated;
    }
    return Order.findById(order._id);
  }

  // Paid after the reservation expired and the order was cancelled: try to take the stock again.
  if (order.status === 'cancelled') {
    // They paid the discounted price, so it stands even if the code has since been used.
    if (order.discountCode) await claimCode(order.discountCode, order._id);
    try {
      await reserveStock(order.items);
      order.status = 'paid';
      order.stockReserved = true;
      order.statusHistory.push({ status: 'paid', note: 'Payment arrived after reservation expired; stock re-reserved' });
    } catch {
      order.attention = 'Payment received after the reservation expired and stock is no longer available — refund required';
    }
    order.payment.status = 'paid';
    order.payment.reference = reference;
    order.payment.paidAt = new Date();
    await order.save();
    if (order.status === 'paid') {
      await removePurchasedFromCart(order);
      notifyOrderPaid(order);
    }
    logger.warn('late_payment', { orderId: String(order._id), status: order.status });
    return order;
  }
  return order;
};

// Moves an order to a new status if the transition is allowed, and returns the
// updated order. The change is claimed in one step: when the same change is
// sent twice at once (a double click, or a burst of cancels), only one request
// makes it, so stock is given back once.
const changeStatus = async (order, status, { by, note, trackingNumber } = {}) => {
  if (order.status === status) return order;
  const from = order.status;
  const allowed = Order.TRANSITIONS[from] || [];
  if (!allowed.includes(status)) throw conflict("This order can't move to that step now. Refresh the page to see where it is.");
  const release = (status === 'cancelled' || status === 'refunded') && order.stockReserved && !['shipped', 'delivered'].includes(from);
  const set = { status };
  if (release) set.stockReserved = false;
  if (status === 'paid') {
    set['payment.status'] = 'paid';
    set['payment.paidAt'] = order.payment?.paidAt || new Date();
  }
  if (status === 'refunded') set['payment.status'] = 'refunded';
  if (trackingNumber) set.trackingNumber = trackingNumber;
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: from, ...(release ? { stockReserved: true } : {}) },
    { $set: set, $push: { statusHistory: { status, by, note, at: new Date() } } },
    { new: true }
  );
  if (!updated) {
    // Another request changed the order first.
    const current = await Order.findById(order._id);
    if (current?.status === status) return current;
    throw conflict('This order was just changed by someone else. Refresh the page and try again.');
  }
  if (release) await releaseStock(updated.items);
  if (updated.discountCode && ['cancelled', 'refunded'].includes(status)) await releaseCode(updated._id);
  if (status === 'paid') notifyOrderPaid(updated);
  else notifyOrderStatus(updated);
  return updated;
};

// Releases stock held by unpaid orders whose reservation has run out.
const releaseExpiredOrders = async (now = new Date()) => {
  const expired = await Order.find({ status: 'pending_payment', reservationExpiresAt: { $lte: now } }).limit(500);
  let released = 0;
  for (const order of expired) {
    // Last check with the provider in case the webhook was missed.
    if (order.payment.provider === 'stripe' && order.payment.sessionId) {
      try {
        const status = await getProvider().getSessionStatus(order.payment.sessionId);
        if (status.paid) {
          await markOrderPaid(order._id, status);
          continue;
        }
      } catch (err) {
        logger.warn('expiry_status_check_failed', { orderId: String(order._id), err });
      }
    }
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, status: 'pending_payment' },
      { $set: { status: 'cancelled', stockReserved: false }, $push: { statusHistory: { status: 'cancelled', note: 'Payment not completed in time' } } }
    );
    if (claimed?.stockReserved) {
      await releaseStock(claimed.items);
      released += 1;
    }
    if (claimed?.discountCode) await releaseCode(claimed._id);
  }
  if (released) logger.info('reservations_released', { count: released });
  return released;
};

module.exports = { createOrderFromCart, markOrderPaid, changeStatus, releaseExpiredOrders };
