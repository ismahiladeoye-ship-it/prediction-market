const crypto = require('node:crypto');
const DiscountCode = require('../models/discountCodeModel');
const Order = require('../models/orderModel');
const Product = require('../models/productModel');
const SiteContent = require('../models/siteContentModel');
const { toCents } = require('../utils/money');

// Money off chosen products for joining the mailing list. The owner sets it in
// Admin → Mailing list; until then these apply. `maxOff` is the most one code takes
// off, in pounds (null = no limit).
const OFFER = 'offer';
const DEFAULT_OFFER = {
  on: true,
  percent: 10,
  maxOff: null,
  days: 30,
  productIds: [
    '6b29e30c833161d07d53cd6a', // Saucony ProGrid Omni 9 – Grey/Silver
    '6b2a05799b4c5444885dc311', // Saucony Ride Millennium – Black/Silver
    '6b345e2b6c4b8f0ee6adb235', // Saucony Ride Millennium – Cream/Pink
    '6b345e2b6c4b8f0ee6adb236', // Saucony Ride Millennium – Brown/Silver
    '6b2a05799b4c5444885dc310', // Saucony ProGrid Guide 7 Women's – White/Pink
  ],
};
const DAY_MS = 24 * 60 * 60 * 1000;

const getOffer = async () => ({ ...DEFAULT_OFFER, ...(await SiteContent.findById(OFFER).lean())?.offer });

const saveOffer = (offer, userId) => SiteContent.findByIdAndUpdate(OFFER, { $set: { offer, updatedBy: userId } }, { upsert: true, runValidators: true });

// The offer's products, in the owner's order, with what a product tile shows.
// `inStock` is false for any that can't be bought online right now.
const offerProducts = async ({ productIds }) => {
  const found = await Product.find({ _id: { $in: productIds } })
    .select('name brand price retailPrice department category subcategory color imageUrl stock isActive priceOnRequest')
    .lean();
  return productIds
    .map((id) => found.find((p) => p._id.equals(id)))
    .filter(Boolean)
    .map(({ stock, isActive, priceOnRequest, ...p }) => ({ ...p, inStock: Boolean(isActive && stock > 0 && !priceOnRequest) }));
};

// What the shop is offering right now, or null: switched off, or nothing in it can
// be bought.
const liveOffer = async () => {
  const offer = await getOffer();
  const products = offer.on ? (await offerProducts(offer)).filter((p) => p.inStock) : [];
  return products.length ? { ...offer, products } : null;
};

// No letters or numbers that are easy to mix up: 0 and O, 1, I and L.
const CHARACTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = (percent) => `GIS${percent}-${Array.from({ length: 6 }, () => CHARACTERS[crypto.randomInt(CHARACTERS.length)]).join('')}`;

// A new code on the offer's terms, e.g. GIS10-7K4M2Q. It works to the end of its
// last day (UTC).
const issueCode = ({ percent, maxOff, days, productIds }) =>
  DiscountCode.create({
    code: newCode(percent),
    percent,
    maxOffCents: maxOff ? toCents(maxOff) : undefined,
    productIds,
    expiresAt: new Date(Date.now() + days * DAY_MS).setUTCHours(23, 59, 59, 999),
  });

const USED = 'That code has already been used.';

// One each: has this account, or this email address, already bought something with a
// code? Orders that were cancelled or refunded don't count.
const hasUsedCode = async ({ userId, email }) => {
  const who = [...(userId ? [{ userId }] : []), ...(email ? [{ email }] : [])];
  return who.length > 0 && Boolean(await Order.exists({ $or: who, discountCode: { $exists: true }, status: { $in: Order.SOLD } }));
};

// Looks a code up for a shopper ({ userId or guestKey, email if known }). Gives what
// it takes off (`discount`) and, when it can't be used, why not (`problem`).
const checkCode = async (code, { userId, guestKey, email }) => {
  const found = await DiscountCode.findOne({ code }).lean();
  if (!found) return { problem: "We don't recognise that code. Check it and try again." };
  // What it was given out for, and whatever has joined the offer since.
  const offer = await getOffer();
  const discount = {
    code,
    percent: found.percent,
    maxOffCents: found.maxOffCents,
    productIds: new Set([...found.productIds, ...(offer.on ? offer.productIds : [])].map(String)),
  };
  if (found.expiresAt <= new Date()) return { discount, problem: 'That code has expired.' };
  // An order they left unpaid is replaced when they check out again, which frees the code.
  const mine = userId ? { userId } : { guestKey };
  if (found.orderId && !(await Order.exists({ _id: found.orderId, status: 'pending_payment', ...mine }))) return { discount, problem: USED };
  if (await hasUsedCode({ userId, email })) return { discount, problem: "You've already used one of our codes." };
  return { discount };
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

module.exports = {
  getOffer,
  saveOffer,
  offerProducts,
  liveOffer,
  issueCode,
  hasUsedCode,
  checkCode,
  bagDiscount,
  claimCode,
  releaseCode,
  USED,
};
