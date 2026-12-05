// Drawings shown in place of a photo: the product's type (hoodie, jeans,
// trainer, perfume…) in the product's own colour, with its brand name and an
// "Illustration" label. They are drawn here, so no photo is copied from
// anyone, and a real photo uploaded in Admin always replaces them.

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

// ---- Original drawings (300 x 400, product centred in the top 330) ----

const p = (d, fill, stroke, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" ${extra}/>`;
const oline = (d, stroke, width = 2.5, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

const OTEE = 'M112 72 L76 86 L36 132 L66 168 L92 150 L92 316 L208 316 L208 150 L234 168 L264 132 L224 86 L188 72 Q150 104 112 72 Z';
const OSWEAT = 'M110 74 L74 88 L44 246 L74 254 L94 160 L94 304 L206 304 L206 160 L226 254 L256 246 L226 88 L190 74 Q150 100 110 74 Z';

const oldDrawings = {
  tshirt: ({ main, trim, edge, detail }) =>
    p(OTEE, main, edge) +
    oline('M112 72 Q150 104 188 72', trim || detail, 6, 'stroke-opacity="0.6"') +
    oline('M66 168 L92 150 M234 168 L208 150', detail, 2, 'stroke-opacity="0.35"'),

  polo: ({ main, trim, edge, detail }) =>
    p(OTEE, main, edge) +
    p('M142 96 L158 96 L158 152 L142 152 Z', main, detail, 'stroke-opacity="0.5"') +
    [112, 128, 144].map((y) => `<circle cx="150" cy="${y}" r="2.6" fill="${detail}"/>`).join('') +
    p('M114 70 L150 96 L130 120 L102 82 Z', trim || main, edge) +
    p('M186 70 L150 96 L170 120 L198 82 Z', trim || main, edge) +
    oline('M66 168 L92 150 M234 168 L208 150', trim || detail, 4, 'stroke-opacity="0.5"'),

  sweatshirt: ({ main, trim, edge, detail }) => {
    const rib = trim || darken(main, 0.08);
    return (
      p(OSWEAT, main, edge) +
      p('M44 246 L74 254 L71 270 L40 262 Z', rib, edge) +
      p('M256 246 L226 254 L229 270 L260 262 Z', rib, edge) +
      p('M94 300 L206 300 L206 318 L94 318 Z', rib, edge) +
      oline('M110 74 Q150 100 190 74', trim || detail, 7, 'stroke-opacity="0.5"')
    );
  },

  'zip-sweat': (c) =>
    oldDrawings.sweatshirt(c) +
    oline('M150 92 L150 300', c.detail, 3) +
    `<rect x="146" y="98" width="8" height="14" rx="2" fill="${c.detail}"/>`,

  hoodie: ({ main, trim, edge, detail }) => {
    const rib = trim || darken(main, 0.08);
    return (
      p('M108 82 Q100 30 150 24 Q200 30 192 82 Z', main, edge) +
      p(OSWEAT, main, edge) +
      p('M120 80 Q150 40 180 80 Q150 100 120 80 Z', darken(main, 0.35), edge) +
      p('M44 246 L74 254 L71 270 L40 262 Z', rib, edge) +
      p('M256 246 L226 254 L229 270 L260 262 Z', rib, edge) +
      p('M94 300 L206 300 L206 318 L94 318 Z', rib, edge) +
      oline('M112 232 L188 232 L200 288 L100 288 Z', detail, 2.5, 'stroke-opacity="0.45"') +
      oline('M140 94 L137 150 M160 94 L163 150', trim || lighten(detail, 0.2), 3)
    );
  },

  'zip-hoodie': (c) =>
    oldDrawings.hoodie({ ...c, trim: c.trim }).replace(/<path d="M112 232[^>]*\/>/, '') +
    oline('M150 96 L150 300', c.detail, 3) +
    oline('M108 236 L140 236 M192 236 L160 236', c.detail, 2.5, 'stroke-opacity="0.45"'),

  trousers: ({ main, trim, edge, detail }) =>
    p('M92 82 L208 82 L218 330 L162 330 L150 150 L138 330 L82 330 Z', main, edge) +
    p('M92 64 L208 64 L208 84 L92 84 Z', trim || main, edge) +
    oline('M150 84 L150 132', detail, 2, 'stroke-opacity="0.45"'),

  joggers: ({ main, trim, edge, detail }) => {
    const rib = trim || darken(main, 0.08);
    return (
      p('M92 82 L208 82 L204 318 L164 318 L150 156 L136 318 L96 318 Z', main, edge) +
      p('M92 62 L208 62 L208 84 L92 84 Z', rib, edge) +
      p('M96 316 L136 316 L134 336 L98 336 Z', rib, edge) +
      p('M164 316 L204 316 L202 336 L166 336 Z', rib, edge) +
      oline('M142 84 L140 112 M158 84 L160 112', trim || detail, 2.5) +
      oline('M100 100 Q112 118 120 96 M200 100 Q188 118 180 96', detail, 2, 'stroke-opacity="0.4"')
    );
  },

  jeans: ({ main, edge }) => {
    const stitch = '#d7a447';
    return (
      p('M92 82 L208 82 L216 330 L162 330 L150 150 L138 330 L84 330 Z', main, edge) +
      p('M92 64 L208 64 L208 84 L92 84 Z', main, edge) +
      oline('M96 86 Q116 112 134 88 M204 86 Q184 112 166 88', stitch, 2, 'stroke-dasharray="4 3"') +
      oline('M150 84 L150 126 Q150 136 140 138', stitch, 2, 'stroke-dasharray="4 3"') +
      oline('M92 74 L208 74', stitch, 1.5, 'stroke-dasharray="4 3"') +
      [104, 128, 172, 196]
        .map((x) => `<rect x="${x - 3}" y="61" width="6" height="26" rx="1.5" fill="${main}" stroke="${edge}" stroke-width="2"/>`)
        .join('') +
      `<circle cx="150" cy="74" r="4" fill="${stitch}"/>`
    );
  },

  shorts: ({ main, trim, edge, detail }) =>
    p('M92 112 L208 112 L222 240 L160 246 L150 178 L140 246 L78 240 Z', main, edge) +
    p('M92 94 L208 94 L208 114 L92 114 Z', trim || darken(main, 0.08), edge) +
    oline('M142 114 L140 140 M158 114 L160 140', trim || detail, 2.5) +
    oline('M82 226 L140 232 M218 226 L160 232', detail, 2, 'stroke-opacity="0.35"'),

  // A "Hoodie & Sweatpant Set" shows a hoodie; other tracksuits a zip top.
  tracksuit: (c, opts = {}) =>
    `<g transform="translate(-14 52) scale(0.6)">${(opts.hood ? oldDrawings.hoodie : oldDrawings['zip-sweat'])(c)}</g>` +
    `<g transform="translate(120 74) scale(0.58)">${oldDrawings.joggers(c)}</g>`,

  trainer: ({ main, last, edge, detail }) => {
    const sole = last || '#f4f4f2';
    const soleEdge = luminance(sole) > 0.6 ? '#b9b9b6' : darken(sole, 0.35);
    const lace = luminance(main) < 0.22 ? lighten(main, 0.55) : lighten(main, 0.45);
    return (
      p('M48 262 Q44 238 72 230 L130 214 Q152 196 178 186 Q198 174 222 176 Q240 178 248 196 Q258 226 256 262 Z', main, edge) +
      p('M180 186 Q204 198 236 190 Q232 180 222 178 Q198 176 180 186 Z', darken(main, 0.45), edge) +
      p('M38 262 L262 262 Q272 262 272 272 L272 280 Q272 292 260 292 L56 292 Q34 292 36 274 Z', sole, soleEdge) +
      oline('M38 278 L272 278', soleEdge, 1.5) +
      oline('M50 262 Q58 244 86 238', detail, 2.5, 'stroke-opacity="0.45"') +
      oline('M104 252 Q160 230 236 242', detail, 2.5, 'stroke-opacity="0.4"') +
      [0, 1, 2, 3].map((i) => oline(`M${134 + i * 12} ${212 - i * 7} L${146 + i * 12} ${224 - i * 7}`, lace, 3)).join('') +
      oline('M244 196 Q256 214 255 236', detail, 2.5, 'stroke-opacity="0.5"')
    );
  },

  boot: ({ main, trim, edge, detail }, tall = false) => {
    const top = tall ? 40 : 96;
    const sole = trim || darken(main, 0.45);
    return (
      p(
        `M70 262 Q66 214 96 206 L128 200 L132 ${top + 8} Q132 ${top} 140 ${top} L208 ${top} Q216 ${top} 216 ${top + 8} L222 196 Q252 214 250 262 Z`,
        main,
        edge
      ) +
      p('M56 262 L262 262 L262 290 Q262 300 250 300 L64 300 Q52 300 52 288 Z', sole, darken(sole, 0.3)) +
      (tall
        ? ''
        : [0, 1, 2, 3, 4]
            .map((i) => oline(`M144 ${126 + i * 16} L204 ${126 + i * 16}`, lighten(detail, 0.15), 2.5, 'stroke-opacity="0.6"'))
            .join('')) +
      oline(`M214 ${top + 4} L230 ${top - 10}`, detail, 3)
    );
  },

  'tall-boot': (c) => oldDrawings.boot(c, true),

  'smart-shoe': ({ main, edge, detail }) =>
    p('M54 262 Q54 224 104 214 L176 204 Q232 198 250 230 Q260 246 254 262 Z', main, edge) +
    p('M48 262 L258 262 Q266 262 266 270 Q266 278 256 278 L58 278 Q46 278 46 270 Z', '#2b2420', '#1a1512') +
    p('M212 278 L252 278 L250 292 L214 292 Z', '#2b2420', '#1a1512') +
    oline('M192 214 Q214 224 240 228', detail, 2.5, 'stroke-opacity="0.55"') +
    oline('M96 232 Q120 222 150 220', detail, 2, 'stroke-opacity="0.35"'),

  heel: ({ main, edge }) =>
    p(
      'M58 270 Q60 246 92 240 Q130 236 166 248 Q196 234 214 206 L246 194 Q250 222 236 236 Q200 270 150 278 L64 278 Q56 278 58 270 Z',
      main,
      edge
    ) + p('M226 238 L240 236 L237 306 L230 306 Z', darken(main, 0.3), edge),

  slider: ({ main, trim, edge }) => {
    const bed = trim || darken(main, 0.25);
    return (
      p('M40 270 Q40 258 62 258 L246 258 Q268 258 268 270 Q268 284 246 284 L62 284 Q40 284 40 270 Z', bed, darken(bed, 0.3)) +
      p('M96 260 Q104 226 156 222 Q204 226 212 260 L196 260 Q190 240 156 238 Q116 240 112 260 Z', main, edge)
    );
  },

  bottle: ({ main, edge }) => {
    const glass = main === DEFAULT_COLOUR ? '#d8b35a' : main;
    return (
      `<rect x="88" y="150" width="124" height="170" rx="16" fill="${glass}" stroke="${darken(glass, 0.35)}" stroke-width="2.5"/>` +
      `<rect x="100" y="162" width="100" height="146" rx="10" fill="#ffffff" fill-opacity="0.18"/>` +
      `<rect x="132" y="126" width="36" height="26" fill="#d9d9d6" stroke="#8f8f8c" stroke-width="2"/>` +
      `<rect x="116" y="70" width="68" height="60" rx="8" fill="#2b2b2b" stroke="${edge}" stroke-width="2"/>` +
      `<rect x="114" y="212" width="72" height="50" rx="4" fill="#ffffff" fill-opacity="0.85"/>`
    );
  },

  headphones: ({ main, edge }) =>
    oline('M84 214 Q84 92 150 92 Q216 92 216 214', main, 16) +
    oline('M84 214 Q84 92 150 92 Q216 92 216 214', edge, 2, 'stroke-opacity="0.4"') +
    `<rect x="62" y="196" width="48" height="96" rx="20" fill="${main}" stroke="${edge}" stroke-width="2.5"/>` +
    `<rect x="190" y="196" width="48" height="96" rx="20" fill="${main}" stroke="${edge}" stroke-width="2.5"/>` +
    `<rect x="100" y="206" width="12" height="76" rx="6" fill="${darken(main, 0.3)}"/>` +
    `<rect x="188" y="206" width="12" height="76" rx="6" fill="${darken(main, 0.3)}"/>`,

  earbuds: ({ main, edge }) =>
    `<rect x="96" y="160" width="108" height="130" rx="44" fill="${main}" stroke="${edge}" stroke-width="2.5"/>` +
    oline('M98 200 L202 200', edge, 2, 'stroke-opacity="0.5"') +
    `<circle cx="150" cy="240" r="3" fill="#7fc97f"/>`,

  console: ({ main, edge }) =>
    `<rect x="112" y="66" width="76" height="266" rx="20" fill="${main}" stroke="${edge}" stroke-width="2.5"/>` +
    `<rect x="140" y="66" width="20" height="266" fill="${darken(main, 0.7)}"/>`,

  controller: ({ main, edge, detail }) =>
    p(
      'M70 200 Q80 160 120 166 L180 166 Q220 160 230 200 L248 262 Q254 294 226 298 Q204 300 192 272 L108 272 Q96 300 74 298 Q46 294 52 262 Z',
      main,
      edge
    ) +
    `<circle cx="114" cy="226" r="16" fill="${darken(main, 0.3)}"/><circle cx="186" cy="226" r="16" fill="${darken(main, 0.3)}"/>` +
    oline('M96 196 L112 196 M104 188 L104 204', detail, 3) +
    [
      [196, 190],
      [208, 202],
      [196, 214],
      [184, 202],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${detail}"/>`)
      .join(''),

  tag: ({ main, edge }) =>
    p('M96 110 L196 110 L236 160 L196 210 L96 210 Q84 210 84 198 L84 122 Q84 110 96 110 Z', main, edge) +
    `<circle cx="196" cy="160" r="9" fill="${BACKGROUND}" stroke="${edge}" stroke-width="2.5"/>`,
};

// ---- Drawing kit (300 x 400, product centred in the top 340) ----
// Fills use gradients defined per drawing: url(#m) main colour, url(#t) trim,
// url(#s) sole or second colour, url(#g) metal/glass, url(#sh) soft shadow.

const W = 1.6;
const shape = (d, fill, stroke, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${W}" stroke-linejoin="round" ${extra}/>`;
const line = (d, stroke, width = W, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const stitch = (d, stroke) => line(d, stroke, 1.1, 'stroke-dasharray="3 2.6" stroke-opacity="0.6"');
const fold = (d, stroke, opacity = 0.2) => line(d, stroke, 1.8, `stroke-opacity="${opacity}"`);
const dot = (cx, cy, r, fill, stroke = 'none', sw = 1) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const box = (x, y, w, h, rx, fill, stroke = 'none', sw = W, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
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

const collar = (c, from = 'M110 66 Q150 92 190 66') =>
  line(from, c.ribC, 7, 'stroke-opacity="0.95"') + line(from, c.edge, 1.2, 'stroke-opacity="0.5"');
const cuffs = (c) =>
  shape('M37 244 L66 251 L63 270 Q62 273 58 272 L36 266 Q32 265 33 261 Z', c.T, c.edge) +
  shape('M263 244 L234 251 L237 270 Q238 273 242 272 L264 266 Q268 265 267 261 Z', c.T, c.edge) +
  ribs(36, 66, 248, 270, 5, c.edge) +
  ribs(234, 264, 248, 270, 5, c.edge);
const hemBand = (c, y = 296, h = 24, x = 89, w = 122) => box(x, y, w, h, 4, c.T, c.edge) + ribs(x, x + w, y, y + h, 6, c.edge);
const sweatFolds = (c) =>
  fold('M60 172 Q70 176 78 170', c.edge) +
  fold('M240 172 Q230 176 222 170', c.edge) +
  fold('M118 120 Q126 200 116 280', c.edge, 0.14) +
  fold('M184 126 Q176 206 186 284', c.edge, 0.14);

const newDrawings = {
  tshirt: (c) =>
    lay(TEE) +
    shape(TEE, c.M, c.edge) +
    collar(c) +
    stitch('M34 146 L68 163', c.detail) +
    stitch('M266 146 L232 163', c.detail) +
    stitch('M91 308 L209 308', c.detail) +
    fold('M120 118 Q130 200 118 292', c.edge, 0.13) +
    fold('M182 126 Q174 210 186 298', c.edge, 0.13) +
    fold('M88 150 Q100 146 108 152', c.edge, 0.16),

  polo: (c) =>
    lay(TEE) +
    shape(TEE, c.M, c.edge) +
    shape('M28 150 L64 168 L67 160 L32 142 Z', c.T, c.edge) +
    shape('M272 150 L236 168 L233 160 L268 142 Z', c.T, c.edge) +
    box(142, 90, 16, 60, 3, c.M, c.edge, 1.2) +
    [104, 120, 136].map((y) => dot(150, y, 3, c.detail, c.edge, 0.8)).join('') +
    shape('M112 64 L150 92 L136 116 L102 80 Z', c.T, c.edge) +
    shape('M188 64 L150 92 L164 116 L198 80 Z', c.T, c.edge) +
    stitch('M91 308 L209 308', c.detail) +
    fold('M122 130 Q130 210 120 292', c.edge, 0.13) +
    fold('M180 136 Q172 214 184 298', c.edge, 0.13),

  shirt: (c) =>
    lay(SWEAT) +
    shape(SWEAT, c.M, c.edge) +
    shape('M37 244 L66 251 L63 268 L35 262 Z', c.M, c.edge) +
    shape('M263 244 L234 251 L237 268 L265 262 Z', c.M, c.edge) +
    line('M150 92 L150 298', c.edge, 1.2, 'stroke-opacity="0.5"') +
    stitch('M144 96 L144 296', c.detail) +
    [116, 146, 176, 206, 236, 266].map((y) => dot(150, y, 3, '#f4f2ec', c.edge, 0.8)).join('') +
    shape('M110 66 L150 94 L134 118 L100 80 Z', c.M, c.edge) +
    shape('M190 66 L150 94 L166 118 L200 80 Z', c.M, c.edge) +
    shape('M164 132 L192 132 L192 166 L178 172 L164 166 Z', c.M, c.edge, 'fill-opacity="0.9"') +
    sweatFolds(c),

  sweatshirt: (c) => lay(SWEAT) + shape(SWEAT, c.M, c.edge) + cuffs(c) + hemBand(c) + collar(c, 'M110 68 Q150 94 190 68') + sweatFolds(c),

  'zip-sweat': (c) =>
    newDrawings.sweatshirt(c) +
    shape('M128 66 L172 66 L176 84 Q150 96 124 84 Z', c.T, c.edge) +
    line('M150 92 L150 298', c.zip, 3.2, 'stroke-dasharray="1.6 1.4"') +
    box(146, 98, 8, 16, 2, c.metal, c.edge, 0.8),

  hoodie: (c) =>
    lay(SWEAT) +
    shape('M104 86 Q94 22 150 16 Q206 22 196 86 Z', c.M, c.edge) +
    shape(SWEAT, c.M, c.edge) +
    shape('M117 84 Q118 34 150 32 Q182 34 183 84 Q150 104 117 84 Z', c.inner, c.edge) +
    line('M117 84 Q150 104 183 84', c.ribC, 5) +
    cuffs(c) +
    hemBand(c) +
    shape('M106 220 L194 220 L210 286 L90 286 Z', c.M, c.edge, 'fill-opacity="0.96"') +
    stitch('M110 225 L190 225 M96 281 L204 281', c.detail) +
    fold('M106 220 Q100 252 92 286', c.edge, 0.3) +
    fold('M194 220 Q200 252 208 286', c.edge, 0.3) +
    line('M140 96 L137 156', c.cord, 2.6) +
    line('M160 96 L163 156', c.cord, 2.6) +
    box(134, 154, 6, 12, 2, c.metal) +
    box(160, 154, 6, 12, 2, c.metal) +
    sweatFolds(c),

  'zip-hoodie': (c) =>
    lay(SWEAT) +
    shape('M104 86 Q94 22 150 16 Q206 22 196 86 Z', c.M, c.edge) +
    shape(SWEAT, c.M, c.edge) +
    shape('M117 84 Q118 34 150 32 Q182 34 183 84 Q150 104 117 84 Z', c.inner, c.edge) +
    line('M117 84 Q150 104 183 84', c.ribC, 5) +
    cuffs(c) +
    hemBand(c) +
    line('M150 98 L150 298', c.zip, 3.2, 'stroke-dasharray="1.6 1.4"') +
    box(146, 104, 8, 16, 2, c.metal, c.edge, 0.8) +
    line('M104 236 Q118 250 134 252 M196 236 Q182 250 166 252', c.edge, 1.6, 'stroke-opacity="0.45"') +
    line('M140 98 L137 156', c.cord, 2.6) +
    line('M160 98 L163 156', c.cord, 2.6) +
    box(134, 154, 6, 12, 2, c.metal) +
    box(160, 154, 6, 12, 2, c.metal) +
    sweatFolds(c),

  'track-jacket': (c) =>
    lay(SWEAT) +
    shape(SWEAT, c.M, c.edge) +
    line('M74 84 L46 246 M226 84 L254 246', c.pipe, 5) +
    cuffs(c) +
    hemBand(c) +
    shape('M118 56 L182 56 L190 80 Q150 96 110 80 Z', c.T, c.edge) +
    line('M150 92 L150 298', c.zip, 3.2, 'stroke-dasharray="1.6 1.4"') +
    box(146, 96, 8, 16, 2, c.metal, c.edge, 0.8) +
    line('M104 232 L130 246 M196 232 L170 246', c.zip, 2.4, 'stroke-dasharray="1.4 1.2"') +
    sweatFolds(c),

  jacket: (c) =>
    lay(JACKET) +
    shape(JACKET, c.M, c.edge) +
    shape('M36 250 L64 256 L62 270 L34 264 Z', c.T, c.edge) +
    shape('M264 250 L236 256 L238 270 L266 264 Z', c.T, c.edge) +
    box(87, 296, 126, 18, 4, c.T, c.edge) +
    shape('M110 48 L190 48 L196 74 Q150 90 104 74 Z', c.T, c.edge) +
    line('M150 86 L150 312', c.zip, 3.2, 'stroke-dasharray="1.6 1.4"') +
    box(146, 92, 8, 16, 2, c.metal, c.edge, 0.8) +
    shape('M102 214 L134 214 L134 226 L102 226 Z', c.M, c.edge) +
    shape('M166 214 L198 214 L198 226 L166 226 Z', c.M, c.edge) +
    sheen('M100 90 Q120 82 136 86 L120 200 Q104 196 96 186 Z', c.gloss) +
    fold('M60 178 Q70 182 78 176', c.edge) +
    fold('M240 178 Q230 182 222 176', c.edge),

  puffer: (c) => {
    const baffles = [126, 160, 194, 228, 262];
    return (
      lay(JACKET) +
      shape(JACKET, c.M, c.edge) +
      baffles.map((y) => sheen(`M90 ${y - 30} Q150 ${y - 20} 210 ${y - 30} L210 ${y - 16} Q150 ${y - 6} 90 ${y - 16} Z`, 0.12)).join('') +
      baffles.map((y) => line(`M88 ${y} Q150 ${y + 12} 212 ${y}`, c.edge, 1.4, 'stroke-opacity="0.45"')).join('') +
      [140, 180, 220]
        .map((y) => line(`M${66 - (y - 140) / 5} ${y} L${84 - (y - 140) / 9} ${y + 6}`, c.edge, 1.4, 'stroke-opacity="0.4"'))
        .join('') +
      [140, 180, 220]
        .map((y) => line(`M${234 + (y - 140) / 5} ${y} L${216 + (y - 140) / 9} ${y + 6}`, c.edge, 1.4, 'stroke-opacity="0.4"'))
        .join('') +
      shape('M106 34 L194 34 L198 74 Q150 92 102 74 Z', c.M, c.edge) +
      line('M104 56 Q150 68 196 56', c.edge, 1.4, 'stroke-opacity="0.45"') +
      line('M150 40 L150 312', c.zip, 3.2, 'stroke-dasharray="1.6 1.4"') +
      box(146, 44, 8, 16, 2, c.metal, c.edge, 0.8) +
      shape('M36 250 L64 256 L62 270 L34 264 Z', c.inner, c.edge) +
      shape('M264 250 L236 256 L238 270 L266 264 Z', c.inner, c.edge)
    );
  },

  gilet: (c) => {
    const body = 'M108 64 L84 74 Q78 120 92 150 L88 304 Q88 312 96 312 L204 312 Q212 312 212 304 L208 150 Q222 120 216 74 L192 64 Z';
    return (
      lay(body) +
      shape(body, c.M, c.edge) +
      [126, 160, 194, 228, 262].map((y) => line(`M90 ${y} Q150 ${y + 12} 210 ${y}`, c.edge, 1.4, 'stroke-opacity="0.45"')).join('') +
      [126, 160, 194, 228]
        .map((y) => sheen(`M92 ${y + 4} Q150 ${y + 14} 208 ${y + 4} L208 ${y + 16} Q150 ${y + 26} 92 ${y + 16} Z`, 0.11))
        .join('') +
      shape('M108 38 L192 38 L196 74 Q150 90 104 74 Z', c.M, c.edge) +
      line('M150 44 L150 312', c.zip, 3.2, 'stroke-dasharray="1.6 1.4"') +
      box(146, 48, 8, 16, 2, c.metal, c.edge, 0.8)
    );
  },

  coat: (c) => {
    const body =
      'M108 60 L76 72 Q60 80 55 96 L34 252 Q33 261 41 263 L63 268 Q71 270 72 261 L88 160 L86 330 Q86 336 92 336 L208 336 Q214 336 214 330 L212 160 L228 261 Q229 270 237 268 L259 263 Q267 261 266 252 L245 96 Q240 80 224 72 L192 60 Z';
    return (
      lay(body) +
      shape(body, c.M, c.edge) +
      shape('M108 60 L138 150 L150 196 L132 214 L116 120 L96 92 Q100 70 108 60 Z', c.M, c.edge) +
      shape('M192 60 L162 150 L150 196 L168 214 L184 120 L204 92 Q200 70 192 60 Z', c.M, c.edge) +
      line('M150 196 L150 336', c.edge, 1.3, 'stroke-opacity="0.5"') +
      [226, 262, 298].map((y) => dot(162, y, 4, c.button, c.edge, 0.8)).join('') +
      line('M100 254 L128 250 M200 254 L172 250', c.edge, 1.6, 'stroke-opacity="0.5"') +
      fold('M60 178 Q70 182 78 176', c.edge) +
      fold('M240 178 Q230 182 222 176', c.edge) +
      fold('M120 230 Q114 290 120 330', c.edge, 0.14)
    );
  },

  trousers: (c) =>
    lay(TROUSERS) +
    shape(TROUSERS, c.M, c.edge) +
    box(92, 62, 116, 24, 3, c.M, c.edge) +
    [106, 132, 168, 194].map((x) => box(x - 3, 59, 6, 28, 1.5, c.M, c.edge, 1.2)).join('') +
    dot(150, 74, 3.4, c.button, c.edge, 0.8) +
    line('M150 86 L150 128', c.edge, 1.3, 'stroke-opacity="0.5"') +
    line('M96 90 Q114 110 128 88 M204 90 Q186 110 172 88', c.edge, 1.4, 'stroke-opacity="0.45"') +
    fold('M114 150 L110 320', c.edge, 0.18) +
    fold('M186 150 L190 320', c.edge, 0.18),

  leggings: (c) => {
    const legs = 'M100 86 L200 86 Q206 200 194 326 L164 326 Q160 230 150 156 Q140 230 136 326 L106 326 Q94 200 100 86 Z';
    return (
      lay(legs) +
      shape(legs, c.M, c.edge) +
      box(98, 54, 104, 34, 6, c.T, c.edge) +
      sheen('M108 96 Q116 92 122 96 L114 300 Q108 300 106 296 Z', c.gloss) +
      stitch('M150 92 L150 150', c.detail) +
      fold('M120 200 Q126 204 132 200', c.edge) +
      fold('M168 200 Q174 204 180 200', c.edge)
    );
  },

  joggers: (c) =>
    lay(JOGGERS) +
    shape(JOGGERS, c.M, c.edge) +
    box(93, 60, 114, 26, 5, c.T, c.edge) +
    ribs(93, 207, 60, 86, 6, c.edge) +
    shape('M99 310 L137 310 L136 334 Q136 338 132 338 L103 338 Q99 338 99 334 Z', c.T, c.edge) +
    shape('M163 310 L201 310 L201 334 Q201 338 197 338 L168 338 Q164 338 164 334 Z', c.T, c.edge) +
    ribs(99, 137, 310, 338, 5, c.edge) +
    ribs(163, 201, 310, 338, 5, c.edge) +
    line('M142 86 Q138 104 136 122 M158 86 Q162 104 164 122', c.cord, 2.6) +
    box(133, 120, 6, 11, 2, c.metal) +
    box(161, 120, 6, 11, 2, c.metal) +
    line('M100 96 Q110 122 120 98 M200 96 Q190 122 180 98', c.edge, 1.4, 'stroke-opacity="0.45"') +
    fold('M108 206 Q118 212 128 206', c.edge) +
    fold('M172 206 Q182 212 192 206', c.edge) +
    fold('M104 290 Q118 296 132 290', c.edge, 0.16) +
    fold('M168 290 Q182 296 196 290', c.edge, 0.16),

  jeans: (c) => {
    const thread = '#d39a3a';
    return (
      lay(TROUSERS) +
      shape(TROUSERS, c.M, c.edge) +
      sheen('M100 96 Q120 100 130 140 L124 260 Q110 250 98 236 Z', 0.12) +
      sheen('M200 96 Q180 100 170 140 L176 260 Q190 250 202 236 Z', 0.1) +
      box(92, 62, 116, 24, 3, c.M, c.edge) +
      stitch('M94 66 L206 66 M94 82 L206 82', thread) +
      [102, 124, 150, 176, 198].map((x) => box(x - 3, 58, 6, 30, 1.5, c.M, c.edge, 1.2)).join('') +
      dot(150, 74, 4, '#b98a4a', '#7a5a2a', 1) +
      stitch('M156 86 L156 128 Q156 138 146 140', thread) +
      stitch('M96 88 Q116 114 132 88', thread) +
      stitch('M204 88 Q184 114 168 88', thread) +
      stitch('M176 92 L192 92 L191 106 L177 106', thread) +
      stitch('M90 314 L135 314 M165 314 L210 314', thread) +
      line('M138 150 Q142 162 132 170 M162 150 Q158 162 168 170', '#ffffff', 1.4, 'stroke-opacity="0.22"')
    );
  },

  skirt: (c) => {
    const s = 'M106 96 L194 96 L232 290 Q150 306 68 290 Z';
    return (
      lay(s) +
      shape(s, c.M, c.edge) +
      box(104, 78, 92, 20, 3, c.T, c.edge) +
      fold('M126 110 L108 292', c.edge, 0.2) +
      fold('M150 110 L150 298', c.edge, 0.16) +
      fold('M174 110 L192 292', c.edge, 0.2)
    );
  },

  shorts: (c) =>
    lay(SHORTS_PATH) +
    shape(SHORTS_PATH, c.M, c.edge) +
    box(90, 92, 120, 22, 5, c.T, c.edge) +
    ribs(90, 210, 92, 114, 6, c.edge) +
    line('M143 114 Q139 128 137 142 M157 114 Q161 128 163 142', c.cord, 2.6) +
    box(134, 140, 6, 11, 2, c.metal) +
    box(160, 140, 6, 11, 2, c.metal) +
    line('M96 122 Q106 146 116 124 M204 122 Q194 146 184 124', c.edge, 1.4, 'stroke-opacity="0.45"') +
    stitch('M82 230 L140 236 M218 230 L160 236', c.detail) +
    fold('M110 170 Q114 200 108 226', c.edge, 0.14) +
    fold('M190 170 Q186 200 192 226', c.edge, 0.14),

  tracksuit: (c, opts) =>
    `<g transform="translate(-16 58) scale(0.6)">${(opts.hood ? newDrawings.hoodie : newDrawings['track-jacket'])(c, opts)}</g>` +
    `<g transform="translate(118 80) scale(0.58)">${newDrawings.joggers(c, opts)}</g>`,

  'sports-bra': (c) => {
    const bra = 'M96 120 Q104 80 118 66 L132 66 Q132 104 150 112 Q168 104 168 66 L182 66 Q196 80 204 120 L210 210 Q150 226 90 210 Z';
    return (
      lay(bra) +
      shape(bra, c.M, c.edge) +
      box(88, 196, 124, 26, 6, c.T, c.edge) +
      ribs(88, 212, 196, 222, 7, c.edge) +
      fold('M118 140 Q150 164 182 140', c.edge, 0.3) +
      stitch('M136 70 Q136 106 150 116 Q164 106 164 70', c.detail) +
      stitch('M100 120 Q106 86 120 70 M200 120 Q194 86 180 70', c.detail) +
      sheen('M104 122 Q108 98 116 86 L122 90 Q114 110 112 130 Z', c.gloss)
    );
  },

  // ---- Footwear (toe on the left) ----
  trainer: (c) => {
    const upper = 'M44 258 Q40 236 64 228 L116 214 Q136 205 152 194 Q172 181 198 178 L226 176 Q246 176 254 192 Q262 214 262 258 Z';
    return (
      ground(154, 298, 128) +
      shape(upper, c.M, c.edge) +
      shape('M44 258 Q40 236 64 228 L94 222 Q86 240 92 258 Z', c.A, c.edge) +
      shape('M104 258 Q134 236 190 226 Q226 220 254 226 L262 258 Z', c.A, c.edge, 'fill-opacity="0.9"') +
      shape('M228 177 Q248 178 255 194 Q262 214 262 258 L234 258 Q240 222 226 190 Z', c.A, c.edge) +
      shape('M112 217 Q140 204 168 188 L188 182 L192 196 Q160 207 126 232 Z', c.A, c.edge) +
      shape('M176 186 Q176 166 196 163 Q210 164 207 182 Z', c.M, c.edge) +
      shape('M192 182 Q212 172 234 176 Q248 178 252 190 Q228 184 206 192 Z', c.inner, c.edge) +
      [0, 1, 2, 3, 4].map((i) => dot(124 + i * 14, 222 - i * 8, 2.2, c.inner)).join('') +
      [0, 1, 2, 3].map((i) => line(`M${122 + i * 14} ${215 - i * 8} L${138 + i * 14} ${223 - i * 8}`, c.lace, 3)).join('') +
      stitch('M94 224 Q88 240 94 256', c.detail) +
      stitch('M108 254 Q136 236 190 230 Q226 224 252 230', c.detail) +
      stitch('M232 180 Q244 210 238 256', c.detail) +
      box(242, 178, 10, 16, 3, c.T, c.edge, 1.2) +
      shape('M40 256 L262 256 Q270 256 270 264 L270 280 Q270 286 264 286 L52 286 Q36 286 34 272 Q33 262 40 256 Z', c.S, c.soleEdge) +
      line('M38 271 L268 271', c.soleEdge, 1.2, 'stroke-opacity="0.6"') +
      shape('M50 285 L264 285 Q270 285 270 289 Q270 294 262 294 L58 294 Q44 294 42 289 Z', c.outsole, c.soleEdge) +
      sheen('M62 232 Q80 226 98 224 L92 236 Q76 238 64 244 Z', 0.16)
    );
  },

  boot: (c, opts, tall = false) => {
    const top = tall ? 40 : 98;
    const body = `M70 262 Q66 214 96 206 L128 200 L132 ${top + 8} Q132 ${top} 140 ${top} L208 ${top} Q216 ${top} 216 ${top + 8} L222 196 Q252 214 250 262 Z`;
    return (
      ground(158, 304, 112) +
      shape(body, c.M, c.edge) +
      sheen(`M138 ${top + 10} L150 ${top + 10} L146 196 L134 198 Z`, 0.12) +
      (tall
        ? stitch(`M208 ${top + 10} L214 194`, c.detail)
        : [0, 1, 2, 3, 4].map((i) => line(`M146 ${128 + i * 16} L202 ${128 + i * 16}`, c.lace, 3)).join('') +
          [0, 1, 2, 3, 4].map((i) => dot(144, 128 + i * 16, 2.4, c.metal) + dot(204, 128 + i * 16, 2.4, c.metal)).join('')) +
      stitch('M76 252 Q76 220 100 214 L130 208', c.detail) +
      shape('M56 262 L262 262 L262 290 Q262 300 250 300 L64 300 Q52 300 52 288 Z', c.boSole, c.soleEdge) +
      [70, 96, 122, 148, 174, 200, 226].map((x) => line(`M${x} 292 L${x + 10} 292`, c.soleEdge, 2, 'stroke-opacity="0.5"')).join('') +
      line(`M214 ${top + 4} L232 ${top - 10}`, c.detail, 3)
    );
  },

  'tall-boot': (c, opts) => newDrawings.boot(c, opts, true),

  'smart-shoe': (c) =>
    ground(156, 296, 118) +
    shape('M50 262 Q48 236 74 226 L132 210 Q150 200 172 198 L226 196 Q250 198 254 222 Q258 242 256 262 Z', c.M, c.edge) +
    shape('M168 200 Q196 186 228 192 Q246 196 250 212 Q222 204 196 210 Q180 212 168 200 Z', c.inner, c.edge) +
    shape('M112 214 Q140 200 170 202 Q176 214 170 222 Q140 222 118 232 Z', c.A, c.edge) +
    box(134, 212, 22, 8, 3, c.inner, 'none', 0, 'fill-opacity="0.85"') +
    stitch('M70 244 Q84 224 120 216', c.detail) +
    stitch('M170 222 Q210 214 252 222', c.detail) +
    sheen('M66 238 Q86 226 112 220 L108 230 Q86 234 72 246 Z', c.gloss) +
    shape('M44 262 L260 262 Q268 262 268 270 Q268 278 258 278 L56 278 Q42 278 42 270 Z', '#2b2420', '#1a1512') +
    shape('M214 278 L256 278 L254 294 L216 294 Z', '#3a2f28', '#1a1512') +
    line('M216 286 L254 286', '#1a1512', 1, 'stroke-opacity="0.6"'),

  heel: (c) =>
    ground(150, 312, 100, 6) +
    shape(
      'M58 270 Q60 246 92 240 Q130 236 166 248 Q196 234 214 206 L246 194 Q250 222 236 236 Q200 270 150 278 L64 278 Q56 278 58 270 Z',
      c.M,
      c.edge
    ) +
    sheen('M74 252 Q100 242 132 244 L128 252 Q100 252 80 260 Z', c.gloss) +
    shape('M110 246 Q150 230 196 238', 'none', c.edge, 'stroke-opacity="0.35"') +
    shape('M226 238 L240 236 L237 306 L230 306 Z', c.S, c.edge) +
    box(228, 302, 11, 6, 1.5, '#2b2420'),

  slider: (c) => {
    const bed = c.trim ? c.T : c.S;
    return (
      ground(154, 292, 124) +
      shape('M40 270 Q40 258 62 258 L246 258 Q268 258 268 270 Q268 284 246 284 L62 284 Q40 284 40 270 Z', bed, c.soleEdge) +
      line('M44 276 L264 276', c.soleEdge, 1.1, 'stroke-opacity="0.5"') +
      shape('M92 262 Q100 222 156 216 Q210 222 218 262 L198 262 Q192 238 156 234 Q118 238 112 262 Z', c.M, c.edge) +
      sheen('M104 250 Q112 228 150 224 L150 232 Q120 236 112 254 Z', c.gloss) +
      stitch('M108 254 Q116 230 156 226 Q196 230 204 254', c.detail)
    );
  },

  // ---- Fragrance ----
  bottle: (c) => {
    const glass = c.glass;
    return (
      ground(150, 326, 76, 7) +
      box(86, 150, 128, 172, 18, glass, darken(glass, 0.35), 2) +
      box(96, 182, 108, 130, 12, darken(glass, 0.12), 'none', 0, 'fill-opacity="0.55"') +
      sheen('M96 160 L114 160 L108 312 L96 312 Z', 0.28) +
      sheen('M188 160 L196 160 L196 312 L190 312 Z', 0.16) +
      box(118, 214, 64, 44, 4, '#ffffff', 'none', 0, 'fill-opacity="0.82"') +
      line('M130 230 L170 230 M136 242 L164 242', '#9a9a9a', 1.6) +
      box(130, 126, 40, 26, 3, 'url(#g)', '#8f8f8c', 1.4) +
      box(116, 66, 68, 62, 10, '#232325', '#111', 1.6) +
      sheen('M122 72 L132 72 L130 122 L122 122 Z', 0.16)
    );
  },

  can: (c) =>
    ground(150, 328, 52, 6) +
    box(110, 112, 80, 214, 14, c.M, c.edge) +
    sheen('M118 118 L132 118 L132 320 L118 320 Z', 0.26) +
    box(110, 196, 80, 64, 0, c.T, c.edge, 1.2) +
    box(122, 90, 56, 26, 6, 'url(#g)', '#8f8f8c', 1.4) +
    box(136, 72, 28, 20, 4, '#2b2b2b'),

  giftbox: (c) =>
    ground(150, 318, 110, 8) +
    box(56, 170, 188, 144, 6, c.M, c.edge) +
    box(48, 144, 204, 34, 6, c.M, c.edge) +
    box(140, 144, 20, 170, 0, c.ribbon, darken(c.ribbon, 0.3), 1.2) +
    shape('M150 144 Q118 100 104 120 Q96 138 150 144 Z', c.ribbon, darken(c.ribbon, 0.3)) +
    shape('M150 144 Q182 100 196 120 Q204 138 150 144 Z', c.ribbon, darken(c.ribbon, 0.3)) +
    sheen('M62 180 L80 180 L80 308 L62 308 Z', 0.14),

  // ---- Accessories and bags ----
  cap: (c) =>
    ground(150, 266, 118, 7) +
    shape('M70 220 Q66 128 150 120 Q234 128 230 220 Z', c.M, c.edge) +
    line('M150 120 L150 220 M110 128 Q100 170 102 220 M190 128 Q200 170 198 220', c.edge, 1.4, 'stroke-opacity="0.4"') +
    dot(150, 120, 6, c.M, c.edge) +
    shape('M60 220 Q150 206 266 226 Q262 252 228 256 Q150 236 66 238 Q52 236 60 220 Z', c.T, c.edge) +
    sheen('M92 150 Q110 132 132 128 L126 140 Q108 146 98 162 Z', 0.16),

  beanie: (c) =>
    ground(150, 290, 96, 7) +
    shape('M76 230 Q70 120 150 108 Q230 120 224 230 Z', c.M, c.edge) +
    ribs(76, 224, 120, 228, 8, c.edge) +
    box(70, 222, 160, 52, 10, c.T, c.edge) +
    ribs(70, 230, 224, 272, 7, c.edge),

  watch: (c) =>
    ground(150, 330, 50, 6) +
    box(122, 40, 56, 92, 10, c.strap, c.edge) +
    box(122, 268, 56, 64, 10, c.strap, c.edge) +
    dot(150, 200, 70, 'url(#g)', '#7d7d7a', 2) +
    dot(150, 200, 60, c.face, '#5a5a58', 1.4) +
    [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
      .map((a) => {
        const r = (a * Math.PI) / 180;
        return line(
          `M${150 + 52 * Math.sin(r)} ${200 - 52 * Math.cos(r)} L${150 + 58 * Math.sin(r)} ${200 - 58 * Math.cos(r)}`,
          c.hands,
          2
        );
      })
      .join('') +
    line('M150 200 L150 160 M150 200 L178 214', c.hands, 3) +
    box(218, 192, 12, 16, 3, 'url(#g)', '#7d7d7a', 1.2) +
    sheen('M106 170 Q120 144 150 140 L148 150 Q124 154 114 176 Z', 0.3),

  smartwatch: (c) =>
    ground(150, 334, 52, 6) +
    box(118, 30, 64, 100, 14, c.strap, c.edge) +
    box(118, 270, 64, 66, 14, c.strap, c.edge) +
    box(94, 120, 112, 156, 30, 'url(#g)', '#6f6f6c', 2) +
    box(104, 130, 92, 136, 22, '#0d0d0f') +
    line('M126 182 L174 182 M126 200 L164 200 M126 218 L150 218', '#7fd1a6', 3) +
    dot(150, 158, 8, 'none', '#ff5a6a', 3) +
    box(206, 168, 8, 28, 3, 'url(#g)', '#6f6f6c', 1.2) +
    sheen('M108 136 L124 136 L112 260 L108 260 Z', 0.16),

  belt: (c) =>
    ground(150, 262, 120, 6) +
    shape('M36 214 L212 214 L212 246 L36 246 Q28 230 36 214 Z', c.M, c.edge) +
    stitch('M40 220 L208 220 M40 240 L208 240', c.detail) +
    [80, 110, 140].map((x) => dot(x, 230, 3, c.inner)).join('') +
    box(206, 202, 58, 56, 8, 'none', 'url(#g)', 7) +
    box(206, 202, 58, 56, 8, 'none', '#8f8f8c', 1) +
    line('M212 230 L250 230', '#8f8f8c', 4),

  wallet: (c) =>
    ground(150, 290, 100, 7) +
    box(62, 136, 176, 140, 12, c.M, c.edge) +
    shape('M62 160 L238 160 L238 220 Q150 236 62 220 Z', c.T, c.edge, 'fill-opacity="0.9"') +
    stitch('M70 144 L230 144 L230 268 L70 268 Z', c.detail) +
    dot(150, 224, 6, 'url(#g)', '#8f8f8c', 1) +
    sheen('M70 148 L96 148 L90 260 L70 260 Z', 0.12),

  sunglasses: (c) =>
    ground(150, 262, 110, 6) +
    `<path d="M44 174 Q46 158 66 156 L130 156 Q146 158 144 176 L138 214 Q134 240 106 240 L80 240 Q52 240 48 212 Z" fill="${c.lens}" stroke="${c.frame}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M256 174 Q254 158 234 156 L170 156 Q154 158 156 176 L162 214 Q166 240 194 240 L220 240 Q248 240 252 212 Z" fill="${c.lens}" stroke="${c.frame}" stroke-width="5" stroke-linejoin="round"/>` +
    line('M144 172 Q150 162 156 172', c.frame, 5) +
    line('M44 168 L22 160 M256 168 L278 160', c.frame, 5) +
    sheen('M60 168 L82 166 L66 222 L56 214 Z', 0.22) +
    sheen('M172 168 L194 166 L178 222 L168 214 Z', 0.22),

  scarf: (c) =>
    ground(150, 326, 76, 6) +
    shape('M92 70 Q150 50 208 70 L196 120 Q150 104 104 120 Z', c.M, c.edge) +
    shape('M110 112 L150 116 L144 312 L104 312 Z', c.M, c.edge) +
    shape('M150 116 L194 112 L198 300 L156 300 Z', c.T, c.edge, 'fill-opacity="0.95"') +
    [108, 116, 124, 132, 140].map((x) => line(`M${x} 312 L${x} 328`, c.edge, 1.6, 'stroke-opacity="0.6"')).join('') +
    [160, 168, 176, 184, 192].map((x) => line(`M${x} 300 L${x} 316`, c.edge, 1.6, 'stroke-opacity="0.6"')).join(''),

  socks: (c) => {
    const sock = 'M110 60 L170 60 L170 226 Q170 238 180 246 L218 274 Q236 288 222 304 Q210 316 192 306 L132 266 Q110 252 110 226 Z';
    return (
      lay(sock) +
      shape(sock, c.M, c.edge) +
      box(110, 60, 60, 40, 4, c.T, c.edge) +
      ribs(110, 170, 62, 98, 6, c.edge) +
      shape('M196 262 L218 274 Q236 288 222 304 Q210 316 192 306 L180 298 Q206 290 196 262 Z', c.T, c.edge) +
      shape('M110 226 Q110 252 132 266 L142 272 Q124 248 132 226 Z', c.T, c.edge)
    );
  },

  backpack: (c) =>
    ground(150, 330, 92, 8) +
    line('M120 74 Q120 40 150 40 Q180 40 180 74', c.edge, 6) +
    box(76, 70, 148, 252, 40, c.M, c.edge) +
    line('M90 120 Q150 92 210 120', c.zip, 3, 'stroke-dasharray="1.6 1.4"') +
    box(96, 196, 108, 106, 22, c.T, c.edge) +
    line('M104 214 L196 214', c.zip, 3, 'stroke-dasharray="1.6 1.4"') +
    box(176, 208, 8, 18, 3, c.metal) +
    sheen('M86 90 L104 82 L100 300 L86 290 Z', 0.12),

  crossbody: (c) =>
    ground(150, 298, 96, 7) +
    line('M70 200 Q60 60 150 52 Q240 60 230 200', c.strapC, 6) +
    shape('M66 196 Q66 176 88 174 L212 174 Q234 176 234 196 L230 272 Q228 288 210 288 L90 288 Q72 288 70 272 Z', c.M, c.edge) +
    line('M74 190 Q150 182 226 190', c.zip, 3, 'stroke-dasharray="1.6 1.4"') +
    box(206, 182, 8, 18, 3, c.metal) +
    stitch('M78 200 L82 276 L218 276 L222 200', c.detail) +
    sheen('M78 198 L98 196 L96 276 L82 276 Z', 0.12),

  holdall: (c) =>
    ground(150, 316, 128, 8) +
    line('M110 150 Q110 100 150 100 Q190 100 190 150', c.strapC, 7) +
    shape('M40 190 Q40 150 80 150 L220 150 Q260 150 260 190 L256 288 Q254 304 236 304 L64 304 Q46 304 44 288 Z', c.M, c.edge) +
    line('M56 164 Q150 152 244 164', c.zip, 3, 'stroke-dasharray="1.6 1.4"') +
    shape('M40 200 Q30 240 44 288 L60 288 Q50 244 58 200 Z', c.T, c.edge) +
    shape('M260 200 Q270 240 256 288 L240 288 Q250 244 242 200 Z', c.T, c.edge) +
    sheen('M64 168 L220 168 L216 184 L66 184 Z', 0.1),

  tote: (c) =>
    ground(150, 322, 100, 8) +
    line('M108 140 Q108 70 130 70 Q150 70 150 140 M150 140 Q150 70 170 70 Q192 70 192 140', c.strapC, 6) +
    shape('M60 140 L240 140 L222 316 L78 316 Z', c.M, c.edge) +
    stitch('M66 150 L234 150', c.detail) +
    sheen('M70 150 L94 150 L90 306 L82 306 Z', 0.12),

  handbag: (c) =>
    ground(150, 306, 108, 8) +
    line('M104 156 Q104 92 150 92 Q196 92 196 156', c.strapC, 8) +
    line('M104 156 Q104 92 150 92 Q196 92 196 156', c.edge, 1.2, 'stroke-opacity="0.4"') +
    shape('M58 168 Q58 150 78 150 L222 150 Q242 150 242 168 L250 280 Q252 296 234 296 L66 296 Q48 296 50 280 Z', c.M, c.edge) +
    shape('M58 168 Q58 150 78 150 L222 150 Q242 150 242 168 L242 206 Q150 226 58 206 Z', c.T, c.edge, 'fill-opacity="0.95"') +
    box(138, 200, 24, 18, 4, 'url(#g)', '#8f8f8c', 1.2) +
    stitch('M66 214 Q150 234 234 214', c.detail) +
    sheen('M66 160 L88 158 L84 286 L64 286 Z', 0.14),

  pouch: (c) =>
    ground(150, 296, 118, 8) +
    shape('M46 162 Q46 146 64 146 L236 146 Q254 146 254 162 L250 270 Q248 288 228 288 L72 288 Q52 288 50 270 Z', c.M, c.edge) +
    line('M54 160 L246 160', c.zip, 3.2, 'stroke-dasharray="1.6 1.4"') +
    box(220, 152, 10, 22, 3, 'url(#g)', '#8f8f8c', 1) +
    line('M225 174 L232 200', c.strapC, 4) +
    stitch('M58 172 L62 276 L238 276 L242 172', c.detail) +
    sheen('M58 170 L82 170 L78 276 L62 276 Z', 0.14),

  // ---- Electronics ----
  phone: (c) =>
    ground(150, 334, 70, 6) +
    box(160, 54, 100, 206, 18, c.M, darken(c.main, 0.4), 2) +
    box(170, 66, 40, 52, 12, darken(c.main, 0.2), darken(c.main, 0.45), 1.2) +
    dot(182, 80, 7, '#111', '#555', 1.4) +
    dot(199, 92, 7, '#111', '#555', 1.4) +
    dot(182, 105, 7, '#111', '#555', 1.4) +
    sheen('M166 64 L178 64 L176 252 L166 252 Z', 0.18) +
    box(56, 92, 114, 230, 20, '#1b1b1d', darken(c.main, 0.4), 2) +
    box(63, 99, 100, 216, 14, 'url(#scr)') +
    box(98, 106, 30, 9, 4.5, '#050505') +
    sheen('M66 104 L84 104 L72 310 L66 310 Z', 0.12),

  tablet: (c) =>
    ground(150, 326, 112, 7) +
    box(48, 70, 204, 252, 16, c.M, darken(c.main, 0.4), 2) +
    box(58, 80, 184, 232, 8, 'url(#scr)') +
    dot(150, 75, 1.8, '#333') +
    sheen('M62 84 L92 84 L70 308 L62 308 Z', 0.12),

  laptop: (c) =>
    ground(150, 296, 136, 7) +
    box(62, 104, 176, 150, 10, c.M, darken(c.main, 0.4), 2) +
    box(70, 112, 160, 134, 4, 'url(#scr)') +
    shape('M30 262 L270 262 L282 280 Q282 286 276 286 L24 286 Q18 286 18 280 Z', c.M, darken(c.main, 0.4)) +
    box(128, 262, 44, 6, 3, darken(c.main, 0.2)),

  headphones: (c) =>
    ground(150, 316, 92, 7) +
    line('M84 214 Q84 88 150 88 Q216 88 216 214', c.main, 16) +
    line('M84 214 Q84 88 150 88 Q216 88 216 214', c.edge, 1.4, 'stroke-opacity="0.45"') +
    line('M96 150 Q106 110 150 106 Q194 110 204 150', c.inner, 6, 'stroke-opacity="0.7"') +
    box(58, 192, 54, 106, 24, c.M, c.edge) +
    box(188, 192, 54, 106, 24, c.M, c.edge) +
    box(100, 204, 16, 82, 8, c.inner) +
    box(184, 204, 16, 82, 8, c.inner) +
    sheen('M66 202 L80 200 L76 290 L66 286 Z', 0.18) +
    sheen('M196 202 L210 200 L206 290 L196 286 Z', 0.18),

  earbuds: (c) =>
    ground(150, 300, 70, 7) +
    box(94, 168, 112, 124, 46, c.M, c.edge) +
    line('M96 206 L204 206', c.edge, 1.4, 'stroke-opacity="0.45"') +
    dot(150, 244, 3, '#5cd08a') +
    sheen('M104 178 L122 176 L118 282 L104 276 Z', 0.3) +
    `<g transform="rotate(-24 236 236)">` +
    shape(
      'M222 210 Q222 194 236 194 Q250 194 250 210 Q250 222 242 226 L240 266 Q240 272 236 272 Q232 272 232 266 L230 226 Q222 222 222 210 Z',
      c.M,
      c.edge
    ) +
    dot(236, 208, 5, c.inner) +
    `</g><g transform="rotate(16 64 246)">` +
    shape(
      'M50 220 Q50 204 64 204 Q78 204 78 220 Q78 232 70 236 L68 276 Q68 282 64 282 Q60 282 60 276 L58 236 Q50 232 50 220 Z',
      c.M,
      c.edge
    ) +
    dot(64, 218, 5, c.inner) +
    '</g>',

  speaker: (c) =>
    ground(150, 312, 100, 7) +
    box(60, 112, 180, 196, 28, c.M, c.edge) +
    dot(150, 196, 54, c.inner, c.edge, 1.4) +
    dot(150, 196, 22, darken(c.main, 0.2), c.edge, 1.2) +
    dot(150, 274, 12, c.inner),

  console: (c) =>
    ground(150, 336, 70, 7) +
    shape('M96 60 Q118 44 132 60 L134 330 L100 330 Q86 200 96 60 Z', c.M, c.edge) +
    shape('M204 60 Q182 44 168 60 L166 330 L200 330 Q214 200 204 60 Z', c.M, c.edge) +
    box(132, 60, 36, 270, 6, darken(c.main, 0.8)) +
    sheen('M100 70 L112 64 L108 320 L100 320 Z', 0.2),

  controller: (c) =>
    ground(150, 304, 104, 7) +
    shape(
      'M70 200 Q80 160 120 166 L180 166 Q220 160 230 200 L248 262 Q254 294 226 298 Q204 300 192 272 L108 272 Q96 300 74 298 Q46 294 52 262 Z',
      c.M,
      c.edge
    ) +
    dot(114, 230, 16, c.inner) +
    dot(186, 230, 16, c.inner) +
    line('M92 196 L112 196 M102 186 L102 206', c.detail, 3.2) +
    [
      [198, 186],
      [210, 198],
      [198, 210],
      [186, 198],
    ]
      .map(([x, y]) => dot(x, y, 4.4, c.detail))
      .join('') +
    box(136, 180, 28, 18, 4, c.inner) +
    sheen('M82 186 Q96 170 120 170 L118 180 Q98 182 88 196 Z', 0.18),

  game: (c) =>
    ground(150, 326, 80, 6) +
    box(80, 56, 140, 266, 10, '#1d4fbf', '#0f2e70', 2) +
    box(88, 84, 124, 230, 4, c.M) +
    sheen('M88 84 L120 84 L100 314 L88 314 Z', 0.14),

  camera: (c) =>
    ground(150, 296, 120, 7) +
    box(44, 150, 212, 136, 16, c.M, c.edge) +
    box(70, 132, 50, 22, 5, c.M, c.edge) +
    dot(150, 218, 52, 'url(#g)', '#6f6f6c', 2) +
    dot(150, 218, 38, '#141416', '#333', 2) +
    dot(150, 218, 16, '#26303a') +
    sheen('M132 196 Q140 188 152 188 L150 196 Q142 198 138 204 Z', 0.4) +
    box(206, 166, 30, 16, 4, '#1b1b1d'),

  tag: (c) =>
    ground(160, 236, 90, 6) +
    shape('M96 110 L196 110 L236 160 L196 210 L96 210 Q84 210 84 198 L84 122 Q84 110 96 110 Z', c.M, c.edge) +
    `<circle cx="196" cy="160" r="9" fill="${BACKGROUND}" stroke="${c.edge}" stroke-width="${W}"/>` +
    line('M205 160 Q240 140 252 100', c.edge, 1.6, 'stroke-opacity="0.6"'),
};

// Kinds that were already drawn well keep their original drawing; new kinds
// (coats, phones, bags, accessories…) use the newer, shaded drawings.
const ORIGINAL = [
  'tshirt',
  'polo',
  'sweatshirt',
  'zip-sweat',
  'hoodie',
  'zip-hoodie',
  'trousers',
  'joggers',
  'jeans',
  'shorts',
  'tracksuit',
  'trainer',
  'boot',
  'tall-boot',
  'smart-shoe',
  'heel',
  'slider',
  'bottle',
  'headphones',
  'earbuds',
  'console',
  'controller',
  'tag',
];
const drawings = { ...newDrawings, ...Object.fromEntries(ORIGINAL.map((type) => [type, oldDrawings[type]])) };

const escapeXml = (text) =>
  String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const gradient = (id, hex) => {
  const lift = luminance(hex) < 0.2 ? 0.18 : 0.12;
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lighten(hex, lift)}"/><stop offset="1" stop-color="${darken(hex, 0.12)}"/></linearGradient>`;
};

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
    defs:
      gradient('m', main) +
      gradient('t', trimHex) +
      gradient('s', sole) +
      (accent ? gradient('a', accent) : '') +
      '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f2ef"/><stop offset="0.5" stop-color="#b9b9b5"/><stop offset="1" stop-color="#e6e6e2"/></linearGradient>' +
      (electronics
        ? '<linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4a6b"/><stop offset="0.55" stop-color="#1c2233"/><stop offset="1" stop-color="#5a3f6b"/></linearGradient>'
        : '') +
      '<radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity="0.2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>',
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
  if (ORIGINAL.includes(type)) {
    // The original drawings' outline and detail shades.
    const dark = luminance(colours.main) < 0.22;
    c.edge = dark ? '#0f0f10' : darken(colours.main, 0.38);
    c.detail = dark ? lighten(colours.main, 0.4) : darken(colours.main, 0.38);
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 300 400">' +
    `<defs>${c.defs}</defs>` +
    `<rect width="300" height="400" fill="${BACKGROUND}"/>` +
    drawings[type](c, opts) +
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
