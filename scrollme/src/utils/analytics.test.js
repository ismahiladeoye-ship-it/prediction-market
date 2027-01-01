import * as analytics from './analytics';

const ID = 'G-TEST1234';
const off = () => window[`ga-disable-${ID}`];
// What was handed to Google's script, e.g. ['event', 'view_item', {...}].
const sent = (command = 'event') => (window.dataLayer || []).map((entry) => Array.from(entry)).filter(([name]) => name === command);

const shoe = { _id: 'p1', name: 'Gel-Kayano 14', brand: 'ASICS', category: 'shoes', price: 95 };
const order = {
  orderNumber: 'GIS-ABC-123',
  email: 'sam@example.com',
  shippingAddress: { fullName: 'Sam Taylor', line1: '1 Example Street', phone: '07700 900123' },
  items: [{ productId: 'p1', name: 'Gel-Kayano 14', brand: 'ASICS', category: 'shoes', size: 'UK 9', quantity: 2, unitPrice: 95.1 }],
  summary: { subtotal: 190.2, shipping: 2.99, tax: 0, total: 193.19 },
};

describe('Google Analytics', () => {
  const OLD = process.env.REACT_APP_GA_ID;

  beforeEach(() => {
    localStorage.clear();
    delete window.dataLayer;
    delete window.gtag;
    delete window[`ga-disable-${ID}`];
    window.history.pushState({}, '', '/shoes/p1');
    process.env.REACT_APP_GA_ID = ID;
    analytics._resetForTests();
  });

  afterAll(() => {
    if (OLD === undefined) delete process.env.REACT_APP_GA_ID;
    else process.env.REACT_APP_GA_ID = OLD;
  });

  it('does nothing until it is switched on', () => {
    delete process.env.REACT_APP_GA_ID;
    analytics.acceptAnalytics();
    analytics.trackStep('view_item', [shoe]);
    expect(window.dataLayer).toBeUndefined();
  });

  it('counts only, with nothing for adverts', () => {
    analytics.acceptAnalytics();
    expect(sent('set')).toEqual([
      ['set', 'allow_google_signals', false],
      ['set', 'allow_ad_personalization_signals', false],
    ]);
    expect(sent('config')).toEqual([['config', ID]]);
  });

  it('does not credit the payment page for a visitor who comes back from it', () => {
    window.history.pushState({}, '', '/orders/1?checkout=success');
    analytics.acceptAnalytics();
    expect(sent('set')).toContainEqual(['set', 'ignore_referrer', true]);
  });

  it('sends the product being looked at once they press Accept', () => {
    analytics.trackStep('view_item', [shoe]);
    expect(window.dataLayer).toBeUndefined();
    analytics.acceptAnalytics();
    expect(sent()).toEqual([
      [
        'event',
        'view_item',
        {
          currency: 'GBP',
          value: 95,
          items: [{ item_id: 'p1', item_name: 'Gel-Kayano 14', item_brand: 'ASICS', item_category: 'shoes', price: 95, quantity: 1 }],
        },
      ],
    ]);
  });

  it('forgets earlier pages, and everything after Reject', () => {
    analytics.trackStep('view_item', [shoe]);
    window.history.pushState({}, '', '/men');
    analytics.acceptAnalytics();
    expect(sent()).toEqual([]);

    analytics._resetForTests();
    localStorage.clear();
    analytics.trackStep('view_item', [shoe]);
    analytics.rejectAnalytics();
    analytics.trackStep('add_to_cart', [shoe]);
    expect(sent()).toEqual([]);
  });

  it('stays off on the next pages when someone changes to Reject, and starts again on Accept', () => {
    analytics.acceptAnalytics();
    expect(off()).toBe(false);
    analytics.rejectAnalytics();
    expect(off()).toBe(true);
    analytics.pauseFor('/men');
    expect(off()).toBe(true);
    analytics.trackStep('view_item', [shoe]);
    expect(sent()).toEqual([]);
    analytics.acceptAnalytics();
    expect(off()).toBe(false);
    analytics.pauseFor('/admin');
    expect(off()).toBe(true);
  });

  it('counts a paid order once, with its number and no personal details', () => {
    analytics.acceptAnalytics();
    analytics.trackPurchase(order);
    analytics.trackPurchase({ ...order });
    const purchases = sent();
    expect(purchases).toHaveLength(1);
    expect(purchases[0][1]).toBe('purchase');
    expect(purchases[0][2]).toMatchObject({ transaction_id: 'GIS-ABC-123', currency: 'GBP', value: 190.2, shipping: 2.99, tax: 0 });
    expect(purchases[0][2].items[0]).toMatchObject({ item_id: 'p1', item_variant: 'UK 9', price: 95.1, quantity: 2 });
    expect(JSON.stringify(window.dataLayer.map((e) => Array.from(e)))).not.toMatch(/sam@|Taylor|Example Street|07700/);
  });

  it('takes a discount off the value of an order', () => {
    analytics.acceptAnalytics();
    analytics.trackPurchase({ ...order, orderNumber: 'GIS-DIS-1', summary: { ...order.summary, discount: 10, total: 183.19 } });
    expect(sent()[0][2]).toMatchObject({ value: 180.2, shipping: 2.99 });
  });

  it('never counts the unsubscribe page, whose address has a private key in it', () => {
    window.history.pushState({}, '', '/unsubscribe?id=1&key=secret');
    analytics.acceptAnalytics();
    expect(window.dataLayer).toBeUndefined();
    expect(off()).toBe(true);
  });

  it('leaves out the price of contact-to-buy items', () => {
    analytics.acceptAnalytics();
    analytics.trackStep('view_item', [{ ...shoe, priceOnRequest: true }]);
    expect(sent()[0][2]).toMatchObject({ value: 0 });
    expect(sent()[0][2].items[0].price).toBeUndefined();
  });

  it('remembers the choice for the visit when the browser blocks storage', () => {
    const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(analytics.getConsent()).toBeNull();
    analytics.acceptAnalytics();
    expect(analytics.getConsent()).toBe('accepted');
    expect(off()).toBe(false);
    get.mockRestore();
    set.mockRestore();
  });
});

describe('Cloudflare visit count', () => {
  const TOKEN = '0123456789abcdef0123456789abcdef';
  const OLD = { ga: process.env.REACT_APP_GA_ID, cf: process.env.REACT_APP_CF_ANALYTICS_TOKEN };
  const scripts = () => document.head.querySelectorAll('script[src^="https://static.cloudflareinsights.com/"]');
  // Cloudflare's script saves its settings here when it starts, then looks again
  // before everything it sends and sends nothing if it finds nothing.
  const cloudflareStarts = () => {
    window.__cfBeacon = { token: TOKEN };
  };
  const wouldSend = () => Boolean(window.__cfBeacon);

  beforeEach(() => {
    localStorage.clear();
    scripts().forEach((s) => s.remove());
    delete window.__cfBeacon;
    delete document.referrer;
    window.history.pushState({}, '', '/shoes/p1');
    delete process.env.REACT_APP_GA_ID;
    process.env.REACT_APP_CF_ANALYTICS_TOKEN = TOKEN;
    analytics._resetForTests();
  });

  afterAll(() => {
    delete window.__cfBeacon;
    delete document.referrer;
    Object.entries({ REACT_APP_GA_ID: OLD.ga, REACT_APP_CF_ANALYTICS_TOKEN: OLD.cf }).forEach(([name, value]) => {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    });
  });

  it.each([undefined, '', 'G-JW12345', '<script>', `${TOKEN}0`])('does nothing until it is switched on (%s)', (value) => {
    if (value === undefined) delete process.env.REACT_APP_CF_ANALYTICS_TOKEN;
    else process.env.REACT_APP_CF_ANALYTICS_TOKEN = value;
    analytics.countVisits(false);
    expect(scripts()).toHaveLength(0);
    expect(analytics.countingEnabled()).toBe(false);
  });

  it('counts from the first page without waiting for Accept, and adds the script once', () => {
    analytics.countVisits(false);
    analytics.countVisits(false);
    analytics.acceptAnalytics();
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0].type).toBe('module');
    expect(JSON.parse(scripts()[0].getAttribute('data-cf-beacon'))).toEqual({ token: TOKEN });
    cloudflareStarts();
    expect(wouldSend()).toBe(true);
  });

  it('stops at once on Reject, and starts again on Accept', () => {
    analytics.countVisits(false);
    cloudflareStarts();
    analytics.rejectAnalytics();
    expect(wouldSend()).toBe(false);
    analytics.acceptAnalytics();
    expect(wouldSend()).toBe(true);
  });

  it('stays off if Reject is pressed before the script has arrived', () => {
    analytics.countVisits(false);
    analytics.rejectAnalytics();
    cloudflareStarts();
    expect(wouldSend()).toBe(false);
  });

  it('never loads for someone who already said no, until they press Accept', () => {
    localStorage.setItem(analytics.CONSENT_KEY, 'rejected');
    analytics.countVisits(false);
    expect(scripts()).toHaveLength(0);
    analytics.acceptAnalytics();
    expect(scripts()).toHaveLength(1);
  });

  it('leaves out staff, and stops when a member of staff signs in', () => {
    analytics.countVisits(true);
    analytics.acceptAnalytics();
    expect(scripts()).toHaveLength(0);
    analytics.countVisits(false);
    cloudflareStarts();
    expect(wouldSend()).toBe(true);
    analytics.countVisits(true);
    expect(wouldSend()).toBe(false);
  });

  it('never counts the staff pages, or the unsubscribe page', () => {
    for (const path of ['/admin/orders', '/unsubscribe?id=1&key=secret']) {
      window.history.pushState({}, '', path);
      analytics.countVisits(false);
      expect(scripts()).toHaveLength(0);
    }
    window.history.pushState({}, '', '/');
    analytics.countVisits(false);
    cloudflareStarts();
    window.history.pushState({}, '', '/admin');
    expect(wouldSend()).toBe(false);
  });

  it('does not take someone coming back from the payment page for a new visit', () => {
    analytics.countVisits(false);
    expect(document.referrer).toBe('');
    analytics._resetForTests();
    window.history.pushState({}, '', '/orders/1?checkout=success');
    analytics.countVisits(false);
    expect(document.referrer).toBe(`${window.location.origin}/`);
  });

  it('leaves the shop alone when the browser will not allow the off switch', () => {
    const define = jest.spyOn(Reflect, 'defineProperty').mockReturnValue(false);
    expect(() => analytics.countVisits(false)).not.toThrow();
    expect(scripts()).toHaveLength(0);
    define.mockRestore();
  });
});
