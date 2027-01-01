const mongoose = require('mongoose');

// The mailing list: sign-ups from the footer and from the full-screen offer.
const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // The form they used: with createdAt, the record of their consent.
    source: { type: String, default: 'footer' },
    unsubscribedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscriber', subscriberSchema);
