const { getConfig } = require('../../config/env');
const { toCents } = require('../../utils/money');
const { badRequest } = require('../../utils/httpError');

// The most one item may cost for Klarna to be offered (null = no limit).
const klarnaMaxItemPrice = () => getConfig().KLARNA_MAX_ITEM_PRICE || null;

// Refuses a payment method the shop does not take, or does not take for these
// items ([{ unitPriceCents }]). The storefront greys it out; this is the check.
const checkPaymentMethod = (method, items = []) => {
  const refuse = (message) => badRequest(message, [{ field: 'paymentMethod', message }]);
  if (!getConfig().paymentMethods.includes(method)) throw refuse('That payment method is not available');
  const max = klarnaMaxItemPrice();
  if (method === 'klarna' && max && items.some((i) => i.unitPriceCents > toCents(max))) {
    throw refuse(`Klarna is only available when every item costs £${max} or less. Please choose another way to pay.`);
  }
};

module.exports = { checkPaymentMethod, klarnaMaxItemPrice };
