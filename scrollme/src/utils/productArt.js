// Drawings shown in place of a photo: the product's type (hoodie, jeans,
// trainer, perfume…) in the product's own colour, with its brand name and an
// "Illustration" label. They are drawn here, so no photo is copied from
// anyone, and a real photo uploaded in Admin always replaces them.

import { markFor } from '../brandMarks';

const BACKGROUND = '#f3f2ef';

// Colour words used in product names, with a typical shade for each.
const COLOURS = {
  black: '#1f1f22',
  jet: '#1f1f22',
  onyx: '#26262a',
  ebony: '#2a2522',
  noir: '#1f1f22',
  white: '#f8f8f6',
  snow: '#f6f6f4',
  chalk: '#efede6',
  ivory: '#f2ecdc',
  cream: '#ede3cc',
  ecru: '#e6dcc4',
  egret: '#ece6d6',
  bone: '#e4dccb',
  vanilla: '#efe3c2',
  natural: '#e3d8c1',
  oatmeal: '#d9ccb2',
  oat: '#d9ccb2',
  grey: '#9a9da2',
  gray: '#9a9da2',
  marl: '#a3a6aa',
  heather: '#a6a9ad',
  charcoal: '#3f4247',
  anthracite: '#3a3d41',
  graphite: '#4a4d52',
  slate: '#5e6670',
  silver: '#c3c6cb',
  smoke: '#8e9196',
  ash: '#b6b6b3',
  pewter: '#8a8d90',
  steel: '#71797e',
  iron: '#4b4f54',
  granite: '#6a6c6f',
  concrete: '#a7a6a1',
  asphalt: '#4c4d50',
  castlerock: '#7d7f82',
  navy: '#1f2a44',
  midnight: '#1e2433',
  blue: '#2f5fa7',
  royal: '#2c4fb3',
  cobalt: '#1f4fbf',
  sky: '#8ec3ea',
  denim: '#4a6a8c',
  indigo: '#2e3a6b',
  ink: '#26304a',
  sapphire: '#1f3f8a',
  azure: '#3b82c4',
  powder: '#b3cde6',
  teal: '#1e7b7b',
  turquoise: '#2fb2ad',
  aqua: '#68c9cf',
  petrol: '#1f5560',
  ocean: '#2b5f86',
  storm: '#4f5d6b',
  green: '#2f7d4a',
  olive: '#6b6b3a',
  khaki: '#a39a6b',
  sage: '#9cab8a',
  mint: '#a6dcbf',
  forest: '#244d34',
  lime: '#a6cf3e',
  emerald: '#1f7a4f',
  bottle: '#1f4a35',
  moss: '#5f6b3a',
  pine: '#2a4a3a',
  fern: '#4f7a4a',
  army: '#4b5320',
  camo: '#5f6440',
  jade: '#3a9a76',
  pistachio: '#b5cf9a',
  red: '#c0392b',
  scarlet: '#c62d2d',
  crimson: '#a51f2f',
  burgundy: '#6d1f2b',
  maroon: '#6b1e24',
  wine: '#6a1f2f',
  claret: '#6d1d2e',
  cherry: '#a4202e',
  ruby: '#9b1b30',
  berry: '#8a2a4f',
  redcurrant: '#8e1f2b',
  pink: '#f0a8c0',
  rose: '#e39aac',
  blush: '#efc2c4',
  fuchsia: '#c2307a',
  magenta: '#b8337a',
  petal: '#f2c3cf',
  purple: '#6a3d8f',
  lilac: '#b8a2d4',
  lavender: '#b9a8dc',
  violet: '#7a4fb5',
  plum: '#5e2f52',
  mauve: '#a9849a',
  orange: '#e8762d',
  coral: '#ef7f6c',
  peach: '#f2b494',
  apricot: '#f1b27a',
  rust: '#a8502a',
  terracotta: '#b9603f',
  yellow: '#f2cf3a',
  lemon: '#f4e06a',
  mustard: '#c99a2e',
  gold: '#c9a23c',
  amber: '#d39a3a',
  honey: '#d6a24a',
  brown: '#6b4a2f',
  chocolate: '#4a2f22',
  espresso: '#3b2a22',
  coffee: '#6f4e37',
  mocha: '#7a5b46',
  walnut: '#5d4030',
  tan: '#c19a6b',
  camel: '#c19a6b',
  beige: '#d8c7a6',
  sand: '#d9c39b',
  stone: '#c8bba4',
  taupe: '#8f8172',
  cashew: '#d3b48c',
  putty: '#c9bda8',
  mushroom: '#a99a88',
  nude: '#e0b9a0',
  biscuit: '#d6b98c',
  caramel: '#b9783f',
  cognac: '#9a5a2e',
  chestnut: '#8a4b2a',
  mahogany: '#6a2f22',
  wheat: '#e0c98f',
  sesame: '#d9c7a0',
  linen: '#ebe3d3',
  starlight: '#ece6da',
  multi: '#8d7fbf',
  multicolour: '#8d7fbf',
  print: '#8d7fbf',
  check: '#8b7a62',
};

// Two-word colours that mean something different from their parts.
const PHRASES = {
  'off white': '#efebe0',
  'grey marl': '#a3a6aa',
  'navy blue': '#1f2a44',
  'sky blue': '#8ec3ea',
  'baby blue': '#b6d4ee',
  'light blue': '#a9c8e8',
  'dark blue': '#203a6b',
  'royal blue': '#2c4fb3',
  'bright white': '#fbfbfa',
  'jet black': '#151517',
  'triple black': '#151517',
  'triple white': '#fbfbfa',
  'dark green': '#244d34',
  'light grey': '#c6c8cb',
  'dark grey': '#4b4e53',
  'mid grey': '#8e9196',
  'medium grey': '#8e9196',
  'light pink': '#f4c6d4',
  'hot pink': '#e0457b',
  'baby pink': '#f6c9d6',
  'polo black': '#1f1f22',
  'cruise navy': '#1f2a44',
  'newport navy': '#1f2a44',
  'dark night navy': '#18213a',
  wash: '#5b7a9c',
  'light wash': '#8aa7c4',
  'mid wash': '#5b7a9c',
  'dark wash': '#33496a',
  'black wash': '#2e2f33',
};

const DEFAULT_COLOUR = '#9a9da2';

const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbToHex = (rgb) => '#' + rgb.map((n) => clamp(n).toString(16).padStart(2, '0')).join('');
const mix = (hex, target, amount) => {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  return rgbToHex(a.map((v, i) => v + (b[i] - v) * amount));
};
const darken = (hex, amount) => mix(hex, '#000000', amount);
const lighten = (hex, amount) => mix(hex, '#ffffff', amount);
const luminance = (hex) => {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

// "Dark Night Navy" -> a dark navy; "Light Grey Heather" -> a light grey.
const shadeFor = (part) => {
  const text = part
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return null;
  for (const [phrase, hex] of Object.entries(PHRASES)) {
    if (` ${text} `.includes(` ${phrase} `)) return hex;
  }
  const words = text.split(' ');
  let hex = null;
  for (let i = words.length - 1; i >= 0 && !hex; i -= 1) hex = COLOURS[words[i]] || null;
  if (!hex) return null;
  if (/\b(light|pale|soft|washed|faded|ice|icy)\b/.test(text)) hex = lighten(hex, 0.35);
  else if (/\b(dark|deep|night|rich)\b/.test(text)) hex = darken(hex, 0.3);
  return hex;
};

// The colour name is the product's colour field, or what follows " – " in its name.
export const colourName = (item = {}) => {
  const own = item.color || item.colour;
  if (own) return own;
  const name = item.name || '';
  const at = name.lastIndexOf(' – ');
  return at > 0 ? name.slice(at + 3) : '';
};

export const coloursFor = (item) => {
  const parts = colourName(item).split('/').map(shadeFor).filter(Boolean);
  const main = parts[0] || DEFAULT_COLOUR;
  return { main, trim: parts[1] || null, last: parts.length > 1 ? parts[parts.length - 1] : null };
};

// Which drawing to use, from the product's menu and, failing that, its name.
const SHORTS = /\bshorts?\b(?![\s-]*sleeve)/;
const BY_MENU = {
  // Footwear
  'knee-high-boots': 'tall-boot',
  boots: 'boot',
  'ankle-boots': 'boot',
  heels: 'heel',
  sliders: 'slider',
  sandals: 'slider',
  'flip-flops': 'slider',
  mules: 'slider',
  slippers: 'slider',
  'smart-shoes': 'smart-shoe',
  loafers: 'smart-shoe',
  flats: 'smart-shoe',
  trainers: 'trainer',
  'running-shoes': 'trainer',
  'casual-shoes': 'trainer',
  // Clothing
  tracksuits: 'tracksuit',
  'co-ords': 'tracksuit',
  jeans: 'jeans',
  joggers: 'joggers',
  leggings: 'leggings',
  shorts: 'shorts',
  'gym-shorts': 'shorts',
  'swim-shorts': 'shorts',
  'polo-shirts': 'polo',
  't-shirts': 'tshirt',
  'gym-tops': 'tshirt',
  'base-layers': 'tshirt',
  shirts: 'shirt',
  'shirts-blouses': 'shirt',
  overshirts: 'shirt',
  skirts: 'skirt',
  'sports-bras': 'sports-bra',
  'track-jackets': 'track-jacket',
  fleeces: 'zip-sweat',
  // Coats and jackets
  'puffer-jackets': 'puffer',
  parkas: 'puffer',
  gilets: 'gilet',
  'bomber-jackets': 'jacket',
  'rain-jackets': 'jacket',
  'denim-jackets': 'jacket',
  'leather-jackets': 'jacket',
  overcoats: 'coat',
  'wool-coats': 'coat',
  'trench-coats': 'coat',
  blazers: 'coat',
  'faux-fur': 'coat',
  // Accessories and bags
  caps: 'cap',
  'hats-beanies': 'beanie',
  watches: 'watch',
  'smart-watches': 'smartwatch',
  'fitness-trackers': 'smartwatch',
  belts: 'belt',
  wallets: 'wallet',
  purses: 'wallet',
  sunglasses: 'sunglasses',
  scarves: 'scarf',
  socks: 'socks',
  'sports-socks': 'socks',
  'socks-tights': 'socks',
  backpacks: 'backpack',
  'laptop-bags': 'backpack',
  'crossbody-bags': 'crossbody',
  'bum-bags': 'crossbody',
  'messenger-bags': 'crossbody',
  holdalls: 'holdall',
  luggage: 'holdall',
  suitcases: 'holdall',
  'tote-bags': 'tote',
  handbags: 'handbag',
  'shoulder-bags': 'handbag',
  'clutch-bags': 'handbag',
  'wash-bags': 'pouch',
  // Fragrance
  'body-spray': 'can',
  deodorant: 'can',
  'gift-sets': 'giftbox',
  // Electronics
  'mobile-phones': 'phone',
  'phone-cases': 'phone',
  tablets: 'tablet',
  laptops: 'laptop',
  monitors: 'laptop',
  headphones: 'headphones',
  'gaming-headsets': 'headphones',
  earbuds: 'earbuds',
  speakers: 'speaker',
  soundbars: 'speaker',
  controllers: 'controller',
  consoles: 'console',
  games: 'game',
  cameras: 'camera',
  'action-cameras': 'camera',
  'instant-cameras': 'camera',
};
const fromName = (name) => {
  if (/gift set/.test(name)) return 'giftbox';
  if (/body spray|deodorant|antiperspirant/.test(name)) return 'can';
  if (/\b(eau de|parfum|perfume|cologne|aftershave|edp|edt|body mist)\b/.test(name)) return 'bottle';
  if (/airpods max|headphone/.test(name)) return 'headphones';
  if (/airpods|earbuds/.test(name)) return 'earbuds';
  if (/apple watch|smartwatch|smart watch|galaxy watch|fitbit/.test(name)) return 'smartwatch';
  if (/iphone|galaxy s\d|pixel \d|\bphone\b/.test(name)) return 'phone';
  if (/ipad|\btablet\b/.test(name)) return 'tablet';
  if (/macbook|laptop|chromebook/.test(name)) return 'laptop';
  if (/controller/.test(name)) return 'controller';
  if (/console|playstation|xbox series|nintendo switch/.test(name)) return 'console';
  if (/dopp kit|wash bag|washbag|toiletry|pouch|pochette/.test(name)) return 'pouch';
  if (/backpack|rucksack/.test(name)) return 'backpack';
  if (/holdall|duffle|weekender|suitcase/.test(name)) return 'holdall';
  if (/crossbody|cross body|bum bag|belt bag|messenger/.test(name)) return 'crossbody';
  if (/\btote\b/.test(name)) return 'tote';
  if (/handbag|shoulder bag|clutch|\bbag\b/.test(name)) return 'handbag';
  if (/wallet|card holder|cardholder|purse/.test(name)) return 'wallet';
  if (/\bcap\b|baseball/.test(name)) return 'cap';
  if (/beanie|bucket hat|\bhat\b/.test(name)) return 'beanie';
  if (/sunglasses/.test(name)) return 'sunglasses';
  if (/\bscarf\b/.test(name)) return 'scarf';
  if (/\bsocks?\b/.test(name)) return 'socks';
  if (/\bbelt\b/.test(name)) return 'belt';
  if (/\bwatch\b/.test(name)) return 'watch';
  // Coats and jackets before shoes and shorts: a "Short Down Jacket" or a
  // "Runner's High Training Jacket" is a jacket.
  if (/track ?(jacket|top)|tracksuit (jacket|top)/.test(name)) return 'track-jacket';
  if (/puffer|down jacket|padded|quilted|parka/.test(name)) return 'puffer';
  if (/gilet|bodywarmer|body warmer/.test(name)) return 'gilet';
  if (/\bcoat\b|trench|blazer|overcoat/.test(name)) return 'coat';
  if (/jacket|bomber|windbreaker|anorak|harrington/.test(name)) return 'jacket';
  if (/football boot|firm ground|astro/.test(name)) return 'trainer';
  if (/\bboots?\b/.test(name)) return 'boot';
  if (/\b(heels?|pumps?|stiletto|slingbacks?)\b/.test(name)) return 'heel';
  if (/slider|sandal|flip.?flop|\bmules?\b|slipper/.test(name)) return 'slider';
  if (/loafer|derby|brogue|oxford|ballet/.test(name)) return 'smart-shoe';
  if (/trainer|sneaker|runner|running shoe/.test(name)) return 'trainer';
  if (/sports bra|\bbra\b/.test(name)) return 'sports-bra';
  if (/tracksuit(?! (top|jacket|bottom))|\bset\b|co-ord/.test(name)) return 'tracksuit';
  if (SHORTS.test(name)) return 'shorts';
  if (/\bskirt\b/.test(name)) return 'skirt';
  if (/\bjeans?\b/.test(name)) return 'jeans';
  if (/jogger|sweatpant|track ?pant|tracksuit bottom|jogging bottom/.test(name)) return 'joggers';
  if (/legging|tights/.test(name)) return 'leggings';
  if (/trouser|chino|\bpants?\b/.test(name)) return 'trousers';
  if (/hood|hoody/.test(name)) return /zip/.test(name) ? 'zip-hoodie' : 'hoodie';
  if (/\bpolo|rugby/.test(name)) return 'polo';
  // "Sweaty Betty" is a brand, not a sweatshirt.
  if (/\bsweat(shirt|er)?s?\b|jumper|crew neck|fleece|cardigan|quarter.?zip|1\/4 zip|knit/.test(name))
    return /zip|cardigan/.test(name) ? 'zip-sweat' : 'sweatshirt';
  if (/overshirt|\bshirt\b|blouse/.test(name) && !/t-shirt|tee/.test(name)) return 'shirt';
  if (/t-shirt|\btee\b|\btop\b|vest|tank/.test(name)) return 'tshirt';
  return null;
};
export const artType = (item = {}) => {
  const sub = (item.subcategory || '').toLowerCase();
  const cat = (item.category || '').toLowerCase();
  const name = (item.name || '').toLowerCase();
  // Fragrance names can contain clothing words ("Jean Paul Gaultier"): only a
  // spray can or a gift box differs from a bottle.
  if (cat === 'fragrance')
    return BY_MENU[sub] || (/gift set/.test(name) ? 'giftbox' : /body spray|deodorant/.test(name) ? 'can' : 'bottle');
  // Football boots are listed with trainers and boots; draw them as trainers.
  if (cat === 'shoes-boots' && /football|firm ground/.test(name)) return 'trainer';
  // Coats in a shorts-sounding name ("Short Down Jacket") are still coats.
  if (cat === 'coats-jackets') return BY_MENU[sub] || fromName(name) || 'jacket';
  if (BY_MENU[sub]) return BY_MENU[sub];
  // Menus that hold more than one kind of item: the name decides.
  if (sub === 'hoodies-sweatshirts' || sub === 'hoodies' || sub === 'knitwear') {
    if (/hood|hoody/.test(name)) return /zip/.test(name) ? 'zip-hoodie' : 'hoodie';
    return /zip|cardigan/.test(name) ? 'zip-sweat' : 'sweatshirt';
  }
  if (sub === 'trousers') return SHORTS.test(name) ? 'shorts' : 'trousers';
  if (cat === 'shoes-boots') return fromName(name) || 'trainer';
  return fromName(name) || 'tag';
};

// ---- Drawing kit (300 x 400, product centred in the top 340) ----
// Fills use gradients and textures defined per drawing: url(#m) main colour,
// url(#t) trim, url(#s) sole or second colour, url(#a) accent, url(#g) metal,
// url(#sh) soft shadow, and fabric textures url(#knit), url(#pique),
// url(#twill), url(#perf), url(#mesh).

const W = 1.6;
const shape = (d, fill, stroke, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${W}" stroke-linejoin="round" ${extra}/>`;
const line = (d, stroke, width = W, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const stitch = (d, stroke) => line(d, stroke, 1.1, 'stroke-dasharray="3 2.6" stroke-opacity="0.6"');
// Double row of stitches, offset by a few pixels.
const stitch2 = (d, stroke, dy = 4) => stitch(d, stroke) + `<g transform="translate(0 ${dy})">${stitch(d, stroke)}</g>`;
const seam = (d, stroke) => line(d, stroke, 1.2, 'stroke-opacity="0.38"');
const fold = (d, stroke, opacity = 0.2) => line(d, stroke, 1.8, `stroke-opacity="${opacity}"`);
const dot = (cx, cy, r, fill, stroke = 'none', sw = 1, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
const box = (x, y, w, h, rx, fill, stroke = 'none', sw = W, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
const tex = (d, id) => `<path d="${d}" fill="url(#${id})"/>`;
// Flat-lay garments cast a soft offset shadow; objects sit on a soft ground shadow.
const lay = (d) => `<path d="${d}" fill="#000" fill-opacity="0.07" transform="translate(4 6)"/>`;
const ground = (cx, cy, rx, ry = 8) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#sh)"/>`;
// A soft white sheen across a shape, for glass, leather and nylon.
const sheen = (d, opacity = 0.18) => `<path d="${d}" fill="#ffffff" fill-opacity="${opacity}"/>`;
const ribs = (x0, x1, y0, y1, step, stroke) => {
  let out = '';
  for (let x = x0 + step; x < x1 - 1; x += step) out += line(`M${x} ${y0 + 2} L${x} ${y1 - 2}`, stroke, 1, 'stroke-opacity="0.22"');
  return out;
};
// A metal eyelet (grommet).
const eyelet = (cx, cy, r = 3.2) => dot(cx, cy, r, 'url(#g)', '#8a8a86', 0.8) + dot(cx, cy, r * 0.45, '#2a2a2a');
// A cord end (aglet).
const aglet = (x, y) => box(x - 3, y, 6, 12, 2, 'url(#g)', '#8a8a86', 0.6);
// A sewn-through button with four holes.
const button = (cx, cy, r, fill, edge) =>
  dot(cx, cy, r, fill, edge, 0.8) +
  [-1, 1].map((i) => dot(cx + i * r * 0.32, cy - r * 0.32, 0.7, edge) + dot(cx + i * r * 0.32, cy + r * 0.32, 0.7, edge)).join('');
// A zip: tape, teeth and a pull with a ring.
const zipper = (x, y0, y1, c) =>
  line(`M${x} ${y0} L${x} ${y1}`, c.zipTape, 5) +
  line(`M${x} ${y0} L${x} ${y1}`, c.zip, 3, 'stroke-dasharray="1.4 1.2"') +
  box(x - 4, y0 + 4, 8, 15, 2, 'url(#g)', '#7a7a76', 0.8) +
  box(x - 2.5, y0 + 18, 5, 10, 2.5, 'none', '#7a7a76', 1.2);
const knitAll = (d) => tex(d, 'knit');

// ---- Garment outlines ----
const TEE =
  'M110 66 L80 76 Q62 84 52 98 L26 144 Q23 151 30 155 L64 172 Q71 175 74 168 L86 142 L87 312 Q87 322 97 322 L203 322 Q213 322 213 312 L214 142 L226 168 Q229 175 236 172 L270 155 Q277 151 274 144 L248 98 Q238 84 220 76 L190 66 Q150 92 110 66 Z';
const SWEAT =
  'M110 68 L78 78 Q62 85 57 101 L36 240 Q35 249 43 251 L64 256 Q72 258 73 249 L90 150 L89 298 L211 298 L210 150 L227 249 Q228 258 236 256 L257 251 Q265 249 264 240 L243 101 Q238 85 222 78 L190 68 Q150 94 110 68 Z';
const JACKET =
  'M108 64 L76 76 Q60 84 55 100 L34 246 Q33 255 41 257 L63 262 Q71 264 72 255 L88 156 L87 304 Q87 312 95 312 L205 312 Q213 312 213 304 L212 156 L228 255 Q229 264 237 262 L259 257 Q267 255 266 246 L245 100 Q240 84 224 76 L192 64 Z';
const TROUSERS = 'M92 84 L208 84 Q214 210 212 324 L164 324 Q158 228 150 152 Q142 228 136 324 L88 324 Q86 210 92 84 Z';
const JOGGERS = 'M95 84 L205 84 Q211 200 201 312 L163 312 Q159 222 150 158 Q141 222 137 312 L99 312 Q89 200 95 84 Z';
const SHORTS_PATH =
  'M90 112 L210 112 L224 234 Q225 240 219 241 L163 247 Q157 248 156 242 L150 188 L144 242 Q143 248 137 247 L81 241 Q75 240 76 234 Z';

// The inside of the back neck, seen through the neckline, with a care label.
const backNeck = (c, from = 'M110 66 Q150 78 190 66 Q150 92 110 66 Z') =>
  shape(from, c.inner, c.edge, 'stroke-opacity="0.6"') + box(144, 72, 12, 7, 1, '#f4f2ec', 'none', 0, 'fill-opacity="0.9"');
const collar = (c, from = 'M110 66 Q150 92 190 66') =>
  line(from, c.ribC, 7, 'stroke-opacity="0.95"') +
  line(from, c.edge, 7, 'stroke-dasharray="0.8 1.6" stroke-opacity="0.18"') +
  line(from, c.edge, 1.2, 'stroke-opacity="0.5"');
const cuffs = (c) =>
  shape('M37 244 L66 251 L63 270 Q62 273 58 272 L36 266 Q32 265 33 261 Z', c.T, c.edge) +
  shape('M263 244 L234 251 L237 270 Q238 273 242 272 L264 266 Q268 265 267 261 Z', c.T, c.edge) +
  ribs(36, 66, 248, 270, 4, c.edge) +
  ribs(234, 264, 248, 270, 4, c.edge) +
  stitch('M38 240 L67 247', c.detail) +
  stitch('M262 240 L233 247', c.detail);
const hemBand = (c, y = 296, h = 24, x = 89, w = 122) =>
  box(x, y, w, h, 4, c.T, c.edge) + ribs(x, x + w, y, y + h, 4, c.edge) + stitch(`M${x + 2} ${y - 4} L${x + w - 2} ${y - 4}`, c.detail);
const armholes = (c) => seam('M80 79 Q96 112 90 150', c.edge) + seam('M220 79 Q204 112 210 150', c.edge);
const sweatFolds = (c) =>
  fold('M60 172 Q70 176 78 170', c.edge) +
  fold('M58 186 Q66 190 74 186', c.edge, 0.14) +
  fold('M240 172 Q230 176 222 170', c.edge) +
  fold('M242 186 Q234 190 226 186', c.edge, 0.14) +
  fold('M118 120 Q126 200 116 280', c.edge, 0.14) +
  fold('M184 126 Q176 206 186 284', c.edge, 0.14) +
  sheen('M96 92 Q120 84 140 92 L120 150 Q104 146 94 136 Z', 0.08);
const hoodBase = (c) =>
  shape('M104 86 Q94 22 150 16 Q206 22 196 86 Z', c.M, c.edge) +
  knitAll('M104 86 Q94 22 150 16 Q206 22 196 86 Z') +
  seam('M150 17 L150 34', c.edge) +
  shape(SWEAT, c.M, c.edge) +
  knitAll(SWEAT) +
  shape('M117 84 Q118 34 150 32 Q182 34 183 84 Q150 104 117 84 Z', c.lining, c.edge) +
  fold('M126 76 Q130 46 150 42', '#000000', 0.25) +
  line('M117 84 Q150 104 183 84', c.ribC, 5) +
  stitch('M119 80 Q150 99 181 80', c.detail);
const cords = (c, y0 = 96) =>
  eyelet(140, y0) +
  eyelet(160, y0) +
  line(`M140 ${y0} Q139 ${y0 + 30} 137 ${y0 + 58}`, c.cord, 2.8) +
  line(`M160 ${y0} Q161 ${y0 + 30} 163 ${y0 + 58}`, c.cord, 2.8) +
  aglet(137, y0 + 56) +
  aglet(163, y0 + 56);

const drawings = {
  tshirt: (c) =>
    lay(TEE) +
    shape(TEE, c.M, c.edge) +
    knitAll(TEE) +
    backNeck(c) +
    collar(c) +
    armholes(c) +
    stitch2('M34 144 L68 161', c.detail) +
    stitch2('M266 144 L232 161', c.detail) +
    stitch2('M91 304 L209 304', c.detail) +
    fold('M120 118 Q130 200 118 292', c.edge, 0.13) +
    fold('M182 126 Q174 210 186 298', c.edge, 0.13) +
    fold('M90 150 Q102 146 110 154', c.edge, 0.18) +
    fold('M210 150 Q198 146 190 154', c.edge, 0.18) +
    fold('M140 250 Q150 262 166 256', c.edge, 0.1) +
    sheen('M96 84 Q118 76 136 84 L118 140 Q102 136 92 126 Z', 0.08),

  polo: (c) =>
    lay(TEE) +
    shape(TEE, c.M, c.edge) +
    tex(TEE, 'pique') +
    armholes(c) +
    shape('M28 150 L64 168 L67 160 L32 142 Z', c.T, c.edge) +
    shape('M272 150 L236 168 L233 160 L268 142 Z', c.T, c.edge) +
    line('M30 146 L66 164', c.tip, 1.4) +
    line('M270 146 L234 164', c.tip, 1.4) +
    backNeck(c, 'M112 64 Q150 74 188 64 L150 92 Z') +
    box(142, 90, 16, 62, 3, c.M, c.edge, 1.2) +
    stitch('M142 94 L142 150 M158 94 L158 150 M142 150 L158 150', c.detail) +
    [106, 122, 138].map((y) => button(150, y, 3.6, c.buttonC, c.edge)).join('') +
    shape('M112 64 L150 92 L136 116 L102 80 Z', c.T, c.edge) +
    shape('M188 64 L150 92 L164 116 L198 80 Z', c.T, c.edge) +
    line('M106 82 L136 112', c.tip, 1.4) +
    line('M194 82 L164 112', c.tip, 1.4) +
    stitch('M88 296 L88 320 M212 296 L212 320', c.detail) +
    stitch2('M91 306 L209 306', c.detail, 3) +
    fold('M122 130 Q130 210 120 292', c.edge, 0.13) +
    fold('M180 136 Q172 214 184 298', c.edge, 0.13) +
    sheen('M96 84 Q118 76 132 82 L116 140 Q100 136 92 126 Z', 0.08),

  shirt: (c) =>
    lay(SWEAT) +
    shape(SWEAT, c.M, c.edge) +
    tex(SWEAT, 'twill') +
    armholes(c) +
    shape('M37 244 L66 251 L63 270 L35 263 Z', c.M, c.edge) +
    shape('M263 244 L234 251 L237 270 L265 263 Z', c.M, c.edge) +
    button(52, 260, 2.6, c.buttonC, c.edge) +
    button(248, 260, 2.6, c.buttonC, c.edge) +
    seam('M54 228 L62 248 M246 228 L238 248', c.edge) +
    backNeck(c, 'M112 66 Q150 76 188 66 L150 94 Z') +
    box(141, 94, 18, 204, 2, c.M, c.edge, 1.2) +
    stitch('M143 96 L143 296 M157 96 L157 296', c.detail) +
    [116, 146, 176, 206, 236, 266].map((y) => button(150, y, 3.4, c.buttonC, c.edge)).join('') +
    shape('M110 66 L150 94 L134 118 L100 80 Z', c.M, c.edge) +
    shape('M190 66 L150 94 L166 118 L200 80 Z', c.M, c.edge) +
    stitch('M106 76 L134 110 M194 76 L166 110', c.detail) +
    shape('M164 132 L192 132 L192 166 L178 172 L164 166 Z', c.M, c.edge) +
    stitch('M166 136 L190 136', c.detail) +
    seam('M90 296 Q150 306 210 296', c.edge) +
    sweatFolds(c),

  sweatshirt: (c) =>
    lay(SWEAT) +
    shape(SWEAT, c.M, c.edge) +
    knitAll(SWEAT) +
    armholes(c) +
    cuffs(c) +
    hemBand(c) +
    backNeck(c, 'M110 68 Q150 80 190 68 Q150 94 110 68 Z') +
    collar(c, 'M110 68 Q150 94 190 68') +
    line('M142 92 L150 106 L158 92', c.ribC, 4) +
    sweatFolds(c),

  'zip-sweat': (c) =>
    lay(SWEAT) +
    shape(SWEAT, c.M, c.edge) +
    knitAll(SWEAT) +
    armholes(c) +
    cuffs(c) +
    hemBand(c) +
    shape('M124 58 L176 58 L180 84 Q150 98 120 84 Z', c.T, c.edge) +
    ribs(124, 176, 60, 84, 4, c.edge) +
    zipper(150, 60, 298, c) +
    stitch('M146 90 L146 294 M154 90 L154 294', c.detail) +
    sweatFolds(c),

  hoodie: (c) =>
    lay(SWEAT) +
    hoodBase(c) +
    armholes(c) +
    cuffs(c) +
    hemBand(c) +
    shape('M106 220 L194 220 L210 286 L90 286 Z', c.M, c.edge) +
    knitAll('M106 220 L194 220 L210 286 L90 286 Z') +
    stitch('M110 225 L190 225 M96 281 L204 281', c.detail) +
    line('M106 220 Q100 252 92 286', c.edge, 2.4, 'stroke-opacity="0.45"') +
    line('M194 220 Q200 252 208 286', c.edge, 2.4, 'stroke-opacity="0.45"') +
    stitch('M110 224 Q104 254 96 282 M190 224 Q196 254 204 282', c.detail) +
    cords(c) +
    sweatFolds(c),

  'zip-hoodie': (c) =>
    lay(SWEAT) +
    hoodBase(c) +
    armholes(c) +
    cuffs(c) +
    hemBand(c) +
    zipper(150, 98, 298, c) +
    line('M104 236 Q118 250 134 252 M196 236 Q182 250 166 252', c.edge, 2, 'stroke-opacity="0.5"') +
    stitch('M106 232 Q120 246 134 248 M194 232 Q180 246 166 248', c.detail) +
    cords(c) +
    sweatFolds(c),

  'track-jacket': (c) =>
    lay(SWEAT) +
    shape(SWEAT, c.M, c.edge) +
    sheen('M92 104 Q120 96 140 102 L134 290 Q110 290 92 284 Z', 0.07) +
    armholes(c) +
    line('M74 84 L46 246 M226 84 L254 246', c.pipe, 6) +
    line('M74 84 L46 246 M226 84 L254 246', c.edge, 6, 'stroke-opacity="0.15" stroke-dasharray="1 2"') +
    cuffs(c) +
    hemBand(c) +
    shape('M118 52 L182 52 L190 80 Q150 96 110 80 Z', c.T, c.edge) +
    stitch('M120 58 L180 58', c.detail) +
    zipper(150, 56, 298, c) +
    line('M104 232 L130 246 M196 232 L170 246', c.zip, 2.6, 'stroke-dasharray="1.4 1.2"') +
    box(127, 242, 5, 9, 2, 'url(#g)', '#7a7a76', 0.6) +
    box(168, 242, 5, 9, 2, 'url(#g)', '#7a7a76', 0.6) +
    sweatFolds(c),

  jacket: (c) =>
    lay(JACKET) +
    shape(JACKET, c.M, c.edge) +
    tex(JACKET, 'twill') +
    sheen('M100 90 Q120 82 136 86 L120 200 Q104 196 96 186 Z', c.gloss) +
    seam('M78 80 Q94 118 88 156 M222 80 Q206 118 212 156', c.edge) +
    shape('M36 250 L64 256 L62 272 L34 266 Z', c.T, c.edge) +
    shape('M264 250 L236 256 L238 272 L266 266 Z', c.T, c.edge) +
    ribs(34, 64, 252, 272, 4, c.edge) +
    ribs(236, 266, 252, 272, 4, c.edge) +
    box(87, 294, 126, 20, 4, c.T, c.edge) +
    ribs(87, 213, 294, 314, 4, c.edge) +
    shape('M110 44 L190 44 L196 74 Q150 90 104 74 Z', c.T, c.edge) +
    ribs(110, 190, 46, 72, 4, c.edge) +
    zipper(150, 82, 312, c) +
    stitch('M146 88 L146 292 M154 88 L154 292', c.detail) +
    shape('M100 210 L136 210 L136 226 Q118 232 100 226 Z', c.M, c.edge) +
    shape('M164 210 L200 210 L200 226 Q182 232 164 226 Z', c.M, c.edge) +
    stitch('M102 214 L134 214 M166 214 L198 214', c.detail) +
    dot(118, 222, 2.6, 'url(#g)', '#7a7a76', 0.6) +
    dot(182, 222, 2.6, 'url(#g)', '#7a7a76', 0.6) +
    shape('M58 128 L76 132 L72 166 L54 162 Z', c.M, c.edge) +
    stitch('M60 132 L74 135', c.detail) +
    line('M64 134 L62 160 M68 135 L66 162', c.edge, 1.2, 'stroke-opacity="0.4"') +
    fold('M60 180 Q70 184 78 178', c.edge) +
    fold('M240 180 Q230 184 222 178', c.edge),

  puffer: (c) => {
    const baffles = [126, 160, 194, 228, 262];
    return (
      lay(JACKET) +
      shape(JACKET, c.M, c.edge) +
      baffles.map((y) => sheen(`M90 ${y - 30} Q150 ${y - 20} 210 ${y - 30} L210 ${y - 16} Q150 ${y - 6} 90 ${y - 16} Z`, 0.13)).join('') +
      baffles
        .map(
          (y) =>
            line(`M88 ${y} Q150 ${y + 12} 212 ${y}`, c.edge, 1.6, 'stroke-opacity="0.5"') +
            stitch(`M90 ${y + 3} Q150 ${y + 15} 210 ${y + 3}`, c.detail)
        )
        .join('') +
      [140, 180, 220]
        .map((y) => line(`M${66 - (y - 140) / 5} ${y} L${84 - (y - 140) / 9} ${y + 6}`, c.edge, 1.4, 'stroke-opacity="0.45"'))
        .join('') +
      [140, 180, 220]
        .map((y) => line(`M${234 + (y - 140) / 5} ${y} L${216 + (y - 140) / 9} ${y + 6}`, c.edge, 1.4, 'stroke-opacity="0.45"'))
        .join('') +
      [120, 160, 200]
        .map((y) =>
          sheen(
            `M${62 - (y - 120) / 6} ${y} L${80 - (y - 120) / 10} ${y + 4} L${78 - (y - 120) / 10} ${y + 14} L${60 - (y - 120) / 6} ${y + 10} Z`,
            0.12
          )
        )
        .join('') +
      shape('M106 30 L194 30 L198 74 Q150 92 102 74 Z', c.M, c.edge) +
      sheen('M110 36 L190 36 L190 48 Q150 56 110 48 Z', 0.14) +
      line('M104 56 Q150 68 196 56', c.edge, 1.4, 'stroke-opacity="0.5"') +
      zipper(150, 36, 312, c) +
      line('M106 232 L124 270 M194 232 L176 270', c.zip, 2.6, 'stroke-dasharray="1.4 1.2"') +
      box(121, 266, 5, 10, 2, 'url(#g)', '#7a7a76', 0.6) +
      box(174, 266, 5, 10, 2, 'url(#g)', '#7a7a76', 0.6) +
      shape('M36 250 L64 256 L62 270 L34 264 Z', c.inner, c.edge) +
      shape('M264 250 L236 256 L238 270 L266 264 Z', c.inner, c.edge) +
      box(88, 300, 124, 12, 4, c.inner, c.edge, 1.2)
    );
  },

  gilet: (c) => {
    const body = 'M108 64 L84 74 Q78 120 92 150 L88 304 Q88 312 96 312 L204 312 Q212 312 212 304 L208 150 Q222 120 216 74 L192 64 Z';
    return (
      lay(body) +
      shape(body, c.M, c.edge) +
      [126, 160, 194, 228, 262]
        .map(
          (y) =>
            line(`M90 ${y} Q150 ${y + 12} 210 ${y}`, c.edge, 1.6, 'stroke-opacity="0.5"') +
            stitch(`M92 ${y + 3} Q150 ${y + 15} 208 ${y + 3}`, c.detail)
        )
        .join('') +
      [126, 160, 194, 228]
        .map((y) => sheen(`M92 ${y + 6} Q150 ${y + 16} 208 ${y + 6} L208 ${y + 16} Q150 ${y + 26} 92 ${y + 16} Z`, 0.12))
        .join('') +
      line('M84 74 Q78 120 92 150 M216 74 Q222 120 208 150', c.inner, 4) +
      shape('M108 38 L192 38 L196 74 Q150 90 104 74 Z', c.M, c.edge) +
      zipper(150, 42, 312, c) +
      line('M106 230 L122 266 M194 230 L178 266', c.zip, 2.6, 'stroke-dasharray="1.4 1.2"')
    );
  },

  coat: (c) => {
    const body =
      'M108 60 L76 72 Q60 80 55 96 L34 252 Q33 261 41 263 L63 268 Q71 270 72 261 L88 160 L86 330 Q86 336 92 336 L208 336 Q214 336 214 330 L212 160 L228 261 Q229 270 237 268 L259 263 Q267 261 266 252 L245 96 Q240 80 224 72 L192 60 Z';
    return (
      lay(body) +
      shape(body, c.M, c.edge) +
      tex(body, 'twill') +
      seam('M78 76 Q94 118 88 160 M222 76 Q206 118 212 160', c.edge) +
      shape('M108 60 L138 150 L150 196 L132 214 L116 120 L96 92 Q100 70 108 60 Z', c.M, c.edge) +
      shape('M192 60 L162 150 L150 196 L168 214 L184 120 L204 92 Q200 70 192 60 Z', c.M, c.edge) +
      line('M116 120 L104 112 M184 120 L196 112', c.edge, 1.4, 'stroke-opacity="0.55"') +
      stitch('M112 74 L136 150 L148 192 M188 74 L164 150 L152 192', c.detail) +
      line('M150 196 L150 336', c.edge, 1.3, 'stroke-opacity="0.5"') +
      [226, 262, 298].map((y) => button(162, y, 4.6, c.buttonC, c.edge) + button(138, y, 4.6, c.buttonC, c.edge)).join('') +
      shape('M98 250 L130 246 L130 258 L98 262 Z', c.M, c.edge) +
      shape('M202 250 L170 246 L170 258 L202 262 Z', c.M, c.edge) +
      line('M168 150 L192 146', c.edge, 1.6, 'stroke-opacity="0.5"') +
      [52, 56].map((x) => button(x, 246, 2.4, c.buttonC, c.edge)).join('') +
      [248, 244].map((x) => button(x, 246, 2.4, c.buttonC, c.edge)).join('') +
      fold('M60 178 Q70 182 78 176', c.edge) +
      fold('M240 178 Q230 182 222 176', c.edge) +
      fold('M120 230 Q114 290 120 330', c.edge, 0.14) +
      fold('M180 230 Q186 290 180 330', c.edge, 0.14)
    );
  },

  trousers: (c) =>
    lay(TROUSERS) +
    shape(TROUSERS, c.M, c.edge) +
    tex(TROUSERS, 'twill') +
    box(92, 62, 116, 24, 3, c.M, c.edge) +
    stitch('M94 66 L206 66 M94 82 L206 82', c.detail) +
    [106, 132, 168, 194].map((x) => box(x - 3, 59, 6, 28, 1.5, c.M, c.edge, 1.2)).join('') +
    button(150, 74, 4, c.buttonC, c.edge) +
    line('M150 86 L150 128', c.edge, 1.3, 'stroke-opacity="0.5"') +
    stitch('M156 86 L156 126 Q156 134 148 136', c.detail) +
    line('M96 88 L118 132 M204 88 L182 132', c.edge, 1.5, 'stroke-opacity="0.5"') +
    seam('M90 90 Q88 210 89 322 M210 90 Q212 210 211 322', c.edge) +
    line('M114 140 L111 322 M186 140 L189 322', c.edge, 1.2, 'stroke-opacity="0.25"') +
    stitch('M89 316 L136 316 M164 316 L211 316', c.detail) +
    fold('M100 240 Q112 246 124 240', c.edge, 0.14) +
    fold('M176 240 Q188 246 200 240', c.edge, 0.14),

  leggings: (c) => {
    const legs = 'M100 86 L200 86 Q206 200 194 326 L164 326 Q160 230 150 156 Q140 230 136 326 L106 326 Q94 200 100 86 Z';
    return (
      lay(legs) +
      shape(legs, c.M, c.edge) +
      sheen('M108 96 Q116 92 122 96 L114 300 Q108 300 106 296 Z', c.gloss) +
      sheen('M190 96 Q184 92 178 96 L186 300 Q192 300 194 296 Z', c.gloss * 0.6) +
      box(98, 52, 104, 36, 6, c.T, c.edge) +
      stitch('M100 58 L200 58 M100 82 L200 82', c.detail) +
      seam('M150 54 L150 86', c.edge) +
      shape('M140 120 L150 156 L160 120 Q150 112 140 120 Z', c.A, c.edge, 'fill-opacity="0.6"') +
      seam('M102 92 Q98 210 108 324 M198 92 Q202 210 192 324', c.edge) +
      stitch('M104 96 Q100 210 110 322 M196 96 Q200 210 190 322', c.detail) +
      stitch('M108 320 L134 320 M166 320 L192 320', c.detail) +
      fold('M120 200 Q126 204 132 200', c.edge) +
      fold('M168 200 Q174 204 180 200', c.edge)
    );
  },

  joggers: (c) =>
    lay(JOGGERS) +
    shape(JOGGERS, c.M, c.edge) +
    knitAll(JOGGERS) +
    box(93, 60, 114, 26, 5, c.T, c.edge) +
    ribs(93, 207, 60, 86, 4, c.edge) +
    stitch('M95 90 L205 90', c.detail) +
    shape('M99 310 L137 310 L136 334 Q136 338 132 338 L103 338 Q99 338 99 334 Z', c.T, c.edge) +
    shape('M163 310 L201 310 L201 334 Q201 338 197 338 L168 338 Q164 338 164 334 Z', c.T, c.edge) +
    ribs(99, 137, 310, 338, 4, c.edge) +
    ribs(163, 201, 310, 338, 4, c.edge) +
    eyelet(142, 78, 2.6) +
    eyelet(158, 78, 2.6) +
    line('M142 78 Q138 100 136 120 M158 78 Q162 100 164 120', c.cord, 2.8) +
    aglet(136, 118) +
    aglet(164, 118) +
    line('M100 96 Q110 124 120 98 M200 96 Q190 124 180 98', c.edge, 1.6, 'stroke-opacity="0.5"') +
    stitch('M103 98 Q111 118 118 100 M197 98 Q189 118 182 100', c.detail) +
    seam('M96 96 Q92 200 100 308 M204 96 Q208 200 200 308', c.edge) +
    seam('M118 196 Q122 206 120 220 M182 196 Q178 206 180 220', c.edge) +
    fold('M108 206 Q118 212 128 206', c.edge) +
    fold('M172 206 Q182 212 192 206', c.edge) +
    fold('M104 282 Q118 288 132 282', c.edge, 0.16) +
    fold('M102 296 Q118 302 134 296', c.edge, 0.16) +
    fold('M168 282 Q182 288 196 282', c.edge, 0.16) +
    fold('M166 296 Q182 302 198 296', c.edge, 0.16),

  jeans: (c) => {
    const thread = '#d39a3a';
    const copper = '#b98a4a';
    return (
      lay(TROUSERS) +
      shape(TROUSERS, c.M, c.edge) +
      tex(TROUSERS, 'denim') +
      sheen('M100 96 Q120 100 130 140 L124 260 Q110 250 98 236 Z', 0.14) +
      sheen('M200 96 Q180 100 170 140 L176 260 Q190 250 202 236 Z', 0.11) +
      sheen('M100 230 Q114 224 126 232 L124 262 Q110 266 100 258 Z', 0.1) +
      sheen('M200 230 Q186 224 174 232 L176 262 Q190 266 200 258 Z', 0.08) +
      box(92, 62, 116, 24, 3, c.M, c.edge) +
      tex('M92 62 L208 62 L208 86 L92 86 Z', 'denim') +
      stitch2('M94 66 L206 66', thread, 13) +
      [102, 124, 150, 176, 198]
        .map((x) => box(x - 3, 58, 6, 30, 1.5, c.M, c.edge, 1.2) + stitch(`M${x - 3} 62 L${x + 3} 62 M${x - 3} 84 L${x + 3} 84`, thread))
        .join('') +
      dot(150, 74, 4.4, copper, '#7a5a2a', 1) +
      dot(150, 74, 1.6, '#7a5a2a') +
      stitch2('M156 86 L156 128 Q156 138 146 140', thread, 0) +
      stitch('M160 86 L160 128 Q160 142 146 144', thread) +
      stitch2('M96 88 Q116 114 132 88', thread, 3) +
      stitch2('M204 88 Q184 114 168 88', thread, 3) +
      dot(132, 90, 2.2, copper) +
      dot(168, 90, 2.2, copper) +
      stitch('M176 92 L192 92 L191 106 L177 106 Z', thread) +
      dot(177, 93, 1.6, copper) +
      dot(191, 93, 1.6, copper) +
      seam('M90 90 Q88 210 89 322 M210 90 Q212 210 211 322', c.edge) +
      stitch('M93 92 Q91 210 92 320 M207 92 Q209 210 208 320', thread) +
      stitch2('M89 312 L135 312 M165 312 L211 312', thread, 5) +
      line('M136 150 Q142 162 130 172 M164 150 Q158 162 170 172', '#ffffff', 1.6, 'stroke-opacity="0.3"') +
      line('M132 146 Q140 156 128 162 M168 146 Q160 156 172 162', '#ffffff', 1.4, 'stroke-opacity="0.24"') +
      line('M134 160 Q142 170 132 180 M166 160 Q158 170 168 180', '#ffffff', 1.2, 'stroke-opacity="0.2"')
    );
  },

  skirt: (c) => {
    const s = 'M106 96 L194 96 L232 290 Q150 306 68 290 Z';
    return (
      lay(s) +
      shape(s, c.M, c.edge) +
      [0, 1, 2, 3, 4, 5, 6]
        .map((i) => sheen(`M${110 + i * 12.6} 110 L${116 + i * 12.6} 110 L${92 + i * 20} 296 L${80 + i * 20} 294 Z`, 0.07))
        .join('') +
      box(104, 76, 92, 22, 3, c.T, c.edge) +
      stitch('M106 80 L194 80 M106 94 L194 94', c.detail) +
      button(186, 87, 3.4, c.buttonC, c.edge) +
      [0, 1, 2, 3, 4, 5].map((i) => fold(`M${116 + i * 13.6} 110 L${88 + i * 25} 294`, c.edge, 0.24)).join('') +
      stitch('M74 286 Q150 300 226 286', c.detail)
    );
  },

  shorts: (c) =>
    lay(SHORTS_PATH) +
    shape(SHORTS_PATH, c.M, c.edge) +
    knitAll(SHORTS_PATH) +
    box(90, 92, 120, 22, 5, c.T, c.edge) +
    ribs(90, 210, 92, 114, 4, c.edge) +
    stitch('M92 118 L208 118', c.detail) +
    eyelet(143, 104, 2.6) +
    eyelet(157, 104, 2.6) +
    line('M143 104 Q139 124 137 140 M157 104 Q161 124 163 140', c.cord, 2.8) +
    aglet(137, 138) +
    aglet(163, 138) +
    line('M96 124 Q106 148 116 126 M204 124 Q194 148 184 126', c.edge, 1.6, 'stroke-opacity="0.5"') +
    stitch('M99 126 Q106 142 113 128 M201 126 Q194 142 187 128', c.detail) +
    seam('M93 120 L79 238 M207 120 L221 238', c.edge) +
    stitch2('M82 228 L140 234 M218 228 L160 234', c.detail, 4) +
    line('M80 222 L84 240 M220 222 L216 240', c.edge, 1.4, 'stroke-opacity="0.5"') +
    fold('M110 170 Q114 200 108 226', c.edge, 0.14) +
    fold('M190 170 Q186 200 192 226', c.edge, 0.14) +
    fold('M140 200 Q146 214 142 230', c.edge, 0.12),

  tracksuit: (c, opts) =>
    `<g transform="translate(-16 58) scale(0.6)">${(opts.hood ? drawings.hoodie : drawings['track-jacket'])(c, opts)}</g>` +
    `<g transform="translate(118 80) scale(0.58)">${drawings.joggers(c, opts)}</g>`,

  'sports-bra': (c) => {
    const bra = 'M96 120 Q104 80 118 66 L132 66 Q132 104 150 112 Q168 104 168 66 L182 66 Q196 80 204 120 L210 210 Q150 226 90 210 Z';
    return (
      lay(bra) +
      shape(bra, c.M, c.edge) +
      tex('M120 150 Q150 170 180 150 L182 196 Q150 206 118 196 Z', 'mesh') +
      box(88, 196, 124, 26, 6, c.T, c.edge) +
      ribs(88, 212, 196, 222, 4, c.edge) +
      fold('M118 140 Q150 164 182 140', c.edge, 0.3) +
      stitch('M136 70 Q136 106 150 116 Q164 106 164 70', c.detail) +
      stitch('M100 120 Q106 86 120 70 M200 120 Q194 86 180 70', c.detail) +
      stitch('M90 192 Q150 208 210 192', c.detail) +
      sheen('M104 122 Q108 98 116 86 L122 90 Q114 110 112 130 Z', c.gloss)
    );
  },

  // ---- Footwear (toe on the left) ----
  trainer: (c) => {
    const upper = 'M44 258 Q40 236 64 228 L116 214 Q136 205 152 194 Q172 181 198 178 L226 176 Q246 176 254 192 Q262 214 262 258 Z';
    return (
      ground(154, 300, 130) +
      shape(upper, c.M, c.edge) +
      tex('M46 254 Q44 238 64 232 L92 226 Q86 240 92 254 Z', 'perf') +
      tex('M106 250 Q120 232 140 222 L150 214 L176 206 Q170 226 168 246 Z', 'perf') +
      shape('M44 258 Q40 236 64 228 L94 222 Q86 240 92 258 Z', c.A, c.edge) +
      stitch2('M92 226 Q86 240 90 256', c.detail, -3) +
      shape('M104 258 Q134 236 190 226 Q226 220 254 226 L262 258 Z', c.A, c.edge, 'fill-opacity="0.92"') +
      stitch2('M108 254 Q136 236 190 230 Q226 224 252 230', c.detail, 4) +
      shape('M228 177 Q248 178 255 194 Q262 214 262 258 L234 258 Q240 222 226 190 Z', c.A, c.edge) +
      stitch('M232 182 Q244 210 238 256', c.detail) +
      shape('M112 217 Q140 204 168 188 L188 182 L192 196 Q160 207 126 232 Z', c.A, c.edge) +
      stitch('M116 222 Q142 208 168 194 L188 188', c.detail) +
      shape('M174 188 Q172 162 194 158 Q212 158 210 182 Z', c.M, c.edge) +
      box(184, 164, 18, 9, 2, '#f4f2ec', c.edge, 0.8) +
      seam('M178 184 Q178 170 192 166', c.edge) +
      shape('M192 182 Q212 172 234 176 Q248 178 252 190 Q228 184 206 192 Z', c.inner, c.edge) +
      shape('M198 186 Q216 180 236 182 Q244 184 248 188 Q226 186 206 192 Z', c.sockliner, 'none') +
      line('M196 182 Q214 172 236 174 Q250 178 254 192', c.collarC, 4) +
      [0, 1, 2, 3, 4, 5].map((i) => eyelet(122 + i * 13, 222 - i * 7.4, 2.4)).join('') +
      [0, 1, 2, 3, 4].map((i) => line(`M${120 + i * 13} ${216 - i * 7.4} L${137 + i * 13} ${224 - i * 7.4}`, c.lace, 3.2)).join('') +
      [0, 1, 2, 3, 4].map((i) => line(`M${126 + i * 13} ${214 - i * 7.4} L${133 + i * 13} ${226 - i * 7.4}`, c.laceShade, 3.2)).join('') +
      line('M186 182 Q176 196 166 204 M190 184 Q186 200 176 212', c.lace, 3) +
      aglet(164, 202) +
      aglet(174, 210) +
      box(242, 176, 10, 18, 3, c.T, c.edge, 1.2) +
      box(244, 168, 6, 10, 3, 'none', c.edge, 1.4) +
      shape('M40 256 L262 256 Q270 256 270 264 L270 280 Q270 286 264 286 L52 286 Q36 286 34 272 Q33 262 40 256 Z', c.S, c.soleEdge) +
      line('M38 266 L268 266', c.soleEdge, 1, 'stroke-opacity="0.35"') +
      line('M38 276 L268 276', c.soleEdge, 1.2, 'stroke-opacity="0.55"') +
      [70, 100, 130, 160, 190, 220].map((x) => line(`M${x} 268 L${x + 6} 284`, c.soleEdge, 1, 'stroke-opacity="0.3"')).join('') +
      shape('M50 285 L264 285 Q270 285 270 289 Q270 294 262 294 L58 294 Q44 294 42 289 Z', c.outsole, c.soleEdge) +
      [56, 72, 88, 104, 120, 136, 152, 168, 184, 200, 216, 232, 248]
        .map((x) => line(`M${x} 288 L${x + 6} 293`, c.soleEdge, 1.2, 'stroke-opacity="0.5"'))
        .join('') +
      sheen('M62 232 Q80 226 98 224 L92 236 Q76 238 64 244 Z', 0.18) +
      sheen('M200 180 Q220 176 236 178 L232 186 Q216 186 204 190 Z', 0.12)
    );
  },

  boot: (c, opts, tall = false) => {
    const top = tall ? 40 : 98;
    const body = `M70 262 Q66 214 96 206 L128 200 L132 ${top + 8} Q132 ${top} 140 ${top} L208 ${top} Q216 ${top} 216 ${top + 8} L222 196 Q252 214 250 262 Z`;
    return (
      ground(158, 306, 114) +
      shape(body, c.M, c.edge) +
      tex(body, 'pique') +
      sheen(`M138 ${top + 10} L150 ${top + 10} L146 196 L134 198 Z`, 0.14) +
      shape('M70 262 Q66 214 96 206 L128 200 Q116 230 120 262 Z', c.A, c.edge, 'fill-opacity="0.9"') +
      stitch2('M120 204 Q110 232 116 260', c.detail, -3) +
      (tall
        ? zipper(212, top + 10, 196, c) + stitch(`M206 ${top + 10} L210 194`, c.detail)
        : box(134, top - 4, 80, 18, 8, c.collarC, c.edge, 1.2) +
          stitch(`M138 ${top + 6} L210 ${top + 6}`, c.detail) +
          [0, 1, 2, 3, 4].map((i) => line(`M146 ${130 + i * 15} L202 ${130 + i * 15}`, c.lace, 3.2)).join('') +
          [0, 1, 2, 3, 4].map((i) => eyelet(144, 130 + i * 15, 2.8) + eyelet(204, 130 + i * 15, 2.8)).join('') +
          [0, 1]
            .map((i) => dot(144, 108 + i * 10, 2.6, 'url(#g)', '#7a7a76', 0.8) + dot(204, 108 + i * 10, 2.6, 'url(#g)', '#7a7a76', 0.8))
            .join('') +
          line('M150 108 L198 118 M150 118 L198 108', c.lace, 2.6)) +
      stitch('M76 252 Q76 220 100 214 L130 208', c.detail) +
      shape('M216 108 L232 96 L236 104 L222 116 Z', c.T, c.edge) +
      box(56, 260, 206, 8, 2, c.welt, c.soleEdge, 1.2) +
      stitch('M60 264 L258 264', '#f4f2ec') +
      shape('M54 268 L262 268 L262 290 Q262 302 250 302 L64 302 Q52 302 52 290 Z', c.boSole, c.soleEdge) +
      [62, 82, 102, 122, 142, 162, 182, 202, 222, 242].map((x) => box(x, 292, 12, 10, 2, darken(c.boSoleHex, 0.25))).join('') +
      line('M54 282 L262 282', c.soleEdge, 1, 'stroke-opacity="0.4"')
    );
  },

  'tall-boot': (c, opts) => drawings.boot(c, opts, true),

  'smart-shoe': (c) =>
    ground(156, 298, 120) +
    shape('M50 262 Q48 236 74 226 L132 210 Q150 200 172 198 L226 196 Q250 198 254 222 Q258 242 256 262 Z', c.M, c.edge) +
    tex('M50 262 Q48 236 74 226 L132 210 Q150 200 172 198 L226 196 Q250 198 254 222 Q258 242 256 262 Z', 'pique') +
    shape('M168 200 Q196 186 228 192 Q246 196 250 212 Q222 204 196 210 Q180 212 168 200 Z', c.inner, c.edge) +
    line('M168 200 Q196 186 228 192 Q246 196 250 212', c.collarC, 3) +
    stitch('M74 236 Q100 214 132 214 Q144 214 150 220', c.detail) +
    seam('M74 236 Q100 214 132 214 Q144 214 150 220', c.edge) +
    shape('M112 214 Q140 200 170 202 Q176 214 170 222 Q140 222 118 232 Z', c.A, c.edge) +
    stitch('M118 222 Q140 210 166 210', c.detail) +
    shape('M136 208 L146 212 L136 218 L126 212 Z', c.inner, 'none', 'fill-opacity="0.9"') +
    stitch('M170 222 Q210 214 252 222', c.detail) +
    sheen('M66 238 Q86 226 112 220 L108 230 Q86 234 72 246 Z', c.gloss) +
    shape('M44 262 L260 262 Q268 262 268 270 Q268 278 258 278 L56 278 Q42 278 42 270 Z', '#2b2420', '#1a1512') +
    stitch('M50 268 L260 268', '#8a7a6a') +
    shape('M214 278 L256 278 L254 296 L216 296 Z', '#3a2f28', '#1a1512') +
    line('M216 284 L254 284 M216 290 L254 290', '#1a1512', 1, 'stroke-opacity="0.6"') +
    box(216, 293, 38, 4, 1, '#111'),

  heel: (c) =>
    ground(150, 312, 104, 6) +
    shape(
      'M58 270 Q60 246 92 240 Q130 236 166 248 Q196 234 214 206 L246 194 Q250 222 236 236 Q200 270 150 278 L64 278 Q56 278 58 270 Z',
      c.M,
      c.edge
    ) +
    tex(
      'M58 270 Q60 246 92 240 Q130 236 166 248 Q196 234 214 206 L246 194 Q250 222 236 236 Q200 270 150 278 L64 278 Q56 278 58 270 Z',
      'pique'
    ) +
    shape(
      'M110 246 Q150 232 196 238 Q214 222 226 204 L240 200 Q240 216 230 228 Q196 252 150 256 Q124 256 110 246 Z',
      c.inner,
      c.edge,
      'fill-opacity="0.85"'
    ) +
    shape('M150 252 Q190 248 226 226 Q234 218 236 208 L242 206 Q242 222 232 232 Q196 258 150 262 Z', c.sockliner, 'none') +
    sheen('M74 252 Q100 242 132 244 L128 252 Q100 252 80 260 Z', c.gloss) +
    line('M240 204 Q262 214 252 236 Q246 244 236 240', c.edge, 3.4) +
    line('M240 204 Q262 214 252 236 Q246 244 236 240', c.main, 2) +
    box(248, 224, 8, 8, 1.5, 'url(#g)', '#7a7a76', 0.8) +
    stitch('M64 270 Q100 262 150 270', c.detail) +
    shape('M226 238 L240 236 L237 306 L230 306 Z', c.S, c.edge) +
    box(228, 302, 11, 6, 1.5, '#2b2420') +
    line('M58 276 L150 278', '#2b2420', 2.4),

  slider: (c) => {
    const bed = c.trim ? c.T : c.S;
    return (
      ground(154, 294, 126) +
      shape('M40 270 Q40 258 62 258 L246 258 Q268 258 268 270 Q268 284 246 284 L62 284 Q40 284 40 270 Z', bed, c.soleEdge) +
      line('M44 266 Q150 262 264 266', c.soleEdge, 1, 'stroke-opacity="0.35"') +
      line('M44 276 L264 276', c.soleEdge, 1.1, 'stroke-opacity="0.5"') +
      [52, 70, 88, 106, 124, 142, 160, 178, 196, 214, 232, 250]
        .map((x) => line(`M${x} 279 L${x + 6} 283`, c.soleEdge, 1.1, 'stroke-opacity="0.45"'))
        .join('') +
      [56, 64, 72].map((x) => dot(x, 262, 2.2, c.soleEdge, 'none', 0)).join('') +
      shape('M92 262 Q100 222 156 216 Q210 222 218 262 L198 262 Q192 238 156 234 Q118 238 112 262 Z', c.M, c.edge) +
      tex('M92 262 Q100 222 156 216 Q210 222 218 262 L198 262 Q192 238 156 234 Q118 238 112 262 Z', 'knit') +
      sheen('M104 250 Q112 228 150 224 L150 232 Q120 236 112 254 Z', c.gloss) +
      stitch('M98 258 Q106 226 156 220 Q206 226 212 258', c.detail) +
      stitch('M114 258 Q120 240 156 238 Q190 240 196 258', c.detail) +
      seam('M130 232 Q140 226 156 226 M170 232 Q164 228 156 226', c.edge)
    );
  },

  // ---- Fragrance ----
  bottle: (c) => {
    const glass = c.glass;
    return (
      ground(150, 328, 80, 7) +
      box(86, 150, 128, 172, 18, glass, darken(glass, 0.35), 2) +
      box(96, 176, 108, 136, 12, darken(glass, 0.14), 'none', 0, 'fill-opacity="0.6"') +
      line('M100 182 Q150 176 200 182', '#ffffff', 1.4, 'stroke-opacity="0.45"') +
      line('M150 150 L150 300', '#ffffff', 1.4, 'stroke-opacity="0.35"') +
      box(86, 304, 128, 18, 10, darken(glass, 0.2), 'none', 0, 'fill-opacity="0.5"') +
      sheen('M94 158 L114 158 L108 312 L94 312 Z', 0.3) +
      sheen('M186 158 L198 158 L198 312 L190 312 Z', 0.18) +
      sheen('M120 156 L180 156 L176 168 L124 168 Z', 0.22) +
      box(118, 210, 64, 48, 4, '#ffffff', '#d4d4d0', 0.8, 'fill-opacity="0.85"') +
      line('M134 238 L166 238 M140 246 L160 246', '#9a9a9a', 1.4) +
      box(130, 126, 40, 26, 3, 'url(#g)', '#8f8f8c', 1.4) +
      [132, 138, 144].map((y) => line(`M130 ${y} L170 ${y}`, '#8f8f8c', 1, 'stroke-opacity="0.6"')).join('') +
      box(116, 66, 68, 62, 10, '#232325', '#111', 1.6) +
      box(116, 112, 68, 6, 0, '#3a3a3c') +
      sheen('M122 72 L132 72 L130 122 L122 122 Z', 0.18)
    );
  },

  can: (c) =>
    ground(150, 330, 54, 6) +
    box(110, 112, 80, 214, 14, c.M, c.edge) +
    sheen('M118 118 L132 118 L132 320 L118 320 Z', 0.28) +
    sheen('M174 118 L182 118 L182 320 L174 320 Z', 0.12) +
    box(110, 196, 80, 64, 0, c.T, c.edge, 1.2) +
    line('M120 214 L180 214 M126 228 L174 228 M132 240 L168 240', c.detail, 1.6, 'stroke-opacity="0.5"') +
    box(110, 306, 80, 20, 10, darken(c.main, 0.15)) +
    box(122, 90, 56, 26, 6, 'url(#g)', '#8f8f8c', 1.4) +
    line('M124 100 L176 100 M124 106 L176 106', '#8f8f8c', 1, 'stroke-opacity="0.5"') +
    box(136, 72, 28, 20, 4, '#2b2b2b') +
    dot(160, 80, 2, '#555'),

  giftbox: (c) =>
    ground(150, 320, 112, 8) +
    box(56, 170, 188, 144, 6, c.M, c.edge) +
    sheen('M62 180 L80 180 L80 308 L62 308 Z', 0.14) +
    box(48, 144, 204, 34, 6, c.M, c.edge) +
    box(48, 172, 204, 6, 0, '#000', 'none', 0, 'fill-opacity="0.12"') +
    box(140, 144, 20, 170, 0, c.ribbon, darken(c.ribbon, 0.3), 1.2) +
    line('M144 146 L144 312', '#ffffff', 1.2, 'stroke-opacity="0.3"') +
    shape('M150 144 Q118 100 104 120 Q96 138 150 144 Z', c.ribbon, darken(c.ribbon, 0.3)) +
    shape('M150 144 Q182 100 196 120 Q204 138 150 144 Z', c.ribbon, darken(c.ribbon, 0.3)) +
    shape('M146 144 L132 176 L140 178 L150 152 Z', c.ribbon, darken(c.ribbon, 0.3)) +
    shape('M154 144 L168 176 L160 178 L150 152 Z', c.ribbon, darken(c.ribbon, 0.3)) +
    dot(150, 144, 7, c.ribbon, darken(c.ribbon, 0.3)) +
    box(196, 194, 34, 22, 3, '#f4f2ec', '#c9c9c4', 1) +
    line('M196 205 L182 196', '#c9c9c4', 1.2),

  // ---- Accessories and bags ----
  cap: (c) =>
    ground(150, 268, 120, 7) +
    shape('M70 220 Q66 128 150 120 Q234 128 230 220 Z', c.M, c.edge) +
    tex('M70 220 Q66 128 150 120 Q234 128 230 220 Z', 'twill') +
    seam('M150 120 L150 220 M110 128 Q100 170 102 220 M190 128 Q200 170 198 220', c.edge) +
    stitch('M146 124 L146 218 M154 124 L154 218', c.detail) +
    eyelet(124, 150, 2.6) +
    eyelet(176, 150, 2.6) +
    dot(150, 120, 6, c.M, c.edge) +
    shape('M60 220 Q150 206 266 226 Q262 252 228 256 Q150 236 66 238 Q52 236 60 220 Z', c.T, c.edge) +
    [0, 1, 2, 3].map((i) => stitch(`M${68 + i * 2} ${226 + i * 3} Q150 ${214 + i * 4} ${256 - i * 6} ${232 + i * 3}`, c.detail)).join('') +
    line('M72 218 Q150 206 228 218', c.inner, 3) +
    sheen('M92 150 Q110 132 132 128 L126 140 Q108 146 98 162 Z', 0.18),

  beanie: (c) =>
    ground(150, 292, 98, 7) +
    shape('M76 230 Q70 120 150 108 Q230 120 224 230 Z', c.M, c.edge) +
    ribs(76, 224, 120, 228, 6, c.edge) +
    line('M84 160 Q150 150 216 160 M80 196 Q150 188 220 196', c.edge, 1, 'stroke-opacity="0.15"') +
    box(70, 222, 160, 52, 10, c.T, c.edge) +
    ribs(70, 230, 224, 272, 5, c.edge) +
    line('M74 226 Q150 220 226 226', c.edge, 1.2, 'stroke-opacity="0.4"') +
    box(140, 236, 20, 24, 2, '#f4f2ec', '#c9c9c4', 0.8),

  watch: (c) =>
    ground(150, 332, 52, 6) +
    box(122, 40, 56, 92, 10, c.strap, c.edge) +
    box(122, 268, 56, 64, 10, c.strap, c.edge) +
    [292, 304, 316].map((y) => dot(150, y, 2.4, '#000', 'none', 0, 'fill-opacity="0.4"')).join('') +
    stitch('M128 48 L128 126 M172 48 L172 126 M128 274 L128 326 M172 274 L172 326', c.detail) +
    dot(150, 200, 70, 'url(#g)', '#7d7d7a', 2) +
    dot(150, 200, 62, 'none', '#9a9a96', 1) +
    dot(150, 200, 58, c.face, '#5a5a58', 1.4) +
    [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
      .map((a) => {
        const r = (a * Math.PI) / 180;
        const w = a % 90 === 0 ? 3.4 : 2;
        return line(
          `M${150 + 48 * Math.sin(r)} ${200 - 48 * Math.cos(r)} L${150 + 55 * Math.sin(r)} ${200 - 55 * Math.cos(r)}`,
          c.hands,
          w
        );
      })
      .join('') +
    box(166, 194, 18, 12, 2, '#ffffff', '#9a9a96', 0.8) +
    line('M150 200 L150 158 M150 200 L180 214', c.hands, 3.2) +
    line('M150 200 L128 236', '#c0392b', 1.2) +
    dot(150, 200, 3.4, c.hands) +
    box(218, 190, 14, 20, 3, 'url(#g)', '#7d7d7a', 1.2) +
    [194, 198, 202, 206].map((y) => line(`M220 ${y} L230 ${y}`, '#7d7d7a', 0.8)).join('') +
    sheen('M106 170 Q120 144 150 140 L148 150 Q124 154 114 176 Z', 0.32),

  smartwatch: (c) =>
    ground(150, 336, 54, 6) +
    box(118, 30, 64, 100, 14, c.strap, c.edge) +
    box(118, 270, 64, 66, 14, c.strap, c.edge) +
    tex('M118 30 L182 30 L182 130 L118 130 Z', 'knit') +
    box(94, 120, 112, 156, 30, 'url(#g)', '#6f6f6c', 2) +
    box(104, 130, 92, 136, 22, '#0d0d0f') +
    line('M126 182 L174 182', '#7fd1a6', 3) +
    line('M126 200 L164 200', '#5ab4f0', 3) +
    line('M126 218 L150 218', '#ff9f43', 3) +
    dot(150, 158, 9, 'none', '#ff5a6a', 3) +
    dot(150, 158, 4, 'none', '#7fd1a6', 2.4) +
    box(206, 160, 10, 26, 4, 'url(#g)', '#6f6f6c', 1.2) +
    [164, 169, 174, 179].map((y) => line(`M208 ${y} L214 ${y}`, '#6f6f6c', 0.8)).join('') +
    box(207, 196, 6, 30, 3, 'url(#g)', '#6f6f6c', 1) +
    sheen('M108 136 L124 136 L112 260 L108 260 Z', 0.16),

  belt: (c) =>
    ground(150, 264, 122, 6) +
    shape('M36 214 L212 214 L212 246 L36 246 Q28 230 36 214 Z', c.M, c.edge) +
    tex('M36 214 L212 214 L212 246 L36 246 Q28 230 36 214 Z', 'pique') +
    stitch('M40 219 L208 219 M40 241 L208 241', c.detail) +
    [70, 90, 110, 130].map((x) => dot(x, 230, 2.8, c.inner)).join('') +
    box(176, 210, 16, 40, 3, c.M, c.edge, 1.2) +
    box(206, 202, 58, 56, 8, 'none', 'url(#g)', 7) +
    box(206, 202, 58, 56, 8, 'none', '#8f8f8c', 1) +
    line('M212 230 L250 230', '#8f8f8c', 4) +
    sheen('M40 216 L120 216 L120 222 L40 222 Z', 0.12),

  wallet: (c) =>
    ground(150, 292, 102, 7) +
    box(62, 136, 176, 140, 12, c.M, c.edge) +
    tex('M62 136 L238 136 L238 276 L62 276 Z', 'pique') +
    box(72, 128, 60, 14, 3, '#e8e2d4', '#b9b3a6', 1) +
    box(80, 122, 56, 14, 3, '#9fc0dd', '#7d97ad', 1) +
    shape('M62 160 L238 160 L238 220 Q150 236 62 220 Z', c.T, c.edge) +
    stitch('M70 144 L230 144 L230 268 L70 268 Z', c.detail) +
    stitch('M68 168 L232 168 L232 214 Q150 228 68 214 Z', c.detail) +
    dot(150, 224, 6, 'url(#g)', '#8f8f8c', 1) +
    sheen('M70 148 L96 148 L90 260 L70 260 Z', 0.12),

  sunglasses: (c) =>
    ground(150, 264, 112, 6) +
    `<path d="M44 174 Q46 158 66 156 L130 156 Q146 158 144 176 L138 214 Q134 240 106 240 L80 240 Q52 240 48 212 Z" fill="${c.lens}" stroke="${c.frame}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M256 174 Q254 158 234 156 L170 156 Q154 158 156 176 L162 214 Q166 240 194 240 L220 240 Q248 240 252 212 Z" fill="${c.lens}" stroke="${c.frame}" stroke-width="5" stroke-linejoin="round"/>` +
    line('M144 172 Q150 162 156 172', c.frame, 5) +
    line('M44 168 L22 160 M256 168 L278 160', c.frame, 5) +
    dot(44, 168, 3, 'url(#g)', '#7a7a76', 0.8) +
    dot(256, 168, 3, 'url(#g)', '#7a7a76', 0.8) +
    shape('M138 186 Q142 196 136 202 L132 198 Q136 192 134 186 Z', '#d9d9d6', '#9a9a96') +
    shape('M162 186 Q158 196 164 202 L168 198 Q164 192 166 186 Z', '#d9d9d6', '#9a9a96') +
    sheen('M60 168 L82 166 L66 222 L56 214 Z', 0.24) +
    sheen('M172 168 L194 166 L178 222 L168 214 Z', 0.24),

  scarf: (c) =>
    ground(150, 330, 78, 6) +
    shape('M92 70 Q150 50 208 70 L196 120 Q150 104 104 120 Z', c.M, c.edge) +
    shape('M110 112 L150 116 L144 312 L104 312 Z', c.M, c.edge) +
    shape('M150 116 L194 112 L198 300 L156 300 Z', c.T, c.edge) +
    [140, 180, 220, 260]
      .map(
        (y) =>
          line(`M106 ${y} L148 ${y + 2}`, c.T, 3, 'stroke-opacity="0.6"') +
          line(`M156 ${y - 10} L196 ${y - 12}`, c.M, 3, 'stroke-opacity="0.6"')
      )
      .join('') +
    tex('M110 112 L150 116 L144 312 L104 312 Z', 'knit') +
    fold('M120 70 Q150 86 180 70', c.edge, 0.24) +
    [106, 112, 118, 124, 130, 136, 142]
      .map((x) => line(`M${x} 312 L${x} 330`, c.main, 1.6) + line(`M${x} 312 L${x} 330`, c.edge, 1.6, 'stroke-opacity="0.35"'))
      .join('') +
    [158, 164, 170, 176, 182, 188, 194]
      .map((x) => line(`M${x} 300 L${x} 318`, c.trimHex, 1.6) + line(`M${x} 300 L${x} 318`, c.edge, 1.6, 'stroke-opacity="0.35"'))
      .join(''),

  socks: (c) => {
    const sock = 'M110 60 L170 60 L170 226 Q170 238 180 246 L218 274 Q236 288 222 304 Q210 316 192 306 L132 266 Q110 252 110 226 Z';
    return (
      lay(sock) +
      shape(sock, c.M, c.edge) +
      knitAll(sock) +
      box(110, 60, 60, 40, 4, c.T, c.edge) +
      ribs(110, 170, 62, 98, 4, c.edge) +
      line('M112 104 L168 104 M112 110 L168 110', c.stripe, 3) +
      shape('M196 262 L218 274 Q236 288 222 304 Q210 316 192 306 L180 298 Q206 290 196 262 Z', c.T, c.edge) +
      shape('M110 226 Q110 252 132 266 L142 272 Q124 248 132 226 Z', c.T, c.edge) +
      seam('M196 264 Q210 290 186 302', c.edge) +
      fold('M120 150 Q140 156 160 150', c.edge, 0.12)
    );
  },

  backpack: (c) =>
    ground(150, 332, 94, 8) +
    line('M120 74 Q120 40 150 40 Q180 40 180 74', c.edge, 7) +
    line('M120 74 Q120 40 150 40 Q180 40 180 74', c.strapC, 4) +
    box(76, 70, 148, 252, 40, c.M, c.edge) +
    tex('M76 110 L224 110 L224 300 L76 300 Z', 'twill') +
    line('M90 120 Q150 92 210 120', c.zipTape, 5) +
    line('M90 120 Q150 92 210 120', c.zip, 3, 'stroke-dasharray="1.4 1.2"') +
    box(198, 108, 8, 16, 2, 'url(#g)', '#7a7a76', 0.8) +
    line('M202 124 L206 140', c.strapC, 3) +
    box(96, 196, 108, 106, 22, c.T, c.edge) +
    stitch('M102 202 L198 202 L198 296 L102 296 Z', c.detail) +
    line('M104 214 L196 214', c.zipTape, 5) +
    line('M104 214 L196 214', c.zip, 3, 'stroke-dasharray="1.4 1.2"') +
    box(176, 206, 8, 16, 2, 'url(#g)', '#7a7a76', 0.8) +
    box(140, 150, 20, 30, 4, c.T, c.edge, 1.2) +
    stitch('M86 90 L86 296 M214 90 L214 296', c.detail) +
    sheen('M86 90 L104 82 L100 300 L86 290 Z', 0.12),

  crossbody: (c) =>
    ground(150, 300, 98, 7) +
    line('M70 200 Q60 60 150 52 Q240 60 230 200', c.edge, 7.4) +
    line('M70 200 Q60 60 150 52 Q240 60 230 200', c.strapC, 4.6) +
    box(62, 186, 16, 12, 3, 'none', 'url(#g)', 3) +
    box(222, 186, 16, 12, 3, 'none', 'url(#g)', 3) +
    shape('M66 196 Q66 176 88 174 L212 174 Q234 176 234 196 L230 272 Q228 288 210 288 L90 288 Q72 288 70 272 Z', c.M, c.edge) +
    tex('M66 196 Q66 176 88 174 L212 174 Q234 176 234 196 L230 272 Q228 288 210 288 L90 288 Q72 288 70 272 Z', 'pique') +
    line('M74 190 Q150 182 226 190', c.zipTape, 5) +
    line('M74 190 Q150 182 226 190', c.zip, 3, 'stroke-dasharray="1.4 1.2"') +
    box(206, 182, 8, 16, 2, 'url(#g)', '#7a7a76', 0.8) +
    stitch('M78 200 L82 276 L218 276 L222 200', c.detail) +
    box(124, 220, 52, 30, 4, c.T, c.edge, 1.2) +
    stitch('M128 224 L172 224 L172 246 L128 246 Z', c.detail) +
    sheen('M78 198 L98 196 L96 276 L82 276 Z', 0.12),

  holdall: (c) =>
    ground(150, 318, 130, 8) +
    line('M110 150 Q110 100 150 100 Q190 100 190 150', c.edge, 8.4) +
    line('M110 150 Q110 100 150 100 Q190 100 190 150', c.strapC, 5.6) +
    box(134, 104, 32, 14, 6, c.T, c.edge, 1.2) +
    shape('M40 190 Q40 150 80 150 L220 150 Q260 150 260 190 L256 288 Q254 304 236 304 L64 304 Q46 304 44 288 Z', c.M, c.edge) +
    tex('M40 190 Q40 150 80 150 L220 150 Q260 150 260 190 L256 288 Q254 304 236 304 L64 304 Q46 304 44 288 Z', 'twill') +
    line('M56 164 Q150 152 244 164', c.zipTape, 5) +
    line('M56 164 Q150 152 244 164', c.zip, 3, 'stroke-dasharray="1.4 1.2"') +
    box(170, 152, 8, 16, 2, 'url(#g)', '#7a7a76', 0.8) +
    shape('M40 200 Q30 240 44 288 L60 288 Q50 244 58 200 Z', c.T, c.edge) +
    shape('M260 200 Q270 240 256 288 L240 288 Q250 244 242 200 Z', c.T, c.edge) +
    stitch('M52 296 L248 296', c.detail) +
    [70, 230].map((x) => dot(x, 306, 4, 'url(#g)', '#7a7a76', 0.8)).join('') +
    sheen('M64 168 L220 168 L216 184 L66 184 Z', 0.1),

  tote: (c) =>
    ground(150, 324, 102, 8) +
    line('M108 140 Q108 70 130 70 Q150 70 150 140 M150 140 Q150 70 170 70 Q192 70 192 140', c.edge, 7.4) +
    line('M108 140 Q108 70 130 70 Q150 70 150 140 M150 140 Q150 70 170 70 Q192 70 192 140', c.strapC, 4.6) +
    shape('M60 140 L240 140 L222 316 L78 316 Z', c.M, c.edge) +
    tex('M60 140 L240 140 L222 316 L78 316 Z', 'twill') +
    stitch('M66 150 L234 150', c.detail) +
    [104, 146, 154, 196].map((x) => box(x - 4, 140, 8, 20, 2, c.strapC, c.edge, 1)).join('') +
    sheen('M70 150 L94 150 L90 306 L82 306 Z', 0.12),

  handbag: (c) =>
    ground(150, 308, 110, 8) +
    line('M104 156 Q104 92 150 92 Q196 92 196 156', c.edge, 9.4) +
    line('M104 156 Q104 92 150 92 Q196 92 196 156', c.strapC, 6.6) +
    dot(104, 156, 5, 'none', 'url(#g)', 3) +
    dot(196, 156, 5, 'none', 'url(#g)', 3) +
    shape('M58 168 Q58 150 78 150 L222 150 Q242 150 242 168 L250 280 Q252 296 234 296 L66 296 Q48 296 50 280 Z', c.M, c.edge) +
    tex('M58 168 Q58 150 78 150 L222 150 Q242 150 242 168 L250 280 Q252 296 234 296 L66 296 Q48 296 50 280 Z', 'pique') +
    shape('M58 168 Q58 150 78 150 L222 150 Q242 150 242 168 L242 206 Q150 226 58 206 Z', c.T, c.edge) +
    box(136, 200, 28, 20, 4, 'url(#g)', '#8f8f8c', 1.2) +
    box(144, 206, 12, 8, 2, 'none', '#8f8f8c', 1) +
    stitch('M66 214 Q150 234 234 214', c.detail) +
    stitch('M62 170 Q62 158 78 158 L222 158 Q238 158 238 170', c.detail) +
    stitch('M58 286 L242 286', c.detail) +
    [74, 226].map((x) => dot(x, 298, 3.4, 'url(#g)', '#7a7a76', 0.8)).join('') +
    sheen('M66 160 L88 158 L84 286 L64 286 Z', 0.14),

  pouch: (c) =>
    ground(150, 298, 120, 8) +
    shape('M46 162 Q46 146 64 146 L236 146 Q254 146 254 162 L250 270 Q248 288 228 288 L72 288 Q52 288 50 270 Z', c.M, c.edge) +
    tex('M46 162 Q46 146 64 146 L236 146 Q254 146 254 162 L250 270 Q248 288 228 288 L72 288 Q52 288 50 270 Z', 'pique') +
    line('M54 160 L246 160', c.zipTape, 5.4) +
    line('M54 160 L246 160', c.zip, 3.2, 'stroke-dasharray="1.4 1.2"') +
    box(218, 152, 12, 22, 3, 'url(#g)', '#8f8f8c', 1) +
    line('M224 174 L230 204', c.strapC, 5) +
    dot(230, 206, 4, 'none', 'url(#g)', 2) +
    stitch('M58 172 L62 276 L238 276 L242 172', c.detail) +
    seam('M50 200 L250 200', c.edge) +
    sheen('M58 170 L82 170 L78 276 L62 276 Z', 0.14),

  // ---- Electronics ----
  phone: (c) =>
    ground(150, 336, 72, 6) +
    box(160, 54, 100, 206, 18, c.M, darken(c.main, 0.4), 2) +
    box(164, 58, 92, 198, 15, 'none', '#ffffff', 1, 'stroke-opacity="0.25"') +
    box(170, 66, 44, 56, 12, darken(c.main, 0.18), darken(c.main, 0.45), 1.2) +
    [
      [183, 81],
      [201, 95],
      [183, 108],
    ]
      .map(([x, y]) => dot(x, y, 8, '#2a2a2c', '#8a8a86', 1.4) + dot(x, y, 4.6, '#0b0b0d') + dot(x - 1.6, y - 1.6, 1.4, '#5a6a8a'))
      .join('') +
    dot(203, 76, 3, '#f4e6b8') +
    sheen('M166 64 L178 64 L176 252 L166 252 Z', 0.18) +
    box(52, 150, 4, 26, 2, 'url(#g)') +
    box(52, 184, 4, 26, 2, 'url(#g)') +
    box(56, 92, 114, 230, 20, '#1b1b1d', darken(c.main, 0.4), 2) +
    box(63, 99, 100, 216, 14, 'url(#scr)') +
    box(97, 106, 32, 10, 5, '#050505') +
    line('M70 108 L82 108', '#ffffff', 2, 'stroke-opacity="0.8"') +
    dot(146, 108, 2, '#ffffff', 'none', 0, 'fill-opacity="0.8"') +
    [0, 1, 2, 3].map((i) => box(74 + i * 22, 268, 14, 14, 4, '#ffffff', 'none', 0, 'fill-opacity="0.22"')).join('') +
    box(96, 306, 34, 3, 1.5, '#ffffff', 'none', 0, 'fill-opacity="0.6"') +
    box(170, 120, 4, 34, 2, 'url(#g)') +
    sheen('M66 104 L84 104 L72 310 L66 310 Z', 0.12),

  tablet: (c) =>
    ground(150, 328, 114, 7) +
    box(48, 70, 204, 252, 16, c.M, darken(c.main, 0.4), 2) +
    box(58, 80, 184, 232, 8, 'url(#scr)') +
    dot(150, 75, 2, '#333') +
    box(252, 110, 3, 30, 1.5, 'url(#g)') +
    box(90, 64, 30, 3, 1.5, 'url(#g)') +
    [0, 1, 2, 3]
      .map((r) => [0, 1, 2, 3].map((i) => box(76 + i * 40, 104 + r * 46, 26, 26, 7, '#ffffff', 'none', 0, 'fill-opacity="0.18"')).join(''))
      .join('') +
    box(78, 290, 144, 16, 8, '#ffffff', 'none', 0, 'fill-opacity="0.16"') +
    sheen('M62 84 L92 84 L70 308 L62 308 Z', 0.12),

  laptop: (c) =>
    ground(150, 298, 138, 7) +
    box(62, 104, 176, 150, 10, c.M, darken(c.main, 0.4), 2) +
    box(70, 112, 160, 134, 4, 'url(#scr)') +
    dot(150, 108, 1.6, '#333') +
    shape('M30 262 L270 262 L282 280 Q282 286 276 286 L24 286 Q18 286 18 280 Z', c.M, darken(c.main, 0.4)) +
    box(128, 262, 44, 6, 3, darken(c.main, 0.2)) +
    line('M30 270 L270 270', darken(c.main, 0.3), 1, 'stroke-opacity="0.5"') +
    sheen('M74 116 L100 116 L84 242 L74 242 Z', 0.1),

  headphones: (c) =>
    ground(150, 318, 94, 7) +
    line('M84 214 Q84 88 150 88 Q216 88 216 214', c.edge, 18) +
    line('M84 214 Q84 88 150 88 Q216 88 216 214', c.main, 15) +
    line('M96 150 Q106 110 150 106 Q194 110 204 150', c.inner, 7, 'stroke-opacity="0.75"') +
    line('M96 150 Q106 110 150 106 Q194 110 204 150', c.edge, 7, 'stroke-dasharray="1 3" stroke-opacity="0.35"') +
    [0, 1, 2, 3]
      .map(
        (i) =>
          line(`M${80 - 0} ${190 - i * 6} L${88} ${190 - i * 6}`, c.edge, 1, 'stroke-opacity="0.45"') +
          line(`M${212} ${190 - i * 6} L${220} ${190 - i * 6}`, c.edge, 1, 'stroke-opacity="0.45"')
      )
      .join('') +
    box(58, 192, 54, 106, 24, c.M, c.edge) +
    box(188, 192, 54, 106, 24, c.M, c.edge) +
    box(100, 204, 18, 82, 9, c.inner) +
    box(182, 204, 18, 82, 9, c.inner) +
    tex('M100 214 L118 214 L118 276 L100 276 Z', 'mesh') +
    tex('M182 214 L200 214 L200 276 L182 276 Z', 'mesh') +
    dot(70, 286, 2.4, '#5cd08a') +
    box(226, 214, 6, 18, 3, 'url(#g)', '#7a7a76', 0.8) +
    sheen('M66 202 L80 200 L76 290 L66 286 Z', 0.2) +
    sheen('M196 202 L210 200 L206 290 L196 286 Z', 0.2),

  earbuds: (c) =>
    ground(150, 302, 72, 7) +
    box(94, 168, 112, 124, 46, c.M, c.edge) +
    line('M96 206 L204 206', c.edge, 1.4, 'stroke-opacity="0.5"') +
    box(142, 206, 16, 5, 2, 'url(#g)') +
    dot(150, 244, 3, '#5cd08a') +
    dot(150, 286, 4, 'url(#g)', '#8a8a86', 0.8) +
    sheen('M104 178 L122 176 L118 282 L104 276 Z', 0.3) +
    `<g transform="rotate(-24 236 236)">` +
    shape(
      'M222 210 Q222 194 236 194 Q250 194 250 210 Q250 222 242 226 L240 266 Q240 272 236 272 Q232 272 232 266 L230 226 Q222 222 222 210 Z',
      c.M,
      c.edge
    ) +
    tex('M226 200 L246 200 L246 216 L226 216 Z', 'mesh') +
    dot(236, 268, 2, 'url(#g)') +
    `</g><g transform="rotate(16 64 246)">` +
    shape(
      'M50 220 Q50 204 64 204 Q78 204 78 220 Q78 232 70 236 L68 276 Q68 282 64 282 Q60 282 60 276 L58 236 Q50 232 50 220 Z',
      c.M,
      c.edge
    ) +
    tex('M54 210 L74 210 L74 226 L54 226 Z', 'mesh') +
    dot(64, 278, 2, 'url(#g)') +
    '</g>',

  speaker: (c) =>
    ground(150, 314, 102, 7) +
    box(60, 112, 180, 196, 28, c.M, c.edge) +
    tex('M66 118 L234 118 L234 302 L66 302 Z', 'mesh') +
    dot(150, 196, 54, c.inner, c.edge, 1.4) +
    dot(150, 196, 44, 'none', c.edge, 1) +
    dot(150, 196, 22, darken(c.main, 0.2), c.edge, 1.2) +
    dot(144, 190, 6, '#ffffff', 'none', 0, 'fill-opacity="0.2"') +
    [118, 138, 162, 182].map((x) => dot(x, 280, 5, c.inner)).join('') +
    sheen('M70 122 L92 120 L88 296 L70 290 Z', 0.12),

  console: (c) =>
    ground(150, 338, 72, 7) +
    shape('M96 60 Q118 44 132 60 L134 330 L100 330 Q86 200 96 60 Z', c.M, c.edge) +
    shape('M204 60 Q182 44 168 60 L166 330 L200 330 Q214 200 204 60 Z', c.M, c.edge) +
    box(132, 60, 36, 270, 6, darken(c.main, 0.8)) +
    [80, 90, 100, 110, 120].map((y) => line(`M138 ${y} L162 ${y}`, '#3a3a3c', 1.4)).join('') +
    line('M142 150 L158 150', '#5a5a5c', 2) +
    dot(150, 290, 3, '#5ab4f0') +
    box(140, 304, 20, 6, 3, '#3a3a3c') +
    box(110, 330, 80, 8, 3, darken(c.main, 0.75)) +
    sheen('M100 70 L112 64 L108 320 L100 320 Z', 0.22) +
    sheen('M196 70 L200 70 L200 320 L196 320 Z', 0.12),

  controller: (c) =>
    ground(150, 306, 106, 7) +
    shape(
      'M70 200 Q80 160 120 166 L180 166 Q220 160 230 200 L248 262 Q254 294 226 298 Q204 300 192 272 L108 272 Q96 300 74 298 Q46 294 52 262 Z',
      c.M,
      c.edge
    ) +
    box(76, 154, 36, 12, 5, c.M, c.edge, 1.2) +
    box(188, 154, 36, 12, 5, c.M, c.edge, 1.2) +
    dot(114, 232, 17, c.inner) +
    dot(114, 232, 12, darken(c.main, 0.35), c.edge, 1) +
    dot(186, 232, 17, c.inner) +
    dot(186, 232, 12, darken(c.main, 0.35), c.edge, 1) +
    tex('M104 222 L124 222 L124 242 L104 242 Z', 'pique') +
    tex('M176 222 L196 222 L196 242 L176 242 Z', 'pique') +
    shape('M96 188 L104 188 L104 194 L110 194 L110 202 L104 202 L104 208 L96 208 L96 202 L90 202 L90 194 L96 194 Z', c.inner, c.edge) +
    [
      [198, 184],
      [210, 196],
      [198, 208],
      [186, 196],
    ]
      .map(([x, y]) => dot(x, y, 5, c.inner, c.edge, 0.8))
      .join('') +
    box(130, 176, 40, 24, 5, c.inner, c.edge, 1) +
    line('M134 172 L166 172', '#5ab4f0', 2.4) +
    dot(150, 252, 4, 'url(#g)', '#7a7a76', 0.8) +
    sheen('M82 186 Q96 170 120 170 L118 180 Q98 182 88 196 Z', 0.2),

  game: (c) =>
    ground(150, 328, 82, 6) +
    box(80, 56, 140, 266, 10, '#1d4fbf', '#0f2e70', 2) +
    box(80, 56, 140, 24, 10, '#163f9a') +
    box(88, 84, 124, 230, 4, c.M) +
    shape('M88 240 Q150 200 212 250 L212 314 L88 314 Z', darken(c.main, 0.25), 'none') +
    dot(170, 140, 30, lighten(c.main, 0.3), 'none', 0, 'fill-opacity="0.6"') +
    box(100, 286, 100, 14, 3, '#ffffff', 'none', 0, 'fill-opacity="0.7"') +
    sheen('M88 84 L120 84 L100 314 L88 314 Z', 0.14),

  camera: (c) =>
    ground(150, 298, 122, 7) +
    box(44, 150, 212, 136, 16, c.M, c.edge) +
    tex('M44 196 L256 196 L256 270 L44 270 Z', 'pique') +
    box(44, 150, 212, 40, 16, darken(c.main, 0.1)) +
    box(70, 132, 50, 22, 5, c.M, c.edge) +
    dot(196, 142, 10, 'url(#g)', '#6f6f6c', 1.2) +
    dot(222, 142, 8, 'url(#g)', '#6f6f6c', 1.2) +
    dot(150, 218, 54, 'url(#g)', '#6f6f6c', 2) +
    dot(150, 218, 46, 'none', '#6f6f6c', 1) +
    dot(150, 218, 38, '#141416', '#333', 2) +
    dot(150, 218, 24, '#1c2630', '#333', 1) +
    dot(150, 218, 12, '#26303a') +
    sheen('M132 196 Q140 188 152 188 L150 196 Q142 198 138 204 Z', 0.42) +
    box(206, 166, 30, 16, 4, '#1b1b1d') +
    dot(62, 166, 4, '#c0392b'),

  tag: (c) =>
    ground(160, 238, 92, 6) +
    shape('M96 110 L196 110 L236 160 L196 210 L96 210 Q84 210 84 198 L84 122 Q84 110 96 110 Z', c.M, c.edge) +
    stitch('M98 118 L192 118 L226 160 L192 202 L98 202 Q92 202 92 196 L92 124 Q92 118 98 118 Z', c.detail) +
    `<circle cx="196" cy="160" r="9" fill="${BACKGROUND}" stroke="${c.edge}" stroke-width="${W}"/>` +
    eyelet(196, 160, 10) +
    `<circle cx="196" cy="160" r="5" fill="${BACKGROUND}"/>` +
    line('M205 160 Q240 140 252 100', c.edge, 1.6, 'stroke-opacity="0.6"') +
    line('M110 150 L170 150 M110 170 L150 170', c.detail, 3, 'stroke-opacity="0.4"'),
};

// Where the brand's logo sits on each kind of drawing, and what it sits on:
// 'body' the main colour, 'trim' the second colour, 'side' a trainer's side
// panel, 'label' a white label. Kinds without a spot show no logo.
const LOGO_SPOTS = {
  tshirt: [{ x: 166, y: 110, w: 26, h: 16, on: 'body' }],
  polo: [{ x: 168, y: 112, w: 22, h: 14, on: 'body' }],
  shirt: [{ x: 165, y: 114, w: 24, h: 12, on: 'body' }],
  sweatshirt: [{ x: 166, y: 116, w: 26, h: 16, on: 'body' }],
  'zip-sweat': [{ x: 166, y: 118, w: 24, h: 15, on: 'body' }],
  hoodie: [{ x: 124, y: 176, w: 52, h: 28, on: 'body' }],
  'zip-hoodie': [{ x: 166, y: 128, w: 26, h: 16, on: 'body' }],
  'track-jacket': [{ x: 166, y: 114, w: 24, h: 15, on: 'body' }],
  jacket: [{ x: 166, y: 108, w: 24, h: 15, on: 'body' }],
  puffer: [{ x: 166, y: 98, w: 24, h: 14, on: 'body' }],
  gilet: [{ x: 166, y: 98, w: 24, h: 14, on: 'body' }],
  joggers: [{ x: 172, y: 104, w: 24, h: 15, on: 'body' }],
  shorts: [{ x: 178, y: 196, w: 26, h: 16, on: 'body' }],
  leggings: [{ x: 136, y: 62, w: 28, h: 14, on: 'trim' }],
  'sports-bra': [{ x: 134, y: 202, w: 32, h: 14, on: 'trim' }],
  trainer: [
    { x: 146, y: 222, w: 58, h: 20, on: 'side', rotate: -8 },
    { x: 185, y: 165, w: 14, h: 7, on: 'label' },
  ],
  slider: [{ x: 128, y: 226, w: 56, h: 16, on: 'body' }],
  boot: [{ x: 214, y: 150, w: 22, h: 14, on: 'body' }],
  'tall-boot': [{ x: 148, y: 120, w: 30, h: 16, on: 'body' }],
  bottle: [{ x: 124, y: 213, w: 52, h: 20, on: 'label' }],
  can: [{ x: 118, y: 202, w: 64, h: 22, on: 'trim' }],
  giftbox: [{ x: 70, y: 250, w: 60, h: 26, on: 'body' }],
  cap: [{ x: 128, y: 154, w: 44, h: 28, on: 'body' }],
  beanie: [{ x: 142, y: 240, w: 16, h: 16, on: 'label' }],
  wallet: [{ x: 116, y: 238, w: 68, h: 20, on: 'body' }],
  socks: [{ x: 124, y: 70, w: 32, h: 18, on: 'trim' }],
  backpack: [{ x: 124, y: 236, w: 52, h: 26, on: 'trim' }],
  crossbody: [{ x: 130, y: 226, w: 40, h: 18, on: 'trim' }],
  holdall: [{ x: 116, y: 206, w: 68, h: 30, on: 'body' }],
  tote: [{ x: 96, y: 200, w: 108, h: 44, on: 'body' }],
  handbag: [{ x: 114, y: 240, w: 72, h: 26, on: 'body' }],
  pouch: [{ x: 106, y: 214, w: 88, h: 32, on: 'body' }],
  phone: [{ x: 194, y: 148, w: 32, h: 38, on: 'body' }],
  speaker: [{ x: 116, y: 122, w: 68, h: 16, on: 'body' }],
  camera: [{ x: 58, y: 198, w: 46, h: 14, on: 'body' }],
};
// The tracksuit's top and joggers are drawn smaller: their spots, scaled.
const scaleSpot = (spot, dx, dy, k) => ({ ...spot, x: dx + spot.x * k, y: dy + spot.y * k, w: spot.w * k, h: spot.h * k });
const spotsFor = (type, opts) =>
  type === 'tracksuit'
    ? [scaleSpot(LOGO_SPOTS[opts.hood ? 'hoodie' : 'track-jacket'][0], -16, 58, 0.6), scaleSpot(LOGO_SPOTS.joggers[0], 118, 80, 0.58)]
    : LOGO_SPOTS[type] || [];

const contrast = (hex) => (luminance(hex) < 0.45 ? '#f4f4f2' : '#1c1c1e');

// The brand's mark fitted into a spot, or its name when there is no mark.
const logoAt = (spot, brand, colour) => {
  const turn = spot.rotate ? ` transform="rotate(${spot.rotate} ${spot.x + spot.w / 2} ${spot.y + spot.h / 2})"` : '';
  const mark = markFor(brand);
  if (mark) {
    const [vx, vy, vw, vh] = mark.viewBox.split(' ').map(Number);
    const k = Math.min(spot.w / vw, spot.h / vh);
    const tx = spot.x + (spot.w - vw * k) / 2 - vx * k;
    const ty = spot.y + (spot.h - vh * k) / 2 - vy * k;
    const rule = mark.evenodd ? ' fill-rule="evenodd"' : '';
    return `<g${turn}><path d="${mark.path}" fill="${colour}"${rule} transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})"/></g>`;
  }
  const text = brand.toUpperCase();
  // A small name, like a woven label, never a big print.
  const size = Math.min(spot.h * 0.8, spot.w / (text.length * 0.66), 8);
  if (size < 3.6) return '';
  return `<text x="${spot.x + spot.w / 2}" y="${spot.y + spot.h / 2 + size * 0.36}" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="${size.toFixed(1)}" letter-spacing="0.3" fill="${colour}" text-anchor="middle"${turn}>${escapeXml(text)}</text>`;
};

const escapeXml = (text) =>
  String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const gradient = (id, hex) => {
  const lift = luminance(hex) < 0.2 ? 0.18 : 0.12;
  // Light at the top left, the true colour in the middle, shade at the bottom right.
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lighten(hex, lift)}"/><stop offset="0.5" stop-color="${hex}"/><stop offset="1" stop-color="${darken(hex, 0.12)}"/></linearGradient>`;
};

// Fabric and surface textures, laid over a shape at low strength.
const textures = (ink) =>
  `<pattern id="knit" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 1.5 L4 1.5" stroke="${ink}" stroke-opacity="${ink === '#ffffff' ? 0.05 : 0.03}" stroke-width="1"/></pattern>` +
  `<pattern id="pique" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.75" fill="${ink}" fill-opacity="0.12"/></pattern>` +
  `<pattern id="twill" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0 2.5 L5 2.5" stroke="${ink}" stroke-opacity="0.08" stroke-width="1"/></pattern>` +
  '<pattern id="denim" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><path d="M0 2 L4 2" stroke="#ffffff" stroke-opacity="0.13" stroke-width="1.1"/></pattern>' +
  '<pattern id="perf" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1" fill="#000" fill-opacity="0.22"/></pattern>' +
  '<pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.1" fill="#000" fill-opacity="0.25"/></pattern>';

// The colours a drawing needs, worked out from the product's colours.
const paletteFor = ({ main, trim, last }, type) => {
  const dark = luminance(main) < 0.22;
  const light = luminance(main) > 0.8;
  const edge = dark ? '#0b0b0c' : darken(main, 0.42);
  const detail = dark ? lighten(main, 0.45) : darken(main, 0.4);
  // Three colours or more: the second is an accent and the last the sole.
  const accent = trim && last && trim !== last ? trim : null;
  const sole = last || (dark ? '#f4f4f2' : light ? '#f4f4f2' : '#f4f4f2');
  const trimHex = trim || darken(main, light ? 0.06 : 0.1);
  const electronics = ['phone', 'tablet', 'laptop'].includes(type);
  return {
    main,
    trim,
    last,
    edge,
    detail,
    inner: dark ? '#050506' : darken(main, 0.45),
    ribC: trim || darken(main, 0.1),
    cord: trim || (dark ? lighten(main, 0.6) : darken(main, 0.25)),
    lace: dark ? lighten(main, 0.6) : light ? '#ffffff' : lighten(main, 0.45),
    pipe: trim || (dark ? '#f4f4f2' : light ? '#1f1f22' : lighten(main, 0.55)),
    zip: dark ? '#9a9a96' : darken(main, 0.45),
    metal: '#b9b9b5',
    button: dark ? '#3a3a3c' : darken(main, 0.3),
    gloss: dark ? 0.12 : 0.2,
    soleEdge: luminance(sole) > 0.6 ? '#b9b9b6' : darken(sole, 0.35),
    outsole: luminance(sole) > 0.6 ? '#d9d9d5' : darken(sole, 0.2),
    boSole: last && last !== main ? last : '#3a2f28',
    glass: main === DEFAULT_COLOUR ? '#d9b45a' : main,
    zipTape: dark ? '#2a2a2c' : darken(main, 0.25),
    tip: accent || (dark ? lighten(main, 0.6) : light ? '#1f2a44' : lighten(main, 0.55)),
    buttonC: dark ? '#3a3a3c' : light ? '#f4f2ec' : lighten(main, 0.25),
    lining: trim || (dark ? '#151517' : darken(main, 0.4)),
    collarC: dark ? lighten(main, 0.12) : darken(main, 0.15),
    sockliner: luminance(sole) > 0.6 ? '#ece9e2' : lighten(sole, 0.25),
    laceShade: dark ? lighten(main, 0.4) : light ? '#e2e2de' : lighten(main, 0.3),
    welt: last && last !== main ? darken(last, 0.15) : '#4a3a2e',
    boSoleHex: last && last !== main ? last : '#3a2f28',
    stripe: trim || (dark ? '#f4f4f2' : darken(main, 0.35)),
    trimHex,
    ribbon: trim || '#c0392b',
    strap: dark || main === DEFAULT_COLOUR ? '#222224' : main,
    strapC: trim || darken(main, 0.25),
    face: light ? '#1c1c1e' : '#f6f4ee',
    hands: light ? '#f6f4ee' : '#1c1c1e',
    lens: '#20262c',
    frame: main === DEFAULT_COLOUR ? '#1f1f22' : main,
    M: 'url(#m)',
    T: 'url(#t)',
    S: 'url(#s)',
    A: accent ? 'url(#a)' : dark ? lighten(main, 0.06) : darken(main, light ? 0.05 : 0.1),
    sideHex: accent || (dark ? lighten(main, 0.06) : darken(main, light ? 0.05 : 0.1)),
    defs:
      gradient('m', main) +
      gradient('t', trimHex) +
      gradient('s', sole) +
      (accent ? gradient('a', accent) : '') +
      '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f2ef"/><stop offset="0.5" stop-color="#b9b9b5"/><stop offset="1" stop-color="#e6e6e2"/></linearGradient>' +
      (electronics
        ? '<linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4a6b"/><stop offset="0.55" stop-color="#1c2233"/><stop offset="1" stop-color="#5a3f6b"/></linearGradient>'
        : '') +
      '<radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity="0.2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      textures(dark ? '#ffffff' : '#000000'),
  };
};

const cache = new Map();

// A data URL for the product's drawing.
export const productArt = (item = {}) => {
  const type = artType(item);
  const colours = coloursFor(item);
  const name = (item.name || '').toLowerCase();
  const opts = { hood: /hood|hoody/.test(name) };
  const brand = (item.brand || '').trim().slice(0, 28);
  const key = `${type}|${colours.main}|${colours.trim}|${colours.last}|${opts.hood}|${brand}`;
  if (cache.has(key)) return cache.get(key);

  const c = paletteFor(colours, type);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 300 400">' +
    `<defs>${c.defs}</defs>` +
    `<rect width="300" height="400" fill="${BACKGROUND}"/>` +
    drawings[type](c, opts) +
    (brand
      ? spotsFor(type, opts)
          .map((spot) => {
            const under = { body: colours.main, trim: c.trimHex, side: c.sideHex, label: '#f4f2ec' }[spot.on];
            return logoAt(spot, brand, contrast(under));
          })
          .join('')
      : '') +
    (brand
      ? `<text x="150" y="362" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" letter-spacing="2.5" fill="#6b6b6b" text-anchor="middle">${escapeXml(brand.toUpperCase())}</text>`
      : '') +
    '<text x="150" y="384" font-family="Inter, Arial, sans-serif" font-size="9" letter-spacing="2" fill="#a3a3a3" text-anchor="middle">ILLUSTRATION</text>' +
    '</svg>';
  const url = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  if (cache.size > 500) cache.clear();
  cache.set(key, url);
  return url;
};
