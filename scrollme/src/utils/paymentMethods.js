import { shortPrice } from './format';

// Methods the shop takes but not for these items, each with the reason shown
// beside it. `prices` are single-item prices; the limit comes from the API
// (/payments/methods), which also refuses the order.
export const unavailableMethods = (prices, { klarnaMaxItemPrice } = {}) =>
  klarnaMaxItemPrice && prices.some((price) => price > klarnaMaxItemPrice)
    ? { klarna: `Only when every item is ${shortPrice(klarnaMaxItemPrice)} or less` }
    : {};
