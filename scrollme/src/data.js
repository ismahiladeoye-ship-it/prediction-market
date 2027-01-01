// Everything a shop owner is likely to edit, in one place.
export const storeConfig = {
  name: 'Get It Sourced',
  // Rotating messages in the home page banner, below Specials. Only state what is true:
  // keep the delivery wording in line with FREE_SHIPPING_THRESHOLD and SHIP_TO_COUNTRIES in the API,
  // and the Klarna wording in line with KLARNA_MAX_ITEM_PRICE.
  announcements: ['£2.99 UK DELIVERY · FREE FROM £50', '30-DAY RETURNS', 'PAY BY CARD OR APPLE PAY', 'KLARNA ON ITEMS UP TO £115'],
  // Shown under "Add to cart" on product pages (icon: delivery, returns or check).
  perks: [
    { icon: 'delivery', text: 'Free UK delivery from £50 (£2.99 under £50)' },
    { icon: 'returns', text: '30-day returns' },
  ],
  // Show the hero photos in black and white. Off: the owner chose colour (Nov 2026).
  heroMono: false,
  // Home page hero. Every slide is the owner's own photo, used with permission (public/hero;
  // the receipt in the caps photo is blurred); the owner asked for no stock photos (Dec 2026).
  // The caps slide is about sourcing anything, so it opens the "Source an item" form.
  heroSlides: [
    {
      id: 'footwear',
      title: 'Footwear, sourced',
      subtitle: 'ASICS, Saucony, Nike and more',
      cta: 'Shop',
      link: '/products?category=shoes-boots',
      img: '/hero/footwear-owner.webp',
      position: 'center',
    },
    {
      id: 'caps',
      title: 'We can source anything',
      subtitle: "Tell us what you're after",
      cta: 'Request it',
      link: '/contact-us?type=sourcing',
      img: '/hero/caps-owner.webp',
      position: 'center 45%',
    },
    {
      id: 'outerwear',
      title: 'Built for the cold',
      subtitle: 'Puffers, jackets and layers',
      cta: 'Shop',
      link: '/products?category=coats-jackets',
      img: '/hero/outerwear-owner.webp',
      position: 'center 10%',
    },
    {
      id: 'hoodies',
      title: 'Hoodies & joggers',
      subtitle: 'Everyday staples',
      cta: 'Shop',
      link: '/products?category=clothing&subcategory=hoodies-sweatshirts',
      img: '/hero/denim-owner.webp',
      position: 'center 45%',
    },
  ],
  // Home page "Shop by category": one card per entry, in display order. Cards with
  // no products are hidden. Departments and categories: src/taxonomy.json.
  // img: the owner's own photo only (no stock photos); a card without one is a
  // plain black square with its name.
  // Photos supplied by the owner, used with permission (Dec 2026 and Jan 2027), cropped square.
  homeSections: [
    { department: 'men', category: 'clothing', img: '/images/home/men-clothing-owner.webp' },
    { department: 'women', category: 'clothing', img: '/images/home/women-clothing-owner.webp' },
    { department: 'men', category: 'shoes-boots', img: '/images/home/men-shoes-owner.webp' },
    // Chanel rain boots.
    { department: 'women', category: 'shoes-boots', img: '/images/home/women-shoes-owner.webp' },
    { department: 'men', category: 'bags', img: '/images/home/men-bags-owner-2.webp' },
    { department: 'women', category: 'fragrance', img: '/images/home/women-fragrance-owner.webp' },
  ],
  location: 'United Kingdom',
  contactEmail: '',
  // Full profile URLs. Empty ones are hidden.
  socials: {
    instagram: '',
    whatsapp: '',
    tiktok: '',
  },
};
