const request = require('supertest');
const Product = require('../api/models/productModel');
const { useTestApp, createProduct } = require('./helpers/setup');

const ctx = useTestApp();

const seed = async () => {
  await createProduct({
    name: 'Blue Denim Jeans',
    subcategory: 'jeans',
    brand: 'levis',
    price: 60,
    createdAt: new Date('2024-01-01'),
    ratings: { averageRating: 4.5 },
  });
  await createProduct({ name: 'Red Cotton Tshirt', subcategory: 't-shirts', brand: 'freesoul', price: 15, createdAt: new Date('2024-03-01'), color: 'Red' });
  await createProduct({ name: 'White Linen Shirt', subcategory: 'shirts', brand: 'greenfibre', price: 35, createdAt: new Date('2024-02-01'), stock: 0 });
  await createProduct({ name: 'Hidden Shirt', subcategory: 'shirts', price: 5, isActive: false });
};

// What a shopper can buy online comes before what they can't.
describe('the order of the lists', () => {
  const at = (day) => new Date(`2026-12-${day}`);
  beforeEach(async () => {
    await createProduct({ name: 'Older Trainers', brand: 'nike', price: 90, createdAt: at('01') });
    await createProduct({ name: 'Newer Trainers', brand: 'nike', price: 120, createdAt: at('02') });
    // Products from before contact-to-buy existed have no such field at all.
    await Product.updateOne({ name: 'Newer Trainers' }, { $unset: { priceOnRequest: 1 } });
    // Its photo is one the shop adds by name (src/shopPhotos.json).
    await createProduct({ name: 'Apple iPhone 17 256GB – Black', brand: 'apple', price: 650, imageUrl: '', createdAt: at('03') });
    await createProduct({ name: 'Uploaded Gallery', brand: 'nike', price: 30, imageUrl: '', images: ['https://example.com/a.webp'], createdAt: at('04') });
    await createProduct({ name: 'Drawing Only', brand: 'nike', price: 60, imageUrl: '', createdAt: at('05') });
    await createProduct({ name: 'Ask For Price', brand: 'nike', price: 10, priceOnRequest: true, createdAt: at('06') });
    await createProduct({ name: 'Sold Out', brand: 'nike', price: 20, stock: 0, createdAt: at('07') });
  });
  const names = async (query = '') => (await request(ctx.app).get(`/api/product/list?limit=50${query}`)).body.products.map((p) => p.name);

  it('puts items with a photo that can be bought first, then drawings, contact-only and sold-out items', async () => {
    const order = ['Uploaded Gallery', 'Apple iPhone 17 256GB – Black', 'Newer Trainers', 'Older Trainers', 'Drawing Only', 'Ask For Price', 'Sold Out'];
    expect(await names()).toEqual(order);
    // The same in a category, a brand and a search.
    expect(await names('&category=clothing')).toEqual(order);
    expect(await names('&brand=nike')).toEqual(order.filter((name) => !name.startsWith('Apple')));
    expect(await names('&q=trainers')).toEqual(['Newer Trainers', 'Older Trainers']);
  });

  it('keeps that order from page to page', async () => {
    const pages = await Promise.all([1, 2, 3, 4].map((page) => request(ctx.app).get(`/api/product/list?limit=2&page=${page}`)));
    expect(pages.flatMap((res) => res.body.products.map((p) => p.name))).toEqual(await names());
  });

  it('keeps a chosen order true for everything that can be bought, with or without a photo', async () => {
    const buyable = ['Uploaded Gallery', 'Drawing Only', 'Older Trainers', 'Newer Trainers', 'Apple iPhone 17 256GB – Black'];
    expect(await names('&sort=price_asc')).toEqual([...buyable, 'Ask For Price', 'Sold Out']);
    expect(await names('&sort=price_desc')).toEqual([...buyable.reverse(), 'Ask For Price', 'Sold Out']);
    expect(await names('&sort=name')).toEqual([
      'Apple iPhone 17 256GB – Black',
      'Drawing Only',
      'Newer Trainers',
      'Older Trainers',
      'Uploaded Gallery',
      'Ask For Price',
      'Sold Out',
    ]);
  });
});

describe('product catalogue', () => {
  beforeEach(seed);

  it('lists active products only, newest first and sold out last, with pagination metadata', async () => {
    const res = await request(ctx.app).get('/api/product/list?limit=2');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, limit: 2, totalProducts: 3, totalPages: 2 });
    expect(res.body.products.map((p) => p.name)).toEqual(['Red Cotton Tshirt', 'Blue Denim Jeans']);
    const page2 = await request(ctx.app).get('/api/product/list?limit=2&page=2');
    expect(page2.body.products.map((p) => p.name)).toEqual(['White Linen Shirt']);
  });

  it('caps the page size and how deep pages go', async () => {
    expect((await request(ctx.app).get('/api/product/list?limit=100000')).status).toBe(400);
    expect((await request(ctx.app).get('/api/product/list?page=1001')).status).toBe(400);
    expect((await request(ctx.app).get('/api/product/list?page=1000')).status).toBe(200);
  });

  it('searches across name, brand and category (case-insensitive, all words)', async () => {
    const byName = await request(ctx.app).get('/api/product/list?q=denim');
    expect(byName.body.products.map((p) => p.name)).toEqual(['Blue Denim Jeans']);
    const byBrand = await request(ctx.app).get('/api/product/list?q=FREESOUL');
    expect(byBrand.body.totalProducts).toBe(1);
    const multi = await request(ctx.app).get('/api/product/list?q=linen%20shirt');
    expect(multi.body.products.map((p) => p.name)).toEqual(['White Linen Shirt']);
    const regexChars = await request(ctx.app).get('/api/product/list?q=.*');
    expect(regexChars.status).toBe(200);
    expect(regexChars.body.totalProducts).toBe(0);
  });

  it('filters by category, brand, price range and stock', async () => {
    expect((await request(ctx.app).get('/api/product/list?category=clothing')).body.totalProducts).toBe(3);
    expect((await request(ctx.app).get('/api/product/list?category=clothing&subcategory=shirts')).body.totalProducts).toBe(1);
    expect((await request(ctx.app).get('/api/product/list?brand=levis')).body.totalProducts).toBe(1);
    // Several brands at once (brand sections); a single brand narrows it down.
    expect((await request(ctx.app).get('/api/product/list?brands=Levis,%20freesoul,nobody')).body.totalProducts).toBe(2);
    expect((await request(ctx.app).get('/api/product/list?brands=levis,freesoul&brand=freesoul')).body.totalProducts).toBe(1);
    expect((await request(ctx.app).get('/api/product/list?brands=.*')).body.totalProducts).toBe(0);
    const range = await request(ctx.app).get('/api/product/list?minPrice=20&maxPrice=50');
    expect(range.body.products.map((p) => p.name)).toEqual(['White Linen Shirt']);
    expect((await request(ctx.app).get('/api/product/list?inStock=true')).body.totalProducts).toBe(2);
  });

  it('keeps price-on-request items out of price ranges', async () => {
    await createProduct({ name: 'Ask For Price', category: 'clothing', price: 0, priceOnRequest: true });
    const range = await request(ctx.app).get('/api/product/list?minPrice=0&maxPrice=50');
    expect(range.body.products.map((p) => p.name)).not.toContain('Ask For Price');
  });

  it('lists products with an owner tag (the Premium page), in any letter case', async () => {
    await createProduct({ name: 'Goyard Backpack', price: 0, priceOnRequest: true, tags: ['Premium'] });
    await createProduct({ name: 'Timberland Premium Boots', price: 125, tags: ['special'] });
    const res = await request(ctx.app).get('/api/product/list?tag=premium');
    expect(res.status).toBe(200);
    expect(res.body.products.map((p) => p.name)).toEqual(['Goyard Backpack']);
    expect(res.body.products[0].priceOnRequest).toBe(true);
    expect((await request(ctx.app).get('/api/product/list?tag=pre.*')).status).toBe(400);
  });

  it('sorts by price and rating, keeping the sold-out shirt (£35) last', async () => {
    const asc = await request(ctx.app).get('/api/product/list?sort=price_asc');
    expect(asc.body.products.map((p) => p.price)).toEqual([15, 60, 35]);
    const desc = await request(ctx.app).get('/api/product/list?sort=price_desc');
    expect(desc.body.products.map((p) => p.price)).toEqual([60, 15, 35]);
    const rating = await request(ctx.app).get('/api/product/list?sort=rating');
    expect(rating.body.products[0].name).toBe('Blue Denim Jeans');
    expect((await request(ctx.app).get('/api/product/list?sort=bogus')).status).toBe(400);
  });

  it('rejects operator injection in query strings', async () => {
    expect((await request(ctx.app).get('/api/product/list?category[$ne]=x')).status).toBe(400);
    expect((await request(ctx.app).get('/api/product/list?minPrice[$gt]=0')).status).toBe(400);
  });

  it('returns an empty page (not an error) when nothing matches', async () => {
    const res = await request(ctx.app).get('/api/product/list?q=nothing-matches-this');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ totalProducts: 0, totalPages: 0, products: [] });
  });

  it('counts active products by department, category and subcategory', async () => {
    const res = await request(ctx.app).get('/api/product/categories');
    expect(res.body.counts).toHaveLength(3);
    expect(res.body.counts).toEqual(
      expect.arrayContaining([
        { department: 'men', category: 'clothing', subcategory: 'jeans', count: 1 },
        { department: 'men', category: 'clothing', subcategory: 'shirts', count: 1 },
        { department: 'men', category: 'clothing', subcategory: 't-shirts', count: 1 },
      ])
    );
  });

  it('lists the other colours of the same item on its product page', async () => {
    const headphones = { name: 'Studio Headphones', brand: 'apple', department: 'electronics', category: 'audio', subcategory: 'headphones', sizes: [] };
    const midnight = await createProduct({ ...headphones, color: 'Midnight', createdAt: new Date('2025-01-01') });
    const blue = await createProduct({ ...headphones, color: 'Blue', stock: 0, createdAt: new Date('2025-01-02') });
    await createProduct({ ...headphones, color: 'Orange', isActive: false });
    await createProduct({ ...headphones, brand: 'sony', color: 'Black' });

    const res = await request(ctx.app).get(`/api/product/${blue.id}`);
    expect(res.body.colours).toEqual([
      { _id: midnight.id, color: 'Midnight', category: 'audio', inStock: true },
      { _id: blue.id, color: 'Blue', category: 'audio', inStock: false },
    ]);
    // An item that comes in one colour has no colour choices.
    const single = await createProduct({ name: 'Plain Tee', color: 'White' });
    expect((await request(ctx.app).get(`/api/product/${single.id}`)).body.colours).toEqual([]);
  });

  it('links colourways named "Model – Colour" (shoes) on their product pages', async () => {
    const shoe = { brand: 'adidas', department: 'men', category: 'shoes-boots', subcategory: 'trainers', sizes: ['8', '9'] };
    const black = await createProduct({ ...shoe, name: 'Samba Suede Trainers – Black/White', color: 'Black/White', createdAt: new Date('2025-01-01') });
    const green = await createProduct({ ...shoe, name: 'Samba Suede Trainers – Green', color: 'Green', createdAt: new Date('2025-01-02') });
    // Different models and other brands are not colourways of this shoe.
    await createProduct({ ...shoe, name: 'Samba Suede Trainers XL – Green', color: 'Green' });
    await createProduct({ ...shoe, brand: 'nike', name: 'Samba Suede Trainers – Red', color: 'Red' });
    await createProduct({ ...shoe, name: 'Samba Suede Trainers – Blue', color: 'Navy' });
    // The women's version of the same shoe has its own colours.
    const women = await createProduct({ ...shoe, department: 'women', name: 'Samba Suede Trainers – Pink', color: 'Pink' });
    const womenWhite = await createProduct({ ...shoe, department: 'women', name: 'Samba Suede Trainers – White', color: 'White' });

    const res = await request(ctx.app).get(`/api/product/${green.id}`);
    expect(res.body.colours.map((c) => [c._id, c.color])).toEqual([
      [black.id, 'Black/White'],
      [green.id, 'Green'],
    ]);
    const womens = await request(ctx.app).get(`/api/product/${women.id}`);
    expect(womens.body.colours.map((c) => [c._id, c.color])).toEqual([
      [women.id, 'Pink'],
      [womenWhite.id, 'White'],
    ]);
  });

  it('returns product details, 404 for unknown/inactive/malformed ids', async () => {
    const list = await request(ctx.app).get('/api/product/list');
    const id = list.body.products[0]._id;
    expect((await request(ctx.app).get(`/api/product/${id}`)).body.name).toBe('Red Cotton Tshirt');
    expect((await request(ctx.app).get('/api/product/507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await request(ctx.app).get('/api/product/notanid')).status).toBe(400);
    const hidden = await request(ctx.app).get('/api/product/list?q=hidden');
    expect(hidden.body.totalProducts).toBe(0);
  });
});

describe('men and women', () => {
  beforeEach(async () => {
    await createProduct({ name: 'Runner Sneaker', department: 'men', category: 'shoes-boots', subcategory: 'trainers' });
    await createProduct({ name: 'Heeled Boot', department: 'women', category: 'shoes-boots', subcategory: 'ankle-boots' });
    await createProduct({ name: 'Logo Tee', department: 'unisex', category: 'clothing', subcategory: 't-shirts' });
    await createProduct({ name: 'Silk Skirt', department: 'women', category: 'clothing', subcategory: 'skirts' });
    await createProduct({ name: 'Wireless Earbuds', department: 'electronics', category: 'audio', subcategory: 'earbuds' });
  });

  it('lists a department with unisex products, narrowed by category and subcategory', async () => {
    const names = async (query) => (await request(ctx.app).get(`/api/product/list?sort=name&${query}`)).body.products.map((p) => p.name);
    expect(await names('department=men')).toEqual(['Logo Tee', 'Runner Sneaker']);
    expect(await names('department=women')).toEqual(['Heeled Boot', 'Logo Tee', 'Silk Skirt']);
    expect(await names('department=women&category=shoes-boots')).toEqual(['Heeled Boot']);
    expect(await names('department=women&category=shoes-boots&subcategory=trainers')).toEqual([]);
    expect(await names('category=shoes-boots')).toEqual(['Heeled Boot', 'Runner Sneaker']);
    // Electronics is its own section: unisex clothing does not appear there.
    expect(await names('department=electronics')).toEqual(['Wireless Earbuds']);
    expect(await names('department=electronics&category=audio&subcategory=earbuds')).toEqual(['Wireless Earbuds']);
    expect(await names('q=ankle')).toEqual(['Heeled Boot']);
    expect((await request(ctx.app).get('/api/product/list?department=kids')).status).toBe(400);
  });

  it('lists a menu section from all of its categories', async () => {
    await createProduct({ name: 'Gym Jogger', department: 'women', category: 'activewear', subcategory: 'joggers' });
    await createProduct({ name: 'Fleece Jogger', department: 'men', category: 'clothing', subcategory: 'joggers' });
    await createProduct({ name: 'Wide Jean', department: 'women', category: 'clothing', subcategory: 'jeans' });
    const names = async (query) => (await request(ctx.app).get(`/api/product/list?sort=name&${query}`)).body.products.map((p) => p.name);
    expect(await names('department=women&section=joggers')).toEqual(['Gym Jogger']);
    expect(await names('department=men&section=joggers')).toEqual(['Fleece Jogger']);
    expect(await names('department=men&section=t-shirts')).toEqual(['Logo Tee']);
    expect(await names('department=women&section=shoes')).toEqual(['Heeled Boot']);
    expect(await names('department=women&section=shoes&category=shoes-boots&subcategory=ankle-boots')).toEqual(['Heeled Boot']);
    expect(await names('department=women&section=joggers&q=jean')).toEqual([]);
    expect((await request(ctx.app).get('/api/product/list?section=jeans')).status).toBe(400);
  });

  it('counts unisex products under their own department', async () => {
    const res = await request(ctx.app).get('/api/product/categories');
    expect(res.body.counts).toEqual(expect.arrayContaining([{ department: 'unisex', category: 'clothing', subcategory: 't-shirts', count: 1 }]));
  });
});

describe('taxonomy', () => {
  const backend = require('../api/config/taxonomy.json');
  const storefront = require('../../src/taxonomy.json');

  it('is the same for the API and the storefront menus', () => {
    expect(storefront).toEqual(backend);
  });

  it('has menu sections whose sources are real Men or Women categories', () => {
    const { SECTIONS, SECTION_DEPARTMENTS, findCategory, findSubcategory } = require('../api/config/taxonomy');
    expect(SECTION_DEPARTMENTS).toEqual(['men', 'women']);
    expect(SECTIONS.length).toBeLessThanOrEqual(12);
    expect(new Set(SECTIONS.map((s) => s.slug)).size).toBe(SECTIONS.length);
    for (const s of SECTIONS) {
      expect(s.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(s.sources.length).toBeGreaterThan(0);
      for (const src of s.sources) {
        const found = SECTION_DEPARTMENTS.some((d) => (src.subcategory ? findSubcategory(d, src.category, src.subcategory) : findCategory(d, src.category)));
        expect([s.slug, src, found]).toEqual([s.slug, src, true]);
      }
    }
  });

  it('has Men, Women and Electronics with at most ten categories and ten subcategories each', () => {
    expect(backend.departments.map((d) => [d.slug, d.unisex])).toEqual([
      ['men', true],
      ['women', true],
      ['electronics', false],
    ]);
    for (const dept of backend.departments) {
      expect(dept.categories.length).toBeGreaterThan(0);
      expect(dept.categories.length).toBeLessThanOrEqual(10);
      expect(new Set(dept.categories.map((c) => c.slug)).size).toBe(dept.categories.length);
      for (const cat of dept.categories) {
        expect(cat.subcategories.length).toBeGreaterThan(0);
        expect(cat.subcategories.length).toBeLessThanOrEqual(10);
        expect(new Set(cat.subcategories.map((s) => s.slug)).size).toBe(cat.subcategories.length);
        for (const slug of [cat.slug, ...cat.subcategories.map((s) => s.slug)]) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      }
    }
  });
});
