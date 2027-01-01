const http = require('node:http');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../../api/app');
const { resetConfig } = require('../../api/config/env');
const User = require('../../api/models/userModel');
const Product = require('../../api/models/productModel');
const { getOffer, saveOffer } = require('../../api/services/discounts');
const { encrypt, totp } = require('../../api/services/mfa');

const STRONG_PASSWORD = 'Str0ng!Passw0rd';
// Authenticator key given to test admins (admin features need two-factor).
const TEST_MFA_SECRET = 'KRSXG5CTMVRXEZLUKRSXG5CTMVRXEZLU';
const isAdminRole = (roles = []) => roles.some((r) => r === 'admin' || r === 'super_admin');

// Connects to this file's database and returns helpers bound to a fresh app.
// The app's server stays open for the whole file. Left to itself, supertest opens
// one per agent and closes it as soon as the agent's first answer arrives, which
// cuts off requests sent at the same time that are still waiting to be picked up.
const useTestApp = () => {
  const ctx = {};
  beforeAll(async () => {
    resetConfig();
    await mongoose.connect(process.env.MONGODB_URI);
    await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
    ctx.app = http.createServer(createApp());
    await new Promise((resolve) => ctx.app.listen(0, resolve));
  });
  afterEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });
  afterAll(async () => {
    await new Promise((resolve) => ctx.app.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  return ctx;
};

let counter = 0;
const createUser = async (overrides = {}) => {
  counter += 1;
  return User.create({
    firstName: 'Test',
    lastName: 'User',
    username: `user${counter}`,
    email: `user${counter}@example.com`,
    password: STRONG_PASSWORD,
    ...overrides,
  });
};

// Returns a supertest agent that keeps cookies, already signed in. Admins get
// two-factor set up and pass the code step, as in production.
const signedInAgent = async (app, overrides = {}) => {
  const withMfa = isAdminRole(overrides.roles) && overrides.mfa === undefined;
  const user = await createUser(withMfa ? { ...overrides, mfa: { enabled: true, secret: encrypt(TEST_MFA_SECRET), recoveryCodes: [] } } : overrides);
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ username: user.username, password: STRONG_PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  if (res.body.mfaRequired) {
    const verified = await agent.post('/api/auth/mfa/verify').send({ code: totp(TEST_MFA_SECRET).generate() });
    if (verified.status !== 200) throw new Error(`two-factor failed: ${verified.status} ${JSON.stringify(verified.body)}`);
  }
  return { agent, user };
};

const createProduct = (overrides = {}) =>
  Product.create({
    name: 'Slim Fit Casual Shirt',
    description: 'A shirt',
    price: 49.99,
    department: 'men',
    category: 'clothing',
    subcategory: 'shirts',
    brand: 'greenfibre',
    stock: 10,
    imageUrl: 'https://example.com/shirt.jpg',
    color: 'Blue',
    sizes: ['S', 'M', 'L'],
    ...overrides,
  });

// The mailing-list offer: changes some of its terms, or adds a new £75 product to it.
// Plain createProduct() makes one it doesn't cover.
const changeOffer = async (changes) => saveOffer({ ...(await getOffer()), ...changes });
const createOfferProduct = async (overrides) => {
  const product = await createProduct({ name: 'Trainers', sizes: [], price: 75, ...overrides });
  await changeOffer({ productIds: [...(await getOffer()).productIds, product.id] });
  return product;
};

// Code emails are sent after the response; waits for one (to `to`, if given)
// and returns its 6-digit code.
const emailedCode = async (mailSpy, to) => {
  for (let i = 0; i < 100; i += 1) {
    const call = [...mailSpy.mock.calls].reverse().find(([m]) => !to || m.to === to);
    if (call) return call[0].subject.match(/\d{6}/)[0];
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error('No code email was sent');
};

module.exports = { useTestApp, createUser, signedInAgent, createProduct, changeOffer, createOfferProduct, emailedCode, STRONG_PASSWORD, TEST_MFA_SECRET };
