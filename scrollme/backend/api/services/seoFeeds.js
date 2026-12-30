// Files for Google: the sitemap (every page shoppers can open, so Google Search
// finds them) and the Google Merchant Center product feed (free listings in
// the Shopping tab). Both are built from the live catalogue on request.
const { DEPARTMENTS, SECTIONS, SECTION_DEPARTMENTS, inSection } = require('../config/taxonomy');

// Drops control codes XML cannot carry at all (keeps tab and newlines).
const xmlSafe = (text) => [...text].filter((ch) => ch.charCodeAt(0) >= 32 || ch === '\t' || ch === '\n' || ch === '\r').join('');

const esc = (value) =>
  xmlSafe(String(value ?? ''))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const day = (date) => (date ? new Date(date).toISOString().slice(0, 10) : undefined);

// Same address the storefront links to (ProductTile): /<category>/<id>.
const productPath = (p) => `/${p.category || 'product'}/${p._id}`;

const STATIC_PAGES = ['/', '/products', '/premium', '/about', '/contact-us', '/delivery', '/returns', '/terms', '/privacy'];

// Men and Women: their menu sections that have products (as in the menu).
// Electronics: every category and subcategory page.
const sectionPaths = (products) => {
  const paths = [];
  for (const d of DEPARTMENTS) {
    paths.push(`/${d.slug}`);
    if (SECTION_DEPARTMENTS.includes(d.slug)) {
      const mine = products.filter((p) => p.department === d.slug || p.department === 'unisex');
      for (const s of SECTIONS) if (mine.some((p) => inSection(s, p))) paths.push(`/${d.slug}/${s.slug}`);
      continue;
    }
    for (const c of d.categories) {
      paths.push(`/${d.slug}/${c.slug}`);
      for (const s of c.subcategories || []) paths.push(`/${d.slug}/${c.slug}/${s.slug}`);
    }
  }
  return paths;
};

// products: active products with _id, department, category, subcategory and updatedAt.
const buildSitemap = (products, siteUrl) => {
  const base = siteUrl.replace(/\/+$/, '');
  const url = (path, lastmod) => `  <url><loc>${esc(base + path)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  const lines = [
    ...STATIC_PAGES.map((p) => url(p)),
    ...sectionPaths(products).map((p) => url(p)),
    ...products.map((p) => url(productPath(p), day(p.updatedAt))),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join('\n')}\n</urlset>\n`;
};

// Google needs a real photo of the product: drawings and placeholders are
// refused, so products without one are left out until they get a photo.
const photosOf = (p, siteUrl) => {
  const base = siteUrl.replace(/\/+$/, '');
  const all = [...(p.images || []), p.imageUrl].filter(Boolean).map((u) => (u.startsWith('/') ? base + u : u));
  return [...new Set(all.filter((u) => /^https:\/\//.test(u) && !/\.svg(\?|$)/i.test(u)))];
};

const SIZED_CATEGORIES = new Set(['clothing', 'activewear', 'coats-jackets', 'shoes-boots']);
const GENDER = { men: 'male', women: 'female', unisex: 'unisex' };

const titleOf = (slug, list) => list?.find((x) => x.slug === slug)?.title;
const productType = (p) => {
  const dept = DEPARTMENTS.find((d) => d.slug === p.department) || DEPARTMENTS.find((d) => d.unisex);
  const cat = dept?.categories.find((c) => c.slug === p.category);
  return [p.department === 'unisex' ? 'Unisex' : dept?.title, cat?.title, titleOf(p.subcategory, cat?.subcategories)].filter(Boolean).join(' > ');
};

const money = (n) => `${Number(n).toFixed(2)} GBP`;

// products: active products (with stock). shipping: { standard, freeFrom }.
const buildShoppingFeed = (products, { siteUrl, shopName, shipping }) => {
  const base = siteUrl.replace(/\/+$/, '');
  const items = [];
  let skipped = 0;
  for (const p of products) {
    const photos = photosOf(p, siteUrl);
    // Google needs a photo, a price and a page where the item can be bought, so
    // contact-to-buy items (no price or bag button on their page) stay out.
    if (!photos.length || !(p.price > 0) || p.priceOnRequest) {
      skipped += 1;
      continue;
    }
    const sized = SIZED_CATEGORIES.has(p.category) && Array.isArray(p.sizes) && p.sizes.length > 0;
    const apparel = SIZED_CATEGORIES.has(p.category);
    const shipPrice = p.price >= shipping.freeFrom ? 0 : shipping.standard;
    const common = [
      `<title>${esc(String(p.name).slice(0, 150))}</title>`,
      `<description>${esc(String(p.description || p.name).slice(0, 5000))}</description>`,
      `<link>${esc(base + productPath(p))}</link>`,
      `<g:image_link>${esc(photos[0])}</g:image_link>`,
      ...photos.slice(1, 11).map((u) => `<g:additional_image_link>${esc(u)}</g:additional_image_link>`),
      `<g:availability>${p.stock > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>`,
      `<g:price>${money(p.price)}</g:price>`,
      '<g:condition>new</g:condition>',
      p.brand ? `<g:brand>${esc(p.brand)}</g:brand>` : '',
      '<g:identifier_exists>no</g:identifier_exists>',
      p.color ? `<g:color>${esc(p.color)}</g:color>` : '',
      productType(p) ? `<g:product_type>${esc(productType(p))}</g:product_type>` : '',
      apparel && GENDER[p.department] ? `<g:gender>${GENDER[p.department]}</g:gender>` : '',
      apparel ? '<g:age_group>adult</g:age_group>' : '',
      `<g:shipping><g:country>GB</g:country><g:service>Standard</g:service><g:price>${money(shipPrice)}</g:price></g:shipping>`,
    ].filter(Boolean);
    const variants = sized ? p.sizes : [null];
    for (const size of variants) {
      const id = size ? `${p._id}-${String(size).replace(/[^A-Za-z0-9.]+/g, '_')}` : String(p._id);
      items.push(
        [
          '  <item>',
          `    <g:id>${esc(id.slice(0, 50))}</g:id>`,
          ...(size ? [`    <g:item_group_id>${esc(p._id)}</g:item_group_id>`, `    <g:size>${esc(size)}</g:size>`] : []),
          ...common.map((line) => `    ${line}`),
          '  </item>',
        ].join('\n')
      );
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
  <title>${esc(shopName)}</title>
  <link>${esc(base)}</link>
  <description>${esc(shopName)} products</description>
${items.join('\n')}
</channel>
</rss>
`;
  return { xml, items: items.length, skipped };
};

module.exports = { buildSitemap, buildShoppingFeed, productPath, photosOf };
