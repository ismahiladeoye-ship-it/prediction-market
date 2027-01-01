const { getConfig } = require('../config/env');
const { toCents, fromCents } = require('../utils/money');

// Express is offered only when it has a price (SHIPPING_EXPRESS).
const deliveryMethods = () => (getConfig().SHIPPING_EXPRESS === undefined ? ['standard'] : ['standard', 'express']);

// The single source of truth for what a product costs. The storefront shows
// `price`, so that is what is charged.
const unitPriceCents = (product) => toCents(product.price);

const shippingCents = (subtotalCents, deliveryMethod = 'standard') => {
  const config = getConfig();
  if (subtotalCents === 0) return 0;
  const threshold = toCents(config.FREE_SHIPPING_THRESHOLD);
  if (deliveryMethod === 'standard' && threshold > 0 && subtotalCents >= threshold) return 0;
  return toCents(deliveryMethod === 'express' ? config.SHIPPING_EXPRESS : config.SHIPPING_STANDARD);
};

// Gives each line its share of what a code ({ percent, maxOffCents, productIds })
// takes off: nothing for a product the code doesn't cover. Rounding the running
// total keeps the sum right to the penny.
const applyDiscount = (lines, discount) => {
  const covered = (l) => (discount?.productIds.has(String(l.productId)) ? l.unitPriceCents * l.quantity : 0);
  const coveredCents = lines.reduce((sum, l) => sum + covered(l), 0);
  if (!coveredCents) return lines.map((l) => ({ ...l, discountCents: 0 }));
  const offCents = Math.min(Math.round((coveredCents * discount.percent) / 100), discount.maxOffCents ?? Infinity);
  let priced = 0;
  let given = 0;
  return lines.map((l) => {
    priced += covered(l);
    const discountCents = Math.round((offCents * priced) / coveredCents) - given;
    given += discountCents;
    return { ...l, discountCents };
  });
};

// lines: [{ unitPriceCents, quantity, discountCents }]. Free delivery goes by the
// price before the discount, so using a code never adds a delivery charge.
const computeTotals = (lines, deliveryMethod = 'standard') => {
  const config = getConfig();
  const subtotalCents = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
  const discountCents = lines.reduce((sum, l) => sum + (l.discountCents || 0), 0);
  const taxCents = Math.round((subtotalCents - discountCents) * config.TAX_RATE);
  const ship = shippingCents(subtotalCents, deliveryMethod);
  return {
    subtotalCents,
    discountCents,
    taxCents,
    shippingCents: ship,
    totalCents: subtotalCents - discountCents + taxCents + ship,
  };
};

const totalsToJSON = (totals) => ({
  subtotal: fromCents(totals.subtotalCents),
  discount: fromCents(totals.discountCents),
  tax: fromCents(totals.taxCents),
  shipping: fromCents(totals.shippingCents),
  total: fromCents(totals.totalCents),
  currency: getConfig().CURRENCY,
});

const deliveryOptions = (subtotalCents) =>
  deliveryMethods().map((method) => ({
    method,
    label: method === 'express' ? 'Express delivery (1-2 working days)' : 'Standard delivery (3-5 working days)',
    price: fromCents(shippingCents(subtotalCents || 1, method)),
  }));

module.exports = { deliveryMethods, unitPriceCents, applyDiscount, computeTotals, totalsToJSON, deliveryOptions };
