const mongoose = require('mongoose');

// A code for money off one order. Everyone who joins the mailing list gets their
// own (services/discounts.js), so one that is posted online only works once.
const discountCodeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    percent: { type: Number, required: true, min: 1, max: 50 },
    // The most it takes off an order (not set = no limit).
    maxOffCents: { type: Number, min: 1 },
    expiresAt: { type: Date, required: true },
    // The order it was used on; cleared if that order is cancelled or refunded.
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  },
  { timestamps: true }
);
// Deleted 90 days after running out.
discountCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
discountCodeSchema.index({ orderId: 1 }, { sparse: true });

module.exports = mongoose.model('DiscountCode', discountCodeSchema);
