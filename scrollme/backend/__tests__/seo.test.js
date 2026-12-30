const request = require('supertest');
const { useTestApp, createProduct } = require('./helpers/setup');
const { buildShoppingFeed, buildSitemap } = require('../api/services/seoFeeds');

describe('Google feed builder (no database)', () => {
  const shipping = { standard: 2.99, freeFrom: 50 };
  const base = {
    _id: 'p1',
    name: 'Hoodie',
    description: 'Soft hoodie',
    price: 33,
    stock: 3,
    department: 'men',
    category: 'clothing',
    subcategory: 'hoodies-sweatshirts',
    brand: 'Nike',
    color: 'Black',
  };

  it('leaves out products without a real photo and escapes text', () => {
    const { xml, items, skipped } = buildShoppingFeed(
      [
        { ...base, _id: 'a', images: [], imageUrl: '' },
        { ...base, _id: 'b', name: 'Tom & Jerry <Tee>', images: ['https://getitsourced.com/product-photos/x.webp'] },
        { ...base, _id: 'c', images: ['https://example.com/drawing.svg'] },
      ],
      { siteUrl: 'https://getitsourced.com', shopName: 'Get It Sourced', shipping }
    );
    expect(skipped).toBe(2);
    expect(items).toBe(1);
    expect(xml).toContain('<title>Tom &amp; Jerry &lt;Tee&gt;</title>');
    expect(xml).not.toContain('<g:id>a</g:id>');
    expect(xml).toContain('<link>https://getitsourced.com/clothing/b</link>');
    expect(xml).toContain('<g:price>33.00 GBP</g:price>');
    expect(xml).toContain('<g:price>2.99 GBP</g:price>'); // delivery under £50
    expect(xml).toContain('<g:gender>male</g:gender>');
    expect(xml).toContain('<g:identifier_exists>no</g:identifier_exists>');
  });

  it('leaves out contact-to-buy items, which cannot be bought on their page', () => {
    const images = ['https://getitsourced.com/product-photos/x.webp'];
    const { xml, items, skipped } = buildShoppingFeed(
      [
        { ...base, _id: 'premium', price: 810, priceOnRequest: true, images },
        { ...base, _id: 'normal', priceOnRequest: false, images },
      ],
      { siteUrl: 'https://getitsourced.com', shopName: 'Get It Sourced', shipping }
    );
    expect({ items, skipped }).toEqual({ items: 1, skipped: 1 });
    expect(xml).toContain('<g:id>normal</g:id>');
    expect(xml).not.toContain('premium');
    expect(xml).not.toContain('810.00');
  });

  it('lists clothing once per size, grouped, with free delivery from £50', () => {
    const { xml, items } = buildShoppingFeed([{ ...base, price: 120, sizes: ['S', 'M', 'UK 9.5'], images: ['/product-photos/h.webp'] }], {
      siteUrl: 'https://getitsourced.com/',
      shopName: 'Get It Sourced',
      shipping,
    });
    expect(items).toBe(3);
    expect(xml).toContain('<g:id>p1-UK_9.5</g:id>');
    expect(xml.match(/<g:item_group_id>p1<\/g:item_group_id>/g)).toHaveLength(3);
    expect(xml).toContain('<g:image_link>https://getitsourced.com/product-photos/h.webp</g:image_link>');
    expect(xml).toContain('<g:price>0.00 GBP</g:price>');
  });

  it('sitemap lists shop pages, menu sections that have products, and products', () => {
    const xml = buildSitemap(
      [
        { _id: 'p9', department: 'electronics', category: 'gaming', subcategory: 'consoles', updatedAt: new Date('2026-12-01') },
        { _id: 'p8', department: 'women', category: 'activewear', subcategory: 'joggers' },
        { _id: 'p7', department: 'unisex', category: 'shoes-boots', subcategory: 'trainers' },
      ],
      'https://getitsourced.com'
    );
    expect(xml).toContain('<loc>https://getitsourced.com/</loc>');
    expect(xml).toContain('<loc>https://getitsourced.com/women/joggers</loc>');
    expect(xml).toContain('<loc>https://getitsourced.com/women/activewear</loc>');
    expect(xml).toContain('<loc>https://getitsourced.com/men/shoes</loc>');
    expect(xml).toContain('<loc>https://getitsourced.com/women/shoes</loc>');
    expect(xml).not.toContain('/men/joggers<');
    expect(xml).not.toContain('/women/jackets<');
    expect(xml).not.toContain('/men/clothing<');
    expect(xml).toContain('<loc>https://getitsourced.com/electronics/gaming/consoles</loc>');
    expect(xml).toContain('<url><loc>https://getitsourced.com/gaming/p9</loc><lastmod>2026-12-01</lastmod></url>');
  });
});

describe('Google files served by the shop', () => {
  const ctx = useTestApp();

  beforeEach(async () => {
    await createProduct({ name: 'Photo Tee', subcategory: 't-shirts', price: 40, images: ['https://getitsourced.com/product-photos/t.webp'], sizes: ['M'] });
    await createProduct({ name: 'Drawing Tee', subcategory: 't-shirts', price: 40, imageUrl: '' });
    await createProduct({
      name: 'Hidden Tee',
      subcategory: 't-shirts',
      price: 40,
      images: ['https://getitsourced.com/product-photos/h.webp'],
      isActive: false,
    });
  });

  it('serves the sitemap with active products only', async () => {
    const res = await request(ctx.app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/xml/);
    expect(res.headers['cache-control']).toMatch(/s-maxage=3600/);
    expect((res.text.match(/<url>/g) || []).length).toBeGreaterThan(10);
    const hidden = await request(ctx.app).get('/api/product/list?limit=100');
    expect(hidden.body.products).toHaveLength(2);
    for (const p of hidden.body.products) expect(res.text).toContain(`/${p._id}<`);
  });

  it('serves the Shopping feed with only active products that have a photo', async () => {
    const premium = await createProduct({
      name: 'Premium Tee',
      subcategory: 't-shirts',
      price: 640,
      priceOnRequest: true,
      images: ['https://getitsourced.com/product-photos/p.webp'],
    });
    expect((await request(ctx.app).get('/sitemap.xml')).text).toContain(`/${premium.id}<`);
    const res = await request(ctx.app).get('/api/feeds/google-shopping.xml');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toMatch(/s-maxage=3600/);
    expect(res.text).toContain('<title>Photo Tee</title>');
    expect(res.text).not.toContain('Drawing Tee');
    expect(res.text).not.toContain('Hidden Tee');
    expect(res.text).not.toContain('Premium Tee');
    expect(res.text).not.toContain('640.00');
  });
});
