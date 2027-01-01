const Order = require('../models/orderModel');
const mailer = require('./mailer');
const { getConfig } = require('../config/env');
const { getShopDetails, notifyAddress } = require('./shopDetails');
const { guestOrderPath } = require('./guests');
const logger = require('../utils/logger');
const { afterResponse } = require('../utils/background');

// Emails to customers (order confirmation, shipped, refunded) and alerts to
// the shop owner (new order, new contact message). Sending never blocks or
// fails the request that triggered it; problems are logged as email_failed.

const COUNTRY_NAMES = { GB: 'United Kingdom' };

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const money = (cents, currency) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: (currency || 'gbp').toUpperCase() }).format(cents / 100);

const appUrl = (path) => new URL(path, getConfig().APP_URL).toString();
// A guest has no account to sign in to, so their emails link straight in.
const orderUrl = (order) => appUrl(order.userId ? `/orders/${order._id}` : guestOrderPath(order._id));

const firstName = (fullName) =>
  String(fullName || '')
    .trim()
    .split(/\s+/)[0] || 'there';

const shopFooterLines = (shop) =>
  [
    shop.legalName && shop.legalName !== shop.name ? `${shop.name} is a trading name of ${shop.legalName}` : shop.name,
    ...String(shop.address || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean),
    [shop.companyNumber && `Company number ${shop.companyNumber}`, shop.vatNumber && `VAT number ${shop.vatNumber}`].filter(Boolean).join(' · '),
  ].filter(Boolean);

// One email, as plain text and simple HTML. Blocks are { text } paragraphs,
// { lines } (address-like), { quote } (what someone wrote to us), { code } (a
// discount code) or { rows: [[label, value], ...] }; all escaped. Marketing
// emails have an unsubscribeUrl.
const render = ({ shop, heading, blocks, button, unsubscribeUrl }) => {
  const footer = shopFooterLines(shop);
  const text = [
    heading,
    '',
    ...blocks.flatMap((b) => {
      if (b.rows) return [...b.rows.map(([l, v]) => `${l}  ${v}`), ''];
      if (b.lines) return [...b.lines, ''];
      if (b.quote) return [...b.quote.split('\n').map((l) => `> ${l}`), ''];
      return [b.code || b.text, ''];
    }),
    ...(button ? [`${button.label}: ${button.url}`, ''] : []),
    '—',
    ...footer,
    ...(unsubscribeUrl ? ['', `Unsubscribe: ${unsubscribeUrl}`] : []),
  ].join('\n');

  const block = (b) => {
    if (b.rows) {
      return `<table role="presentation" width="100%" style="border-collapse:collapse;margin:0 0 18px">${b.rows
        .map(
          ([l, v], i) =>
            `<tr><td style="padding:6px 0;${i === b.rows.length - 1 && b.total ? 'font-weight:700;border-top:1px solid #ddd' : ''}">${escapeHtml(
              l
            )}</td><td align="right" style="padding:6px 0;white-space:nowrap;${i === b.rows.length - 1 && b.total ? 'font-weight:700;border-top:1px solid #ddd' : ''}">${escapeHtml(v)}</td></tr>`
        )
        .join('')}</table>`;
    }
    if (b.lines) return `<p style="margin:0 0 18px;line-height:1.5">${b.lines.map(escapeHtml).join('<br>')}</p>`;
    if (b.quote) {
      return `<blockquote style="margin:0 0 18px;padding:0 0 0 14px;border-left:3px solid #ddd;color:#555;line-height:1.5">${b.quote
        .split('\n')
        .map(escapeHtml)
        .join('<br>')}</blockquote>`;
    }
    if (b.code) {
      return `<p style="margin:0 0 18px;padding:16px;border:2px dashed #111;border-radius:10px;text-align:center;font-size:24px;font-weight:700;letter-spacing:2px">${escapeHtml(
        b.code
      )}</p>`;
    }
    return `<p style="margin:0 0 18px;line-height:1.5">${escapeHtml(b.text)}</p>`;
  };
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="background:#111;color:#fff;padding:18px 24px;border-radius:12px 12px 0 0;font-size:20px;letter-spacing:2px;font-weight:700">${escapeHtml(
    shop.name.toUpperCase()
  )}</div>
<div style="background:#fff;padding:24px;border-radius:0 0 12px 12px">
<h1 style="font-size:20px;margin:0 0 18px">${escapeHtml(heading)}</h1>
${blocks.map(block).join('\n')}
${
  button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.url)}" style="background:#111;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;display:inline-block">${escapeHtml(
        button.label
      )}</a></p>`
    : ''
}
</div>
<p style="font-size:12px;color:#666;line-height:1.5;padding:16px 8px">${footer.map(escapeHtml).join('<br>')}${
    unsubscribeUrl ? `<br><a href="${escapeHtml(unsubscribeUrl)}" style="color:#666">Unsubscribe</a>` : ''
  }</p>
</div></body></html>`;
  return { text, html };
};

const send = async (message, context) => {
  try {
    if (!message.to) {
      logger.warn('email_skipped_no_recipient', context);
      return false;
    }
    await mailer.sendMail(message);
    return true;
  } catch (err) {
    logger.error('email_failed', { ...context, err });
    return false;
  }
};

// Each order email goes out once, even if payment is confirmed twice
// (webhook and return page) or an admin repeats a status change.
const claim = async (orderId, key) => {
  const res = await Order.updateOne({ _id: orderId, [`notifications.${key}`]: { $exists: false } }, { $set: { [`notifications.${key}`]: new Date() } });
  return res.modifiedCount === 1;
};

const itemRows = (order) => order.items.map((i) => [`${i.name}${i.size ? ` (size ${i.size})` : ''} × ${i.quantity}`, money(i.lineTotalCents, order.currency)]);

const totalRows = (order) => [
  ['Subtotal', money(order.amounts.subtotalCents, order.currency)],
  ...(order.amounts.discountCents ? [['Discount', `−${money(order.amounts.discountCents, order.currency)}`]] : []),
  ['Delivery', order.amounts.shippingCents ? money(order.amounts.shippingCents, order.currency) : 'Free'],
  ...(order.amounts.taxCents ? [['Tax', money(order.amounts.taxCents, order.currency)]] : []),
  ['Total', money(order.amounts.totalCents, order.currency)],
];

const addressLines = (a) =>
  [a.fullName, a.line1, a.line2, [a.city, a.postalCode].filter(Boolean).join(' '), COUNTRY_NAMES[a.country] || a.country].filter(Boolean);

const contactLine = (shop) => (shop.email ? `Questions? Reply to this email or write to ${shop.email}.` : `Questions? Contact us at ${appUrl('/contact-us')}.`);

const orderConfirmation = (order, shop) =>
  render({
    shop,
    heading: `Thanks for your order, ${firstName(order.shippingAddress.fullName)}`,
    blocks: [
      { text: `We've received your payment for order ${order.orderNumber}. Next, we'll source it for you.` },
      { rows: itemRows(order) },
      { rows: totalRows(order), total: true },
      { text: 'Delivering to:' },
      { lines: addressLines(order.shippingAddress) },
      { text: `Delivery usually takes ${shop.deliveryEstimate}. We'll email you when your order is out for delivery.` },
      {
        text: `Changed your mind? You can cancel within 14 days of receiving your order, and we accept returns of unused items within 30 days. See ${appUrl(
          '/returns'
        )} for how to return an item.`,
      },
      { text: contactLine(shop) },
    ],
    button: { label: 'View your order', url: orderUrl(order) },
  });

const orderShipped = (order, shop) =>
  render({
    shop,
    heading: 'Your order is out for delivery',
    blocks: [
      { text: `Good news, ${firstName(order.shippingAddress.fullName)}: order ${order.orderNumber} is out for delivery.` },
      ...(order.trackingNumber ? [{ text: `Tracking number: ${order.trackingNumber}` }] : []),
      { rows: itemRows(order) },
      { text: 'Delivering to:' },
      { lines: addressLines(order.shippingAddress) },
      { text: contactLine(shop) },
    ],
    button: { label: 'Track your order', url: orderUrl(order) },
  });

const orderRefunded = (order, shop) =>
  render({
    shop,
    heading: `Your refund for order ${order.orderNumber}`,
    blocks: [
      {
        text: `We've refunded ${money(
          order.amounts.totalCents,
          order.currency
        )} to the payment method you used. Refunds usually reach your account within 5–10 working days, depending on your bank.`,
      },
      { text: contactLine(shop) },
    ],
    button: { label: 'View your order', url: orderUrl(order) },
  });

const newOrderAlert = (order, shop) =>
  render({
    shop,
    heading: `New order ${order.orderNumber}: ${money(order.amounts.totalCents, order.currency)}`,
    blocks: [
      ...(order.attention ? [{ text: `Needs attention: ${order.attention}` }] : []),
      { rows: itemRows(order) },
      { rows: totalRows(order), total: true },
      { text: `Customer: ${order.email}` },
      { lines: [...addressLines(order.shippingAddress), order.shippingAddress.phone].filter(Boolean) },
      { text: `Delivery: ${order.deliveryMethod}` },
    ],
    button: { label: 'Open in admin', url: appUrl(`/admin/orders?q=${encodeURIComponent(order.orderNumber)}`) },
  });

// After payment: confirmation to the customer and an alert to the owner.
const notifyOrderPaid = async (order) => {
  try {
    const shop = await getShopDetails();
    if (await claim(order._id, 'confirmation')) {
      await send(
        { to: order.email, replyTo: shop.email || undefined, subject: `Order confirmed: ${order.orderNumber}`, ...orderConfirmation(order, shop) },
        { kind: 'order_confirmation', orderId: String(order._id) }
      );
    }
    if (await claim(order._id, 'ownerAlert')) {
      await send(
        { to: await notifyAddress(), subject: `New order ${order.orderNumber}`, ...newOrderAlert(order, shop) },
        { kind: 'new_order_alert', orderId: String(order._id) }
      );
    }
  } catch (err) {
    logger.error('email_failed', { kind: 'order_paid', orderId: String(order._id), err });
  }
};

// Shipped and refunded orders: tell the customer.
const notifyOrderStatus = async (order) => {
  const templates = { shipped: ['shipped', orderShipped, 'Your order is out for delivery'], refunded: ['refunded', orderRefunded, 'Refund issued'] };
  const entry = templates[order.status];
  if (!entry) return;
  const [key, template, subject] = entry;
  try {
    if (!(await claim(order._id, key))) return;
    const shop = await getShopDetails();
    await send(
      { to: order.email, replyTo: shop.email || undefined, subject: `${subject}: ${order.orderNumber}`, ...template(order, shop) },
      { kind: `order_${key}`, orderId: String(order._id) }
    );
  } catch (err) {
    logger.error('email_failed', { kind: `order_${key}`, orderId: String(order._id), err });
  }
};

// A contact-page message: alert the owner, with a link to answer it in Admin.
// No reply address: an answer from the owner's own inbox would show it to the
// customer, so answers go out from the shop (sendMessageReply).
const notifyNewMessage = async (msg) => {
  try {
    const shop = await getShopDetails();
    const sourcing = msg.kind === 'sourcing';
    const priceAsk = msg.kind === 'price';
    const content = render({
      shop,
      heading: priceAsk ? `Price request from ${msg.name}` : sourcing ? `Sourcing request from ${msg.name}` : `Message from ${msg.name}`,
      blocks: [
        {
          rows: [
            ['From', `${msg.name} <${msg.email}>`],
            ...(msg.phone ? [['Phone', msg.phone]] : []),
            ...(msg.orderNumber ? [['Order', msg.orderNumber]] : []),
            ...(msg.item ? [[priceAsk ? 'Price wanted for' : 'Looking for', msg.item]] : []),
            ...(msg.size ? [['Size', msg.size]] : []),
            ...(msg.budget ? [['Budget', msg.budget]] : []),
          ],
        },
        { text: msg.message },
        {
          text: `Press the button to answer. Your answer goes out from ${shop.name}, so they never see your own email address. Please don't press Reply on this email: it won't reach them.`,
        },
      ],
      button: { label: 'Answer this message', url: appUrl(`/admin/messages?message=${msg._id}`) },
    });
    await send(
      {
        to: await notifyAddress(),
        subject: priceAsk ? `Price request: ${msg.item}` : sourcing ? `New sourcing request: ${msg.item}` : `New message from ${msg.name}`,
        ...content,
      },
      { kind: 'new_message_alert', messageId: String(msg._id) }
    );
  } catch (err) {
    logger.error('email_failed', { kind: 'new_message_alert', messageId: String(msg._id), err });
  }
};

const messageReplySubject = (msg, shop) => {
  if (msg.kind === 'price') return `Your price request: ${msg.item}`;
  if (msg.kind === 'sourcing') return `Your request: ${msg.item}`;
  return `Re: your message to ${shop.name}`;
};

const messageReply = (msg, text, shop) => {
  const asked = new Date(msg.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });
  const about = msg.item && !msg.message.includes(msg.item) ? `${msg.item}\n` : '';
  return render({
    shop,
    heading: `Hi ${firstName(msg.name)},`,
    blocks: [
      ...text.split(/\n\s*\n/).map((paragraph) => ({ lines: paragraph.split('\n') })),
      { text: `You wrote on ${asked}:` },
      { quote: `${about}${msg.message}` },
      {
        text: shop.email
          ? 'Want to write back? Reply to this email or use the button.'
          : "Want to write back? Please use the button, as we can't see replies to this email.",
      },
    ],
    button: { label: 'Write back', url: appUrl(`/contact-us${msg.item ? `?about=${encodeURIComponent(msg.item)}` : ''}`) },
  });
};

// An answer from Admin → Messages, sent to the customer from the shop's own
// address. Resolves to whether it went; the admin waits for this one.
const sendMessageReply = async (msg, text) => {
  try {
    const shop = await getShopDetails();
    const { delivered } = await mailer.sendMail({
      to: msg.email,
      replyTo: shop.email || undefined,
      subject: messageReplySubject(msg, shop),
      ...messageReply(msg, text, shop),
    });
    // Without a mail server, local development logs the email instead.
    return delivered || !getConfig().isProd;
  } catch (err) {
    logger.error('email_failed', { kind: 'message_reply', messageId: String(msg._id), err });
    return false;
  }
};

// Daily price check summary for the owner: counts, then the changes themselves
// (the first 80; the rest are counted).
const PRICE_REPORT_LINES = 80;
const sendPriceSyncReport = async ({ checked = 0, pagesChecked = 0, unreachable = 0, changes = [], warning = '' }) => {
  const shop = await getShopDetails();
  const count = (type) => changes.filter((c) => c.type === type).length;
  const pounds = (v) => (typeof v === 'number' ? money(Math.round(v * 100), 'gbp') : '');
  const line = (c) =>
    c.type === 'price'
      ? [c.name, `${pounds(c.from)} → ${pounds(c.to)}`]
      : c.type === 'hidden'
        ? [c.name, `Hidden (${c.reason})`]
        : c.type === 'back'
          ? [c.name, `Back in the shop at ${pounds(c.to)}`]
          : [c.name, `Sizes now ${c.to}`];
  const shown = changes.slice(0, PRICE_REPORT_LINES);
  const content = render({
    shop,
    heading: 'Daily price check',
    blocks: [
      ...(warning ? [{ text: warning }] : []),
      {
        rows: [
          ['Products checked', String(checked)],
          ['Supplier pages read', `${pagesChecked}${unreachable ? ` (${unreachable} could not be read; those items were left as they were)` : ''}`],
          ['Prices changed', String(count('price'))],
          ['Hidden (sold out or outside your rules)', String(count('hidden'))],
          ['Back in the shop', String(count('back'))],
          ['Sizes updated', String(count('sizes'))],
        ],
      },
      ...(shown.length ? [{ rows: shown.map(line) }] : [{ text: 'Nothing needed changing today.' }]),
      ...(changes.length > shown.length ? [{ text: `…and ${changes.length - shown.length} more changes.` }] : []),
      { text: 'Prices you set by hand were left alone.' },
    ],
    button: { label: 'Open products in admin', url: appUrl('/admin/products') },
  });
  await send(
    { to: await notifyAddress(), subject: `Daily price check: ${count('price')} prices changed, ${count('hidden')} hidden, ${count('back')} back`, ...content },
    { kind: 'price_sync_report' }
  );
};

// Callers do not wait for emails; afterResponse keeps them sending on Vercel.
module.exports = {
  notifyOrderPaid: (order) => afterResponse(notifyOrderPaid(order)),
  notifyOrderStatus: (order) => afterResponse(notifyOrderStatus(order)),
  notifyNewMessage: (msg) => afterResponse(notifyNewMessage(msg)),
  sendMessageReply,
  sendPriceSyncReport,
  render,
  money,
  escapeHtml,
};
