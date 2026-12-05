import { artType, coloursFor, colourName, productArt } from './productArt';
import { imageSrc, PLACEHOLDER_IMAGE } from './imageFallback';
import { markFor } from '../brandMarks';

const svg = (url) => decodeURIComponent(url.replace('data:image/svg+xml;charset=UTF-8,', ''));

test('draws the right kind of item from its menu, then its name', () => {
  const cases = [
    [{ category: 'clothing', subcategory: 'hoodies-sweatshirts', name: 'Nike Club Hoodie – Black' }, 'hoodie'],
    [{ category: 'clothing', subcategory: 'hoodies-sweatshirts', name: 'BOSS Full Zip Hoodie – Navy' }, 'zip-hoodie'],
    [{ category: 'clothing', subcategory: 'hoodies-sweatshirts', name: 'Emporio Armani Sweatshirt – Navy' }, 'sweatshirt'],
    [{ category: 'clothing', subcategory: 't-shirts', name: 'Comme des Garcons PLAY Heart Short-Sleeve T-Shirt – Navy' }, 'tshirt'],
    [{ category: 'clothing', subcategory: 'tops', name: 'Barbour Rugby Polo Shirt – Pink' }, 'polo'],
    [{ category: 'clothing', subcategory: 'trousers', name: "Levi's 501 Original Shorts – Blue" }, 'shorts'],
    [{ category: 'clothing', subcategory: 'trousers', name: 'Ted Baker Wide Leg Trousers – Black' }, 'trousers'],
    [{ category: 'activewear', subcategory: 'joggers', name: 'Nike Fleece Joggers – Grey' }, 'joggers'],
    [{ category: 'clothing', subcategory: 'tracksuits', name: 'Nike Air Tracksuit – Black/White' }, 'tracksuit'],
    [{ category: 'shoes-boots', subcategory: 'trainers', name: 'Nike Air Force 1 – White' }, 'trainer'],
    [{ category: 'shoes-boots', subcategory: 'boots', name: 'Nike Superfly 11 Firm Ground Football Boots – Multi' }, 'trainer'],
    [{ category: 'shoes-boots', subcategory: 'boots', name: 'Timberland 6 Inch Boots – Wheat' }, 'boot'],
    [{ category: 'shoes-boots', subcategory: 'heels', name: 'Coach Slingbacks – Dark Indigo' }, 'heel'],
    [{ category: 'fragrance', subcategory: 'perfume', name: 'Chanel Coco Mademoiselle 100ml' }, 'bottle'],
    [{ category: 'audio', subcategory: 'headphones', name: 'Apple AirPods Max 2' }, 'headphones'],
    // Cart and order lines may not carry the sub-menu: the name decides.
    [{ category: 'clothing', name: 'HUGO 734 Extra Slim Fit Jeans – Black' }, 'jeans'],
    [{ name: 'Something Else' }, 'tag'],
    // Drawings that used to be wrong.
    [{ category: 'coats-jackets', subcategory: 'puffer-jackets', name: 'Moncler Maya Short Down Jacket – Black' }, 'puffer'],
    [{ category: 'phones-tablets', subcategory: 'mobile-phones', name: 'Apple iPhone 17 256GB – Sage' }, 'phone'],
    [{ category: 'phones-tablets', subcategory: 'tablets', name: 'Apple iPad 11-inch (A16) 256GB Wi-Fi – Silver' }, 'tablet'],
    [{ category: 'bags', subcategory: 'wash-bags', name: 'Louis Vuitton Dopp Kit – Monogram Eclipse Reverse/Turquoise' }, 'pouch'],
    [{ category: 'activewear', subcategory: 'sports-bras', name: 'Sweaty Betty Medium Impact Sports Bra – Khaki Brown' }, 'sports-bra'],
    [
      {
        category: 'activewear',
        subcategory: 'track-jackets',
        name: "Sweaty Betty Runner's High Reflective Training Jacket – Black Reflective",
      },
      'track-jacket',
    ],
    // Without its menu, the name still says jacket, not trainer.
    [{ category: 'activewear', name: "Sweaty Betty Runner's High Reflective Training Jacket – Black Reflective" }, 'jacket'],
    [{ category: 'activewear', subcategory: 'leggings', name: 'Girlfriend Collective Leggings – Moss' }, 'leggings'],
    [{ category: 'fragrance', subcategory: 'perfume', name: 'Jean Paul Gaultier Scandal Absolu 30ml' }, 'bottle'],
    [{ category: 'fragrance', subcategory: 'gift-sets', name: 'Clarins Eau Dynamisante Collection Gift Set 100ml' }, 'giftbox'],
  ];
  for (const [item, type] of cases) expect([item.name, artType(item)]).toEqual([item.name, type]);
});

test('paints the product in its colour, with light and dark shades and a second colour for trims', () => {
  expect(colourName({ name: 'Nike Air Force 1 – Black/White' })).toBe('Black/White');
  expect(colourName({ name: 'Plain', color: 'Navy' })).toBe('Navy');
  expect(coloursFor({ color: 'Black/White' })).toEqual({ main: '#1f1f22', trim: '#f8f8f6', last: '#f8f8f6' });
  expect(coloursFor({ color: 'Grey Marl' }).main).toBe('#a3a6aa');
  expect(coloursFor({ color: 'Dark Night Navy' }).main).toBe('#18213a');
  // Unknown words fall back to the next colour, or a neutral grey.
  expect(coloursFor({ color: 'Steam/White' }).main).toBe('#f8f8f6');
  expect(coloursFor({ color: 'Total Eclipse' }).main).toBe('#9a9da2');
});

test('labels the drawing with the brand and "Illustration", safely escaped', () => {
  const art = svg(productArt({ name: "Levi's Original Hoodie – Black", brand: "Levi's", subcategory: 'hoodies-sweatshirts' }));
  expect(art).toContain('LEVI&#39;S');
  expect(art).toContain('ILLUSTRATION');
  expect(art).toContain('#1f1f22');
  const nasty = svg(productArt({ name: 'X', brand: '<script>"&' }));
  expect(nasty).not.toContain('<script>');
  expect(nasty).toContain('&lt;SCRIPT&gt;&quot;&amp;');
});

test('draws a hoodie for a hoodie set and keeps every drawing well formed', () => {
  const set = svg(
    productArt({ category: 'activewear', subcategory: 'tracksuits', name: "Alo Yoga Men's Accolade Hoodie & Sweatpant Set – Black" })
  );
  const zip = svg(productArt({ category: 'activewear', subcategory: 'tracksuits', name: 'Nike Air Tracksuit – Black' }));
  expect(set).not.toEqual(zip);
  // One attribute each: a repeated attribute would make the picture fail to load.
  const kinds = ['phone', 'tablet', 'puffer', 'pouch', 'sports-bra', 'backpack', 'sunglasses', 'earbuds', 'smartwatch', 'giftbox'];
  for (const sub of [
    'mobile-phones',
    'tablets',
    'puffer-jackets',
    'wash-bags',
    'sports-bras',
    'backpacks',
    'sunglasses',
    'earbuds',
    'smart-watches',
    'gift-sets',
  ]) {
    const art = svg(productArt({ category: sub === 'gift-sets' ? 'fragrance' : 'x', subcategory: sub, name: 'Item – Black' }));
    for (const tag of art.match(/<[a-z]+ [^>]*>/g)) {
      const names = [...tag.matchAll(/\s([a-z-]+)="/g)].map((m) => m[1]);
      expect([tag, new Set(names).size]).toEqual([tag, names.length]);
    }
  }
  expect(kinds).toHaveLength(10);
});

test('every kind of drawing is a valid picture with no missing values', () => {
  const subs = [
    't-shirts',
    'polo-shirts',
    'shirts',
    'hoodies-sweatshirts',
    'joggers',
    'jeans',
    'trousers',
    'leggings',
    'shorts',
    'skirts',
    'tracksuits',
    'sports-bras',
    'track-jackets',
    'puffer-jackets',
    'gilets',
    'overcoats',
    'bomber-jackets',
    'trainers',
    'boots',
    'knee-high-boots',
    'loafers',
    'heels',
    'sliders',
    'caps',
    'hats-beanies',
    'watches',
    'smart-watches',
    'belts',
    'wallets',
    'sunglasses',
    'scarves',
    'socks',
    'backpacks',
    'crossbody-bags',
    'holdalls',
    'tote-bags',
    'handbags',
    'wash-bags',
    'mobile-phones',
    'tablets',
    'laptops',
    'headphones',
    'earbuds',
    'speakers',
    'consoles',
    'controllers',
    'games',
    'cameras',
  ];
  const kinds = new Set();
  for (const sub of subs) {
    for (const colour of ['Black', 'White', 'Navy/Red/White']) {
      const item = { category: 'x', subcategory: sub, name: `Item – ${colour}`, brand: 'Brand' };
      kinds.add(artType(item));
      const art = svg(productArt(item));
      expect([sub, /undefined|NaN|null/.test(art)]).toEqual([sub, false]);
      const doc = new DOMParser().parseFromString(art, 'image/svg+xml');
      expect([sub, doc.getElementsByTagName('parsererror').length]).toEqual([sub, 0]);
    }
  }
  for (const sub of ['perfume', 'body-spray', 'gift-sets']) kinds.add(artType({ category: 'fragrance', subcategory: sub, name: 'Scent' }));
  expect(kinds.size).toBeGreaterThanOrEqual(45);
});

test('puts the brand logo on the product, or its name when there is no logo', () => {
  const nike = svg(productArt({ category: 'shoes-boots', subcategory: 'trainers', name: 'Nike Air Force 1 – White', brand: 'Nike' }));
  expect(nike).toContain(markFor('Nike').path);
  expect(markFor('Air Jordan')).toBe(markFor('Jordan'));
  const boss = svg(productArt({ category: 'clothing', subcategory: 'polo-shirts', name: 'BOSS Polo – Navy', brand: 'BOSS' }));
  expect(markFor('BOSS')).toBeNull();
  expect(boss.match(/>BOSS</g)).toHaveLength(2);
  // No spot for a logo: only the label under the drawing.
  const coat = svg(productArt({ category: 'coats-jackets', subcategory: 'overcoats', name: 'Wool Coat – Camel', brand: 'BOSS' }));
  expect(coat.match(/>BOSS</g)).toHaveLength(1);
});

test('uses a real photo when there is one and the drawing otherwise', () => {
  expect(imageSrc('https://img.example/a.jpg', { name: 'A' })).toBe('https://img.example/a.jpg');
  expect(imageSrc('', { name: 'Nike Hoodie – Red' })).toMatch(/^data:image\/svg\+xml/);
  expect(imageSrc(undefined)).toBe(PLACEHOLDER_IMAGE);
});
