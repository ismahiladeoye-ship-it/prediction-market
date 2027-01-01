const mongoose = require('mongoose');
const Cart = require('./cartModel');

// The bag of a shopper without an account. It is found by the hash of a random
// token kept in a cookie in their browser (services/guests.js), and is deleted
// 30 days after it was last changed.
const guestCartSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    items: Cart.schema.obj.items,
    discountCode: Cart.schema.obj.discountCode,
    // Set while a checkout is being placed (see services/orders.js).
    checkoutLockUntil: Date,
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);
guestCartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('GuestCart', guestCartSchema);
