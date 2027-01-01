const { getConfig } = require('../config/env');
const mailer = require('./mailer');
const { getShopDetails } = require('./shopDetails');
const { render, money } = require('./notifications');
const { linkKey, isLinkKey } = require('./tokens');
const { MongoStore } = require('../middleware/rateLimitStore');
const { afterResponse } = require('../utils/background');
const logger = require('../utils/logger');

// The link at the foot of a marketing email. Opening it changes nothing, as some
// inboxes open every link to check it; the button on the page does.
const UNSUBSCRIBE_LINK = 'unsubscribe';
const unsubscribeUrl = (id) => new URL(`/unsubscribe?id=${id}&key=${linkKey(UNSUBSCRIBE_LINK, id)}`, getConfig().APP_URL).toString();
const isUnsubscribeKey = (id, key) => isLinkKey(UNSUBSCRIBE_LINK, id, key);

// Codes go to addresses nobody has proven are theirs. Order emails share the same
// allowance (100 a day on Resend's free plan), so codes get at most half of it,
// and one address gets at most one a day. The code is on the page either way.
const CODE_EMAILS_PER_DAY = 50;
const DAY_MS = 24 * 60 * 60 * 1000;
const sentInAll = new MongoStore('code-mail');
const sentTo = new MongoStore('code-mail-to');
[sentInAll, sentTo].forEach((store) => store.init({ windowMs: DAY_MS }));

const canEmailCode = async (email) => {
  const config = getConfig();
  if (config.isProd && !config.emailConfigured) return false;
  if (!config.RATE_LIMIT_ENABLED) return true;
  if ((await sentTo.increment(email)).totalHits > 1) return false;
  if ((await sentInAll.increment('all')).totalHits <= CODE_EMAILS_PER_DAY) return true;
  logger.warn('code_email_cap_reached', { perDay: CODE_EMAILS_PER_DAY });
  return false;
};

// A code's last day. It runs to midnight UTC, so the date is read in UTC too.
const lastDay = (expiresAt) => expiresAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Emails a new code without making the visitor wait for the mail server.
const sendCode = (subscriber, { code, percent, maxOffCents, expiresAt }) =>
  afterResponse(
    (async () => {
      const shop = await getShopDetails();
      const unsubscribe = unsubscribeUrl(subscriber._id);
      const limit = maxOffCents ? `, takes up to ${money(maxOffCents, getConfig().CURRENCY).replace('.00', '')} off` : '';
      const content = render({
        shop,
        heading: `Here's ${percent}% off your first order`,
        blocks: [
          { text: 'Thanks for signing up. This is your code:' },
          { code },
          { text: `Add it in your bag or at the checkout. It works once${limit} and lasts until ${lastDay(expiresAt)}.` },
        ],
        button: { label: 'Shop now', url: new URL('/products', getConfig().APP_URL).toString() },
        unsubscribeUrl: unsubscribe,
      });
      await mailer.sendMail({
        to: subscriber.email,
        replyTo: shop.email || undefined,
        subject: `Your ${percent}% off code: ${code}`,
        unsubscribeUrl: unsubscribe,
        ...content,
      });
    })().catch((err) => logger.error('email_failed', { kind: 'discount_code', err }))
  );

module.exports = { canEmailCode, sendCode, isUnsubscribeKey, unsubscribeUrl, CODE_EMAILS_PER_DAY };
