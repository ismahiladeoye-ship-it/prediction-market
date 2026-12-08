import { renderHook } from '@testing-library/react';
import useProductSeo, { productStructuredData } from './productSeo';

const product = {
  _id: 'abc',
  name: 'Chrome Hoodie <Black>',
  description: 'Heavyweight hoodie.',
  brand: 'Nike',
  category: 'clothing',
  price: 33,
  inStock: true,
  images: ['https://getitsourced.com/product-photos/h.webp', 'data:image/svg+xml;utf8,<svg/>'],
};

describe('product search details', () => {
  it('describes the product for Google with real photos only', () => {
    const data = productStructuredData(product, 'https://getitsourced.com/clothing/abc');
    expect(data).toMatchObject({
      '@type': 'Product',
      name: 'Chrome Hoodie <Black>',
      brand: { name: 'Nike' },
      image: ['https://getitsourced.com/product-photos/h.webp'],
      offers: { price: '33.00', priceCurrency: 'GBP', availability: 'https://schema.org/InStock' },
    });
    expect(productStructuredData({ ...product, images: [], priceOnRequest: true }, 'x').offers).toBeUndefined();
    expect(productStructuredData({ ...product, images: [] }, 'x').image).toBeUndefined();
  });

  it('sets the page title, description, canonical and data, and tidies up after', () => {
    document.title = 'GET IT SOURCED | Online Store';
    const { unmount } = renderHook(() => useProductSeo(product));
    expect(document.title).toBe('Chrome Hoodie <Black> | Get It Sourced');
    expect(document.head.querySelector('meta[name="description"]').getAttribute('content')).toBe('Heavyweight hoodie.');
    expect(document.head.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('http://localhost/clothing/abc');
    const ld = document.getElementById('product-structured-data');
    expect(ld.textContent).toContain('\\u003cBlack>');
    expect(JSON.parse(ld.textContent).name).toBe('Chrome Hoodie <Black>');
    unmount();
    expect(document.title).toBe('GET IT SOURCED | Online Store');
    expect(document.getElementById('product-structured-data')).toBeNull();
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
  });
});
