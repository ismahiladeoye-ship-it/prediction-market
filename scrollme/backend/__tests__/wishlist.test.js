const request = require('supertest');
const { useTestApp, signedInAgent, createProduct } = require('./helpers/setup');

const ctx = useTestApp();

describe('wishlist', () => {
  it('requires authentication', async () => {
    expect((await request(ctx.app).get('/api/wishlist')).status).toBe(401);
  });

  it('adds, de-duplicates, removes and persists per user', async () => {
    const p1 = await createProduct({ name: 'One' });
    const p2 = await createProduct({ name: 'Two' });
    const a = await signedInAgent(ctx.app);
    const b = await signedInAgent(ctx.app);

    await a.agent.post('/api/wishlist').send({ productId: p1.id });
    await a.agent.post('/api/wishlist').send({ productId: p1.id });
    const res = await a.agent.post('/api/wishlist').send({ productId: p2.id });
    expect(res.body.items.map((i) => i.name)).toEqual(['One', 'Two']);

    expect((await b.agent.get('/api/wishlist')).body.items).toEqual([]);

    const removed = await a.agent.delete(`/api/wishlist/${p1.id}`);
    expect(removed.body.items.map((i) => i.name)).toEqual(['Two']);
    // Persisted server-side: a fresh session sees the same list.
    const again = await request.agent(ctx.app);
    await again.post('/api/auth/login').send({ username: a.user.username, password: 'Str0ng!Passw0rd' });
    expect((await again.get('/api/wishlist')).body.items.map((i) => i.name)).toEqual(['Two']);
  });

  it('merges a guest wishlist on sign-in, skipping unknown products', async () => {
    const p1 = await createProduct({ name: 'One' });
    const p2 = await createProduct({ name: 'Two', isActive: false });
    const { agent } = await signedInAgent(ctx.app);
    const res = await agent.post('/api/wishlist/merge').send({ productIds: [p1.id, p2.id, '507f1f77bcf86cd799439011'] });
    expect(res.body.items.map((i) => i.name)).toEqual(['One']);
    expect((await agent.post('/api/wishlist/merge').send({ productIds: ['bad'] })).status).toBe(400);
  });

  it('keeps a guest list in a cookie their pages can read, until they sign in', async () => {
    const savedBy = (res) => (res.headers['set-cookie'] || []).find((c) => c.startsWith('savedItems='));
    const ids = Array.from({ length: 101 }, (_, i) => i.toString(16).padStart(24, '0'));
    const keep = (agent, productIds) => agent.put('/api/wishlist/guest').send({ productIds });
    const guest = request(ctx.app);

    const two = await keep(guest, [ids[1], ids[2], ids[1]]);
    expect(two.status).toBe(204);
    expect(savedBy(two)).toMatch(new RegExp(`^savedItems=${ids[1]}.${ids[2]}; Max-Age=2592000; Path=/;`));
    expect(savedBy(two)).not.toMatch(/HttpOnly/);
    // The newest 100: a cookie holds about 4,000 characters.
    const many = savedBy(await keep(guest, ids)).split(';')[0];
    expect(many).not.toContain(ids[0]);
    expect(many).toContain(ids[100]);
    expect(many.length).toBeLessThan(3000);
    expect(savedBy(await keep(guest, []))).toMatch(/^savedItems=; Path=\/; Expires=Thu, 01 Jan 1970/);
    expect((await keep(guest, ['x; Path=/evil'])).status).toBe(400);

    const product = await createProduct({ name: 'One' });
    const { agent } = await signedInAgent(ctx.app);
    const merged = await agent.post('/api/wishlist/merge').send({ productIds: [product.id] });
    expect(merged.body.items.map((i) => i.name)).toEqual(['One']);
    expect(savedBy(merged)).toMatch(/^savedItems=;/);
  });

  it('rejects unknown products', async () => {
    const { agent } = await signedInAgent(ctx.app);
    expect((await agent.post('/api/wishlist').send({ productId: '507f1f77bcf86cd799439011' })).status).toBe(404);
  });
});
