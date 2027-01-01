const Product = require('../models/productModel');
const { guestBagKey, findBag, newBag, saveBag, takeGuestBag, markBag } = require('../services/guests');
const { unitPriceCents, applyDiscount, computeTotals, totalsToJSON, deliveryOptions, deliveryMethods } = require('../services/pricing');
const { checkCode, bagDiscount } = require('../services/discounts');
const { getConfig } = require('../config/env');
const { fromCents } = require('../utils/money');
const { badRequest, notFound, conflict } = require('../utils/httpError');
const { MAX_PER_ITEM } = require('../validators/schemas');

// Stock counts stay private to the shop's admins, so shoppers are never told how many are left.
const TOO_MANY = "Sorry, we don't have that many in stock right now. Please choose fewer.";

// Keeps carts (and every request that prices them) bounded.
const MAX_CART_LINES = 50;

const sameLine = (item, productId, size) => item.productId.toString() === productId.toString() && (item.size || '') === (size || '');

const checkSize = (product, size) => {
  if (product.sizes?.length) {
    if (!size) throw badRequest('Please choose a size');
    if (!product.sizes.includes(size)) throw badRequest(`Size ${size} is not available for this product`);
    return size;
  }
  return '';
};

// Joins the stored cart with live product data. Prices always come from the
// product document, never from the client or from what was stored earlier.
// `email` is the shopper's, when known: each person can use one discount code.
const buildCartView = async (cart, { deliveryMethod = 'standard', email } = {}) => {
  const items = cart?.items || [];
  const products = await Product.find({ _id: { $in: items.map((i) => i.productId) } }).lean();
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const fullPrice = [];
  const issues = [];
  for (const item of items) {
    const product = byId.get(item.productId.toString());
    if (!product || !product.isActive) {
      issues.push({ productId: item.productId, size: item.size, message: 'This product is no longer available' });
      continue;
    }
    if (product.priceOnRequest) {
      issues.push({ productId: item.productId, size: item.size, message: `${product.name} is price on request. Ask us for a price instead.` });
      continue;
    }
    const unit = unitPriceCents(product);
    const line = {
      productId: product._id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      subcategory: product.subcategory,
      color: product.color,
      imageUrl: product.imageUrl,
      // `image` and `price` keep the field names used by the original frontend.
      image: product.imageUrl,
      size: item.size || '',
      quantity: item.quantity,
      inStock: product.stock > 0,
      unitPriceCents: unit,
      price: fromCents(unit),
      lineTotal: fromCents(unit * item.quantity),
    };
    if (product.stock < item.quantity) {
      issues.push({
        productId: product._id,
        size: line.size,
        message: product.stock <= 0 ? `${product.name} is out of stock` : `We don't have ${item.quantity} of ${product.name} right now. Please choose fewer.`,
      });
    } else if (item.quantity > MAX_PER_ITEM) {
      // Bags saved before the limit was lowered.
      issues.push({ productId: product._id, size: line.size, message: `You can buy at most ${MAX_PER_ITEM} of ${product.name}. Please choose fewer.` });
    }
    fullPrice.push(line);
  }
  const { discount, problem } = await bagDiscount(cart, email);
  const discounted = applyDiscount(fullPrice, discount);
  const takesOff = discounted.some((l) => l.discountCents > 0);
  const lines = problem ? fullPrice : discounted;
  const totals = computeTotals(lines, deliveryMethod);
  return {
    items: lines.map(({ unitPriceCents: _u, discountCents = 0, ...rest }) => ({ ...rest, discount: fromCents(discountCents) })),
    totalQuantity: lines.reduce((n, l) => n + l.quantity, 0),
    summary: totalsToJSON(totals),
    // A code that no longer works is only mentioned, and only stops an order, when it
    // would have taken something off.
    discountCode: discount && (takesOff || !problem) ? discount.code : null,
    discountPercent: discount && !problem ? discount.percent : null,
    discountProblem: (takesOff && problem) || null,
    deliveryMethod,
    deliveryOptions: deliveryOptions(totals.subtotalCents),
    // Order value from which standard delivery is free (null when there is none).
    freeShippingThreshold: getConfig().FREE_SHIPPING_THRESHOLD || null,
    shipToCountries: getConfig().shipToCountries,
    issues,
    // Internal, removed before sending.
    lines,
    codeUsed: takesOff && !problem ? discount.code : undefined,
  };
};

const send = async (res, cart, status = 200, message, deliveryMethod) => {
  const { lines: _lines, codeUsed: _codeUsed, ...view } = await buildCartView(cart, { deliveryMethod, email: res.req.user?.email });
  markBag(res.req, res, !res.req.user && Boolean(cart?.items.length || cart?.discountCode));
  // `guest` tells the storefront when it is no longer signed in.
  res.status(status).json({ ...(message ? { message } : {}), guest: !res.req.user, ...view });
};

// Finds the shopper's bag (req.bag, null when there is none yet): the account's
// or, without an account, this browser's. Items and a discount code added before
// signing in move into the account's bag; the same item in both keeps the larger
// quantity.
exports.loadBag = async (req, res, next) => {
  req.bag = await findBag({ userId: req.user?._id, guestKey: guestBagKey(req) });
  const moving = req.user ? await takeGuestBag(req, res) : null;
  if (moving?.items.length || moving?.discountCode) {
    const cart = req.bag || newBag(req);
    for (const { productId, size, quantity } of moving.items) {
      const existing = cart.items.find((i) => sameLine(i, productId, size));
      if (existing) existing.quantity = Math.max(existing.quantity, quantity);
      else if (cart.items.length < MAX_CART_LINES) cart.items.push({ productId, size, quantity });
    }
    if (moving.discountCode) cart.discountCode = moving.discountCode;
    await saveBag(req, res, cart);
    req.bag = cart;
  }
  next();
};

const chosenDelivery = (req) => (req.query.delivery === 'express' && deliveryMethods().includes('express') ? 'express' : 'standard');

exports.viewCart = async (req, res) => {
  await send(res, req.bag, 200, undefined, chosenDelivery(req));
};

// Add item to cart
exports.addToCart = async (req, res) => {
  const { productId, quantity } = req.body;
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw notFound('Product not found');
  if (product.priceOnRequest) throw conflict('This item is price on request. Ask us for a price instead.');
  const size = checkSize(product, req.body.size);

  const cart = req.bag || newBag(req);
  const existing = cart.items.find((i) => sameLine(i, productId, size));
  const newQty = (existing?.quantity || 0) + quantity;
  if (newQty > MAX_PER_ITEM) throw badRequest(`You can buy at most ${MAX_PER_ITEM} of one item`);
  if (newQty > product.stock) {
    throw conflict(product.stock <= 0 ? 'This product is out of stock' : TOO_MANY);
  }
  if (!existing && cart.items.length >= MAX_CART_LINES) throw badRequest(`Your bag can hold up to ${MAX_CART_LINES} different items`);
  if (existing) existing.quantity = newQty;
  else cart.items.push({ productId, size, quantity });
  await saveBag(req, res, cart);
  await send(res, cart, 200, 'Item added to cart');
};

// Update cart item quantity
exports.updateCartItem = async (req, res) => {
  const { productId, quantity, size } = req.body;
  const cart = req.bag;
  const item = cart?.items.find((i) => sameLine(i, productId, size));
  if (!item) throw notFound('Item not found in cart');
  const product = await Product.findById(productId).lean();
  if (product && quantity > product.stock) {
    throw conflict(product.stock <= 0 ? 'This product is out of stock' : TOO_MANY);
  }
  item.quantity = quantity;
  await saveBag(req, res, cart);
  await send(res, cart, 200, 'Cart item updated');
};

// Delete item from cart
exports.deleteCartItem = async (req, res) => {
  const { productId, size } = req.body;
  const cart = req.bag;
  const index = cart ? cart.items.findIndex((i) => sameLine(i, productId, size)) : -1;
  if (index === -1) throw notFound('Item not found in cart');
  cart.items.splice(index, 1);
  await saveBag(req, res, cart);
  await send(res, cart, 200, 'Item removed from cart');
};

// Clear entire cart
exports.clearCart = async (req, res) => {
  if (req.bag) {
    req.bag.items = [];
    await saveBag(req, res, req.bag);
  }
  await send(res, req.bag, 200, 'Cart cleared');
};

// Put a discount code on the bag.
exports.addDiscount = async (req, res) => {
  const { code } = req.body;
  const cart = req.bag;
  if (!cart?.items.length) throw badRequest('Your bag is empty');
  const { problem } = await checkCode(code, { userId: cart.userId, guestKey: cart.key, email: req.user?.email });
  if (problem) throw badRequest(problem, [{ field: 'code', message: problem }]);
  cart.discountCode = code;
  await saveBag(req, res, cart);
  await send(res, cart, 200, 'Discount added', chosenDelivery(req));
};

exports.removeDiscount = async (req, res) => {
  if (req.bag?.discountCode) {
    req.bag.discountCode = undefined;
    await saveBag(req, res, req.bag);
  }
  await send(res, req.bag, 200, 'Discount removed', chosenDelivery(req));
};

exports.buildCartView = buildCartView;
