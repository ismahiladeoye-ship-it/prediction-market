const rateLimit = require('express-rate-limit');
const { getConfig } = require('../config/env');
const { MongoStore } = require('./rateLimitStore');

// `shared` limiters guard sign-in, codes, emails and orders: their counts live
// in the database so they hold across every running copy of the API.
const make = ({ shared, skip, ...options }) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests, please try again later.' },
    // Read per request so tests and operators can switch limiting off via config.
    skip: (req) => !getConfig().RATE_LIMIT_ENABLED || Boolean(skip?.(req)),
    ...(shared ? { store: new MongoStore(shared) } : {}),
    ...options,
  });

// Brute-force protection for credential endpoints.
const authLimiter = make({ shared: 'auth', windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true });
// Per account, so password guessing spread over many IPs is throttled too.
const loginAccountLimiter = make({
  shared: 'login',
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => String(req.body?.username || '').toLowerCase(),
});
// Two-factor codes: 5 wrong tries per account per 15 minutes.
const mfaAccountLimiter = make({
  shared: 'mfa',
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => String(req.mfaUser?._id),
});
// Sign-ups count whether or not they succeed: each account can hold stock in
// unpaid orders, so unlimited accounts would get round that limit.
const registerLimiter = make({ shared: 'register', windowMs: 60 * 60 * 1000, limit: 10 });
// Password-reset emails always "succeed" (the reply never says whether the
// address has an account), so every request counts: per IP, and per address
// so nobody can flood one person's inbox from many IPs.
const passwordResetLimiter = make({ shared: 'reset-ip', windowMs: 60 * 60 * 1000, limit: 10 });
const passwordResetEmailLimiter = make({
  shared: 'reset-email',
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: (req) => String(req.body?.email || '').toLowerCase(),
});
// New confirmation codes: 5 a day per account, and 10 an hour per IP address,
// so one visitor cannot use the shop to send streams of emails.
const verificationEmailLimiter = make({
  shared: 'verify-email',
  windowMs: 24 * 60 * 60 * 1000,
  limit: 5,
  keyGenerator: (req) => String(req.user?._id),
});
const verificationIpLimiter = make({ shared: 'verify-ip', windowMs: 60 * 60 * 1000, limit: 10 });
const checkoutLimiter = make({ shared: 'checkout', windowMs: 10 * 60 * 1000, limit: 30 });
// Guests, and accounts that have not confirmed their email: an unpaid order
// holds stock, and a guest can always start again with a new bag, so orders are
// counted per IP too. Phones on one mobile network can share an address, so not
// lower than this. Orders that were refused (a mistyped postcode) don't count.
const guestCheckoutLimiter = make({
  shared: 'guest-checkout',
  windowMs: 60 * 60 * 1000,
  limit: 30,
  skipFailedRequests: true,
  skip: (req) => req.user && req.user.emailVerified !== false,
});
// Each new guest bag is a database record: 100 an hour per IP.
const guestBagLimiter = make({ shared: 'guest-bag', windowMs: 60 * 60 * 1000, limit: 100, skip: (req) => req.user || req.bag });
// Guessing at discount codes: 20 wrong ones in 15 minutes from one address.
const discountLimiter = make({ shared: 'discount-code', windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true });
// General flood guard on every API request; kept in memory (no database write per request).
const apiLimiter = make({ windowMs: 60 * 1000, limit: 300 });
// Contact form: 5 messages an hour from one address.
const contactLimiter = make({ shared: 'contact', windowMs: 60 * 60 * 1000, limit: 5 });
// Mailing-list sign-ups always "succeed", so every request counts: 30 an hour per
// IP. Phones on one mobile network can share an address, so not lower than this.
const newsletterLimiter = make({ shared: 'newsletter', windowMs: 60 * 60 * 1000, limit: 30 });

module.exports = {
  authLimiter,
  loginAccountLimiter,
  mfaAccountLimiter,
  registerLimiter,
  passwordResetLimiter,
  passwordResetEmailLimiter,
  verificationEmailLimiter,
  verificationIpLimiter,
  checkoutLimiter,
  guestCheckoutLimiter,
  guestBagLimiter,
  discountLimiter,
  apiLimiter,
  contactLimiter,
  newsletterLimiter,
};
