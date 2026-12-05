// Photos the owner has given us for a product, added here in the code rather
// than uploaded in Admin (src/shopPhotos.json, keyed by the product's exact
// name). They count as the product's own photos: no "illustrative" label.
// A photo uploaded in Admin still comes first.
import library from '../shopPhotos.json';

export const shopPhotosFor = (item, photos = library) => {
  const list = item?.name ? photos[item.name] : null;
  return list && list.length ? list : null;
};
