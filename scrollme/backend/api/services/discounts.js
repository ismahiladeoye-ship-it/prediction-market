const crypto = require('node:crypto');
const DiscountCode = require('../models/discountCodeModel');
const Order = require('../models/orderModel');
const SiteContent = require('../models/siteContentModel');
const { toCents } = require('../utils/money');

// Money off a first order for joining the mailing list. The owner sets it in
// Admin → Mailing list; until then these apply. `maxOff` is the most one code
// takes off, in pounds (null = no limit).
const OFFER = 'offer';
const DEFAULT_OFFER = { on: true, percent: 10, maxOff: 10, days: 30 };
const DAY_MS = 24 * 60 * 60 * 1000;

const getOffer = async () => ({ ...DEFAULT_OFFER, ...(await SiteContent.findById(OFFER).lean())?.offer });

// Codes already given out keep working as they were promised.
const saveOffer = async (offer, userId) => {
  await SiteContent.findByIdAndUpdate(OFFER, { $set: { offer, updatedBy: userId } }, { upsert: true, runValidators: true });
  return getOffer();
};

// No letters or numbers that are easy to mix up: 0 and O, 1, I and L.
const CHARACTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = (percent) => `GIS${percent}-${Array.from({ length: 6 }, () => CHARACTERS[crypto.randomInt(CHARACTERS.length)]).join('')}`;

// A new code on the offer's terms, e.g. GIS10-7K4M2Q. It works to the end of its
// last day (UTC).
const issueCode = ({ percent, maxOff, days }) =>
  DiscountCode.create({
    code: newCode(percent),
    percent,
    maxOffCents: maxOff ? toCents(maxOff) : undefined,
    expiresAt: new Date(Date.now() + days * DAY_MS).setUTCHours(23, 59, 59, 999),
  });

const USED = 'That code has already been used.';

// Has this account, or this email address, bought anything yet? Orders that were
// cancelled or refunded don't count.
const hasBought = async ({ userId, email }) => {
  const who = [...(userId ? [{ userId }] : []), ...(email ? [{ email }] : [])];
  return who.length > 0 && Boolean(await Order.exists({ $or: who, status: { $in: Order.SOLD } }));
};

// Looks a code up for a shopper ({ userId or guestKey, email if known }):
// { discount } when it can be used, or { problem } saying why not.
const checkCode = async (code, { userId, guestKey, email }) => {
  const found = await DiscountCode.findOne({ code }).lean();
  if (!found) return { problem: "We don't recognise that code. Check it and try again." };
  if (found.expiresAt <= new Date()) return { problem: 'That code has expired.' };
  // An order they left unpaid is replaced when they check out again, which frees the code.
  const mine = userId ? { userId } : { guestKey };
  if (found.orderId && !(await Order.exists({ _id: found.orderId, status: 'pending_payment', ...mine }))) return { problem: USED };
  if (await hasBought({ userId, email })) return { problem: 'That code is for a first order only.' };
  return { discount: { code, percent: found.percent, maxOffCents: found.maxOffCents } };
};

// The same for the code kept on a bag, if there is one.
const bagDiscount = async (bag, email) => {
  if (!bag?.discountCode) return {};
  return checkCode(bag.discountCode, { userId: bag.userId, guestKey: bag.key, email });
};

// Takes a code for an order, in one step: false when another order got there first.
const claimCode = async (code, orderId) => {
  const claimed = await DiscountCode.updateOne({ code, orderId: { $exists: false } }, { $set: { orderId } });
  return claimed.modifiedCount === 1;
};

// The order fell through: its code can be used again until it runs out.
const releaseCode = (orderId) => DiscountCode.updateOne({ orderId }, { $unset: { orderId: 1 } });

module.exports = { getOffer, saveOffer, issueCode, hasBought, checkCode, bagDiscount, claimCode, releaseCode, USED };
