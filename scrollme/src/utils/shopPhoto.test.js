import { shopPhotosFor } from './shopPhoto';
import { imageSrc, illustrativePhoto } from './imageFallback';

const maya = { name: 'Moncler Maya Short Down Jacket – Black', category: 'coats-jackets', subcategory: 'puffer-jackets' };

test('shows a photo added for a product as its own photo, never a drawing', () => {
  expect(shopPhotosFor(maya)).toEqual(['/product-photos/gis-5306-1.webp']);
  expect(imageSrc('', maya)).toBe('/product-photos/gis-5306-1.webp');
  expect(illustrativePhoto('', maya)).toBeNull();
});

test('an uploaded photo still comes first, and other products are unaffected', () => {
  expect(imageSrc('https://img.example/maya.jpg', maya)).toBe('https://img.example/maya.jpg');
  expect(shopPhotosFor({ name: 'Something Else' })).toBeNull();
  expect(imageSrc('', { name: 'Something Else' })).toMatch(/^data:image\/svg\+xml/);
});
