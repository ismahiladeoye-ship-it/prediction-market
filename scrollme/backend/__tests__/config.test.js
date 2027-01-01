const { loadConfig, isLiveStripeKey } = require('../api/config/env');

const base = { MONGODB_URI: 'mongodb://x/y', JWT_SECRET: 'a', REFRESH_TOKEN_SECRET: 'b' };
const strong = (c) => c.repeat(40);
// A valid production configuration to vary one setting at a time.
const prod = { ...base, NODE_ENV: 'production', JWT_SECRET: strong('a'), REFRESH_TOKEN_SECRET: strong('b'), MFA_SECRET_KEY: strong('m') };

describe('configuration', () => {
  it('fails fast when required variables are missing', () => {
    expect(() => loadConfig({})).toThrow(/MONGODB_URI/);
  });

  it('rejects weak or shared secrets in production', () => {
    expect(() => loadConfig({ ...base, NODE_ENV: 'production', JWT_SECRET: 'someone', REFRESH_TOKEN_SECRET: strong('r') })).toThrow(/JWT_SECRET/);
    expect(() => loadConfig({ ...base, NODE_ENV: 'production', JWT_SECRET: strong('a'), REFRESH_TOKEN_SECRET: strong('a') })).toThrow(/must differ/);
  });

  it('requires its own strong key for two-factor secrets in production', () => {
    expect(() => loadConfig({ ...prod, MFA_SECRET_KEY: undefined })).toThrow(/MFA_SECRET_KEY/);
    expect(() => loadConfig({ ...prod, MFA_SECRET_KEY: 'short' })).toThrow(/MFA_SECRET_KEY/);
    expect(() => loadConfig({ ...prod, MFA_SECRET_KEY: prod.JWT_SECRET })).toThrow(/MFA_SECRET_KEY/);
    expect(loadConfig(prod).mfaKey).toHaveLength(32);
  });

  it('refuses the mock payment provider in production', () => {
    expect(() => loadConfig({ ...prod, PAYMENT_PROVIDER: 'mock' })).toThrow(/mock/);
  });

  it('defaults to a UK store: pounds, £2.99 delivery, free from £50, no express, UK addresses', () => {
    const c = loadConfig(base);
    expect(c.CURRENCY).toBe('gbp');
    expect(c.SHIPPING_STANDARD).toBe(2.99);
    expect(c.FREE_SHIPPING_THRESHOLD).toBe(50);
    expect(c.SHIPPING_EXPRESS).toBeUndefined();
    expect(c.shipToCountries).toEqual(['GB']);
    expect(loadConfig({ ...base, SHIPPING_EXPRESS: '' }).SHIPPING_EXPRESS).toBeUndefined();
    expect(loadConfig({ ...base, SHIPPING_EXPRESS: '4.99' }).SHIPPING_EXPRESS).toBe(4.99);
    expect(loadConfig({ ...base, SHIP_TO_COUNTRIES: 'gb, ie' }).shipToCountries).toEqual(['GB', 'IE']);
    expect(() => loadConfig({ ...base, SHIP_TO_COUNTRIES: 'United Kingdom' })).toThrow(/SHIP_TO_COUNTRIES/);
  });

  it('refuses live Stripe keys unless explicitly allowed', () => {
    expect(() => loadConfig({ ...base, STRIPE_SECRET_KEY: 'sk_live_123' })).toThrow(/live key/);
    expect(loadConfig({ ...base, STRIPE_SECRET_KEY: 'sk_live_123', STRIPE_ALLOW_LIVE: 'true' }).STRIPE_ALLOW_LIVE).toBe(true);
    expect(loadConfig({ ...base, STRIPE_SECRET_KEY: 'sk_test_123' }).STRIPE_SECRET_KEY).toBe('sk_test_123');
    // Restricted live keys take real payments too.
    expect(() => loadConfig({ ...base, STRIPE_SECRET_KEY: 'rk_live_123' })).toThrow(/live key/);
    expect(loadConfig({ ...base, STRIPE_SECRET_KEY: 'rk_live_123', STRIPE_ALLOW_LIVE: 'true' }).STRIPE_ALLOW_LIVE).toBe(true);
  });

  it('treats full and restricted live Stripe keys as live', () => {
    expect(['sk_live_1', 'rk_live_1'].map(isLiveStripeKey)).toEqual([true, true]);
    expect(['sk_test_1', 'rk_test_1', '', undefined, 'live_sk_1'].map(isLiveStripeKey)).toEqual([false, false, false, false, false]);
  });

  it('turns on email (and sign-up codes) with a Resend API key or an SMTP address', () => {
    expect(loadConfig(base)).toMatchObject({ emailConfigured: false, emailVerificationRequired: false });
    expect(loadConfig({ ...base, RESEND_API_KEY: '  ' }).emailConfigured).toBe(false);
    const resend = loadConfig({ ...base, RESEND_API_KEY: ' re_test_123\n' });
    expect(resend).toMatchObject({ RESEND_API_KEY: 're_test_123', emailConfigured: true, emailVerificationRequired: true });
    expect(loadConfig({ ...base, SMTP_URL: 'smtps://u:p@smtp.example.com:465' }).emailConfigured).toBe(true);
    expect(loadConfig({ ...base, RESEND_API_KEY: 're_test_123', EMAIL_VERIFICATION: 'off' }).emailVerificationRequired).toBe(false);
  });

  it('sends through Resend with just its API key, ahead of SMTP_URL', async () => {
    const saved = { ...process.env };
    Object.assign(process.env, { RESEND_API_KEY: 're_test_123', SMTP_URL: 'smtps://resend:@smtp.resend.com:465' });
    try {
      await jest.isolateModulesAsync(async () => {
        const nodemailer = require('nodemailer');
        const send = jest.fn().mockResolvedValue({});
        const create = jest.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail: send });
        const { sendMail } = require('../api/services/mailer');
        expect(await sendMail({ to: 'a@example.com', subject: 'Hi', text: 'Hi' })).toEqual({ delivered: true });
        expect(send.mock.calls[0][0].list).toBeUndefined();
        // Marketing emails also tell mail apps how to unsubscribe.
        await sendMail({ to: 'a@example.com', subject: 'Hi', text: 'Hi', unsubscribeUrl: 'https://shop.example/unsubscribe?id=1' });
        expect(send.mock.calls[1][0].list).toEqual({ unsubscribe: 'https://shop.example/unsubscribe?id=1' });
        expect(create).toHaveBeenCalledWith({ host: 'smtp.resend.com', port: 465, secure: true, auth: { user: 'resend', pass: 're_test_123' } });
      });
    } finally {
      process.env = saved;
    }
  });

  it('uses secure cookies by default in production', () => {
    const c = loadConfig(prod);
    expect(c.cookieSecure).toBe(true);
    expect(loadConfig(base).cookieSecure).toBe(false);
  });
});
