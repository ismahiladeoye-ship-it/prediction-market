const Order = require('../models/orderModel');
const { createOrderFromCart, markOrderPaid, changeStatus } = require('../services/orders');
const { guestBagKey, rememberGuestOrder, isOrderLinkKey, ownsOrder, ordersOf } = require('../services/guests');
const { getProvider } = require('../services/payments');
const { checkPaymentMethod } = require('../services/payments/methods');
const { fromCents } = require('../utils/money');
const { getConfig } = require('../config/env');
const { badRequest, notFound, forbidden, conflict } = require('../utils/httpError');
const logger = require('../utils/logger');
const { hasAdminAccess } = require('../middleware/authMiddleware');

// `admin` adds internal notes; customers only learn that the order needs attention.
const serializeOrder = (order, { admin = false } = {}) => {
  const o = order.toObject ? order.toObject() : order;
  return {
    id: o._id,
    orderNumber: o.orderNumber,
    status: o.status,
    // Admins' notes and ids are for admins; customers see each step and when.
    statusHistory: admin ? o.statusHistory : (o.statusHistory || []).map(({ status, at }) => ({ status, at })),
    email: o.email,
    userId: o.userId,
    // Placed without an account.
    guest: !o.userId,
    items: o.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      brand: i.brand,
      category: i.category,
      imageUrl: i.imageUrl,
      size: i.size,
      quantity: i.quantity,
      unitPrice: fromCents(i.unitPriceCents),
      lineTotal: fromCents(i.lineTotalCents),
      discount: fromCents(i.discountCents || 0),
    })),
    shippingAddress: o.shippingAddress,
    deliveryMethod: o.deliveryMethod,
    currency: o.currency,
    discountCode: o.discountCode || null,
    summary: {
      subtotal: fromCents(o.amounts.subtotalCents),
      discount: fromCents(o.amounts.discountCents || 0),
      tax: fromCents(o.amounts.taxCents),
      shipping: fromCents(o.amounts.shippingCents),
      total: fromCents(o.amounts.totalCents),
      currency: o.currency,
    },
    payment: { provider: o.payment?.provider, method: o.payment?.method, status: o.payment?.status, paidAt: o.payment?.paidAt },
    reservationExpiresAt: o.reservationExpiresAt,
    trackingNumber: o.trackingNumber,
    needsAttention: Boolean(o.attention),
    ...(admin ? { attention: o.attention } : {}),
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
};

const loadOwnOrder = async (req) => {
  const order = await Order.findById(req.params.orderId);
  if (!order) throw notFound('Order not found');
  if (!ownsOrder(req, order) && !hasAdminAccess(req)) throw notFound('Order not found');
  return order;
};

exports.checkout = async (req, res) => {
  const { user } = req;
  if (!user && !req.body.email) {
    throw badRequest('Enter your email address', [{ field: 'email', message: 'Enter your email address' }]);
  }
  const shopper = user
    ? { userId: user._id, email: user.email, confirmed: user.emailVerified !== false }
    : { guestKey: guestBagKey(req), email: req.body.email, confirmed: false };
  const { order, checkoutUrl } = await createOrderFromCart(shopper, req.body);
  if (!user) rememberGuestOrder(req, res, order._id);
  res.status(201).json({ order: serializeOrder(order), checkoutUrl });
};

// The private link in a guest's order emails: lets this browser open the order,
// then goes to its page. A wrong or old link goes there too, where the page
// says how to find an order.
exports.openGuestOrder = async (req, res) => {
  const { orderId } = req.params;
  if (isOrderLinkKey(orderId, req.query.key)) rememberGuestOrder(req, res, orderId);
  res.redirect(new URL(`/orders/${orderId}`, getConfig().APP_URL).toString());
};

exports.listMyOrders = async (req, res) => {
  const { page, limit } = req.validatedQuery;
  const filter = ordersOf(req.user);
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ page, limit, total, totalPages: Math.ceil(total / limit), orders: orders.map((o) => serializeOrder(o)) });
};

exports.getOrder = async (req, res) => {
  let order = await loadOwnOrder(req);
  // On return from the payment page, confirm with the provider directly in
  // case the webhook has not arrived (or is not configured locally).
  if (order.status === 'pending_payment' && order.payment.provider === 'stripe' && order.payment.sessionId) {
    try {
      const status = await getProvider().getSessionStatus(order.payment.sessionId);
      if (status.paid) order = (await markOrderPaid(order._id, status)) || order;
    } catch (err) {
      logger.warn('payment_status_check_failed', { orderId: String(order._id), err });
    }
  }
  res.json({ order: serializeOrder(order) });
};

exports.cancelOrder = async (req, res) => {
  const order = await loadOwnOrder(req);
  if (!ownsOrder(req, order)) throw forbidden();
  if (order.status !== 'pending_payment') throw conflict('Only unpaid orders can be cancelled online. Please contact us.');
  const cancelled = await changeStatus(order, 'cancelled', { by: req.user?._id, note: 'Cancelled by customer' });
  res.json({ order: serializeOrder(cancelled) });
};

// Each new payment page renews the order's hold on its stock, so the renewals
// are limited: an unpaid order cannot keep stock from other shoppers for long.
const MAX_PAYMENT_ATTEMPTS = 3;
const MAX_UNPAID_AGE_MS = 2 * 60 * 60 * 1000;

// Resume payment for an unpaid order whose session may have been closed.
exports.resumePayment = async (req, res) => {
  const order = await loadOwnOrder(req);
  // Only the customer pays; admins can view the order but not open payments on it.
  if (!ownsOrder(req, order)) throw forbidden();
  if (order.status !== 'pending_payment') throw conflict('This order is not awaiting payment');
  if (order.reservationExpiresAt && order.reservationExpiresAt <= new Date()) throw conflict('This order has expired. Please check out again.');
  if ((order.payment.attempts || 0) >= MAX_PAYMENT_ATTEMPTS || Date.now() - order.createdAt.getTime() > MAX_UNPAID_AGE_MS) {
    throw conflict('This order can no longer be paid. Please cancel it and check out again.');
  }
  const provider = getProvider();
  if (order.payment.provider === 'stripe' && order.payment.sessionId) {
    const status = await provider.getSessionStatus(order.payment.sessionId).catch(() => null);
    if (status?.paid) {
      const paid = await markOrderPaid(order._id, status);
      return res.json({ order: serializeOrder(paid), checkoutUrl: null });
    }
  }
  // The shopper may switch method (e.g. from PayPal to card) before paying.
  const method = req.body?.paymentMethod || order.payment.method || 'card';
  checkPaymentMethod(method, order.items);
  order.payment.method = method;
  // Never leave two payable sessions for one order.
  if (order.payment.sessionId && provider.expireSession) await provider.expireSession(order.payment.sessionId);
  // A new session must stay open at least 30 minutes (Stripe minimum), so the
  // stock reservation is renewed with it.
  order.reservationExpiresAt = new Date(Date.now() + getConfig().RESERVATION_MINUTES * 60 * 1000);
  order.payment.attempts = (order.payment.attempts || 0) + 1;
  const session = await provider.createCheckout(order);
  order.payment.sessionId = session.sessionId;
  await order.save();
  res.json({ order: serializeOrder(order), checkoutUrl: session.url });
};

exports.serializeOrder = serializeOrder;
