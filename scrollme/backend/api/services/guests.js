const crypto = require('node:crypto');
const Cart = require('../models/cartModel');
const GuestCart = require('../models/guestCartModel');
const Order = require('../models/orderModel');
const { baseCookie, derivedKey, signTyped, verifyTyped } = require('./tokens');

// Shopping without an account. Two cookies, neither readable by scripts:
//   guestBag     a random token that finds this browser's bag
//   guestOrders  a signed list of the orders this browser may open
// The bag cookie never opens an order. Order emails to guests carry a private
// link, which adds that one order to the list in whichever browser opens it.
const BAG_COOKIE = 'guestBag';
const ORDERS_COOKIE = 'guestOrders';
const DAY_MS = 24 * 60 * 60 * 1000;
const BAG_DAYS = 30;
// As long as a sign-in lasts.
const ORDERS_DAYS = 7;
const MAX_LISTED_ORDERS = 10;
const cookieOptions = () => ({ ...baseCookie(), path: '/api' });

// Only a hash is stored, so a copy of the database cannot open anyone's bag.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('base64url');

const bagToken = (req) => {
  const token = req.cookies?.[BAG_COOKIE];
  return typeof token === 'string' && /^[\w-]{43}$/.test(token) ? token : null;
};
const guestBagKey = (req) => {
  const token = bagToken(req);
  return token ? hashToken(token) : null;
};

// The saved bag of an account ({ userId }) or a guest ({ guestKey }), or null.
const findBag = async ({ userId, guestKey }) => {
  if (userId) return Cart.findOne({ userId });
  return guestKey ? GuestCart.findOne({ key: guestKey }) : null;
};

// A bag that is about to get its first item. A guest always gets a new token
// here: one the browser sent that matches no bag is never taken as given.
const newBag = (req) => {
  if (req.user) return new Cart({ userId: req.user._id, items: [] });
  req.newBagToken = crypto.randomBytes(32).toString('base64url');
  return new GuestCart({ key: hashToken(req.newBagToken), items: [] });
};

// Saves a changed bag. A guest's is then kept for another 30 days.
const saveBag = async (req, res, bag) => {
  if (!req.user) {
    bag.expiresAt = new Date(Date.now() + BAG_DAYS * DAY_MS);
    res.cookie(BAG_COOKIE, req.newBagToken || bagToken(req), { ...cookieOptions(), maxAge: BAG_DAYS * DAY_MS });
  }
  await bag.save();
};

// Takes the bag this browser filled before its owner signed in, once: the
// guest copy is deleted as it is read, so two requests cannot both add it.
const takeGuestBag = async (req, res) => {
  const key = guestBagKey(req);
  if (!key) return [];
  res.clearCookie(BAG_COOKIE, cookieOptions());
  // An order left unpaid joins the account as well, so checking out again
  // replaces it instead of finding its own items on hold.
  await Order.updateMany({ guestKey: key, status: 'pending_payment' }, { $set: { userId: req.user._id }, $unset: { guestKey: 1 } });
  const bag = await GuestCart.findOneAndDelete({ key }).lean();
  return bag?.items || [];
};

const ordersKey = () => derivedKey('guest-orders');

const guestOrderIds = (req) => {
  try {
    const { ids } = verifyTyped(req.cookies?.[ORDERS_COOKIE], ordersKey(), 'guest-orders');
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

// Lets this browser open the order for the next 7 days.
const rememberGuestOrder = (req, res, orderId) => {
  const id = String(orderId);
  const ids = [id, ...guestOrderIds(req).filter((i) => i !== id)].slice(0, MAX_LISTED_ORDERS);
  const token = signTyped({ ids }, ordersKey(), 'guest-orders', `${ORDERS_DAYS}d`);
  res.cookie(ORDERS_COOKIE, token, { ...cookieOptions(), maxAge: ORDERS_DAYS * DAY_MS });
};

const forgetGuestOrders = (res) => res.clearCookie(ORDERS_COOKIE, cookieOptions());

// The private link in a guest's order emails. The key proves the link came
// from us; it is worked out from the order id, so nothing extra is stored.
const orderLinkKey = (orderId) => crypto.createHmac('sha256', derivedKey('guest-order-link')).update(String(orderId)).digest('base64url');
const guestOrderPath = (orderId) => `/api/orders/${orderId}/open?key=${orderLinkKey(orderId)}`;
const isOrderLinkKey = (orderId, key) => {
  const given = Buffer.from(String(key || ''));
  const expected = Buffer.from(orderLinkKey(orderId));
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
};

// Whose order is it? An account's order belongs to that account. A guest's
// belongs to a browser that placed it or opened its emailed link, and, once
// paid, to the account that has proven the order's email address is its own.
const ownsOrder = (req, order) => {
  if (order.userId) return Boolean(req.user && order.userId.equals(req.user._id));
  if (guestOrderIds(req).includes(String(order._id))) return true;
  return req.user?.emailVerified === true && req.user.email === order.email && ['paid', 'refunded'].includes(order.payment?.status);
};

// The same rule as a database filter, for an account's list of orders.
const ordersOf = (user) =>
  user.emailVerified === true
    ? { $or: [{ userId: user._id }, { userId: null, email: user.email, 'payment.status': { $in: ['paid', 'refunded'] } }] }
    : { userId: user._id };

module.exports = {
  BAG_COOKIE,
  ORDERS_COOKIE,
  guestBagKey,
  findBag,
  newBag,
  saveBag,
  takeGuestBag,
  rememberGuestOrder,
  forgetGuestOrders,
  guestOrderPath,
  isOrderLinkKey,
  ownsOrder,
  ordersOf,
};
