import { useEffect, useState } from 'react';
import { listCategoriesAPI } from '../services/products/productService';

// Product counts per department, category and subcategory, loaded once per
// visit and shared by the menu and section pages (they hide empty sections).
// null until loaded; [] if they could not be loaded (then nothing is hidden).
let pending = null;
export const loadCategoryCounts = () => {
  if (!pending)
    pending = listCategoriesAPI().catch((err) => {
      pending = null;
      throw err;
    });
  return pending;
};

// Tests: forget the loaded counts.
export const _resetCategoryCounts = () => {
  pending = null;
};

const useCategoryCounts = () => {
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    let live = true;
    loadCategoryCounts()
      .then((c) => live && setCounts(c))
      .catch(() => live && setCounts([]));
    return () => {
      live = false;
    };
  }, []);
  return counts;
};

export default useCategoryCounts;
