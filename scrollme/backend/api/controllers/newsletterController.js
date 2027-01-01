const Subscriber = require('../models/subscriberModel');
const Order = require('../models/orderModel');
const { getOffer, saveOffer, offerProducts, liveOffer, issueCode, hasUsedCode } = require('../services/discounts');
const { canEmailCode, sendCode, isUnsubscribeKey } = require('../services/mailingList');
const { newBag, saveBag } = require('../services/guests');
const { badRequest } = require('../utils/httpError');
const { fromCents } = require('../utils/money');
const logger = require('../utils/logger');

const current = { unsubscribedAt: { $exists: false } };

// Idempotent: signing up twice is not an error and does not reveal whether the
// address was already on the list (everyone gets a code, and each person can use
// one).
exports.subscribe = async (req, res) => {
  const { email, source } = req.body;
  const subscriber = await Subscriber.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, source }, $unset: { unsubscribedAt: 1 } },
    { upsert: true, new: true }
  );
  const offer = await liveOffer();
  const { user } = req;
  if (!offer || (user && (await hasUsedCode({ userId: user._id, email: user.email })))) {
    return res.json({ message: 'Thanks for subscribing! You will hear about new drops and restocks first.', discount: null });
  }
  const discount = await issueCode(offer);
  // Put on this browser's bag straight away, so there's nothing to copy out.
  const bag = req.bag || newBag(req);
  bag.discountCode = discount.code;
  await saveBag(req, res, bag);
  const emailed = await canEmailCode(email);
  if (emailed) sendCode(subscriber, discount);
  const { code, percent, maxOffCents, expiresAt } = discount;
  res.json({
    message: 'Thanks for signing up!',
    discount: { code, percent, maxOff: maxOffCents ? fromCents(maxOffCents) : null, expiresAt, emailed },
  });
};

// The button on the page an email's "Unsubscribe" link opens.
exports.unsubscribe = async (req, res) => {
  const { id, key } = req.body;
  if (!isUnsubscribeKey(id, key)) throw badRequest("That link isn't complete. Please open it again from our email.");
  await Subscriber.updateOne({ _id: id, ...current }, { $set: { unsubscribedAt: new Date() } });
  res.json({ message: "You've been unsubscribed. We won't send you any more marketing emails." });
};

// A page at a time, newest first, so a long list stays quick to load.
exports.listSubscribers = async (req, res) => {
  const { page, limit } = req.validatedQuery;
  const [subscribers, total] = await Promise.all([
    Subscriber.find(current)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('email createdAt -_id')
      .lean(),
    Subscriber.countDocuments(current),
  ]);
  res.json({ page, limit, total, totalPages: Math.ceil(total / limit), subscribers });
};

// Admin → Mailing list: the offer, its products, and what its codes have done so far.
const offerReport = async () => {
  const offer = await getOffer();
  const [products, [used]] = await Promise.all([
    offerProducts(offer),
    Order.aggregate([
      { $match: { discountCode: { $exists: true }, status: { $in: Order.SOLD } } },
      { $group: { _id: null, orders: { $sum: 1 }, off: { $sum: '$amounts.discountCents' } } },
    ]),
  ]);
  return { offer, products, used: { orders: used?.orders || 0, off: fromCents(used?.off || 0) } };
};

exports.getOffer = async (req, res) => {
  res.json(await offerReport());
};

exports.updateOffer = async (req, res) => {
  await saveOffer(req.body, req.user._id);
  logger.info('admin_action', { action: 'offer_update', adminId: String(req.user._id), ...req.body });
  res.json({ message: 'Offer saved', ...(await offerReport()) });
};
