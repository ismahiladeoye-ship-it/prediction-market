import { useEffect } from 'react';

// Product pages: a title and description for search results, the page's one
// address (canonical), and Google's product details (schema.org Product), so
// Google Search can show the name, price and whether it's in stock.
// Google reads these after the page has loaded, like a shopper's browser.

const SHOP = 'Get It Sourced';
const DEFAULT_TITLE = 'GET IT SOURCED | Online Store';
const LD_ID = 'product-structured-data';

const setMeta = (selector, attr, value, create) => {
  let el = document.head.querySelector(selector);
  if (!el && value != null) {
    el = create();
    document.head.appendChild(el);
  }
  if (!el) return null;
  const before = el.getAttribute(attr);
  el.setAttribute(attr, value);
  return before;
};

// Real photos only: drawings are made in the browser and mean nothing to Google.
const photosOf = (p) =>
  [...(p.images || []), p.imageUrl]
    .filter(Boolean)
    .map((u) => (u.startsWith('/') ? window.location.origin + u : u))
    .filter((u, i, all) => /^https?:\/\//.test(u) && all.indexOf(u) === i);

export const productStructuredData = (p, url) => {
  const offer =
    !p.priceOnRequest && p.price > 0
      ? {
          '@type': 'Offer',
          url,
          price: Number(p.price).toFixed(2),
          priceCurrency: 'GBP',
          availability: p.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: SHOP },
        }
      : undefined;
  const photos = photosOf(p);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    ...(p.description ? { description: p.description } : {}),
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    ...(p.color ? { color: p.color } : {}),
    ...(photos.length ? { image: photos } : {}),
    ...(offer ? { offers: offer } : {}),
  };
};

const useProductSeo = (product) => {
  useEffect(() => {
    if (!product?._id) return undefined;
    const url = `${window.location.origin}/${product.category || 'product'}/${product._id}`;
    const title = document.title;
    document.title = `${product.name} | ${SHOP}`;
    const text = String(product.description || product.name).replace(/\s+/g, ' ').trim();
    const description = text.length > 155 ? `${text.slice(0, 152).trimEnd()}…` : text;
    const oldDescription = setMeta('meta[name="description"]', 'content', description, () => {
      const m = document.createElement('meta');
      m.setAttribute('name', 'description');
      return m;
    });
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = url;
    document.head.appendChild(canonical);
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.id = LD_ID;
    ld.textContent = JSON.stringify(productStructuredData(product, url)).replace(/</g, '\\u003c');
    document.head.appendChild(ld);
    return () => {
      document.title = title || DEFAULT_TITLE;
      if (oldDescription != null) document.head.querySelector('meta[name="description"]')?.setAttribute('content', oldDescription);
      canonical.remove();
      ld.remove();
    };
  }, [product]);
};

export default useProductSeo;
