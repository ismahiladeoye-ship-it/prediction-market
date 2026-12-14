// Men, Women and Electronics, their categories and subcategories (the same
// data as the API's config/taxonomy.json). Unisex products are listed under
// the departments marked "unisex" (Men and Women).
import taxonomy from '../taxonomy.json';
import { humanize } from './format';

export const departments = taxonomy.departments;
const unisexDepartments = departments.filter((d) => d.unisex).map((d) => d.slug);

export const findDepartment = (slug) => departments.find((d) => d.slug === slug);
export const findCategory = (department, category) => findDepartment(department)?.categories.find((c) => c.slug === category);
export const findSubcategory = (department, category, subcategory) =>
  findCategory(department, category)?.subcategories.find((s) => s.slug === subcategory);

export const departmentLink = (department) => `/${department}`;
export const categoryLink = (department, category) => `/${department}/${category}`;
export const subcategoryLink = (department, category, subcategory) => `/${department}/${category}/${subcategory}`;

// Departments to look a category up in: one, Men and Women for unisex, or all.
const lookIn = (department) =>
  department === 'unisex' ? unisexDepartments : findDepartment(department) ? [department] : departments.map((d) => d.slug);

// Categories of one department, or of both (merged by slug) when none is given.
export const categoriesOf = (department) => {
  const seen = new Map();
  for (const d of lookIn(department)) for (const c of findDepartment(d).categories) if (!seen.has(c.slug)) seen.set(c.slug, c);
  return [...seen.values()];
};

export const subcategoriesOf = (department, category) => {
  const seen = new Map();
  for (const d of lookIn(department))
    for (const s of findCategory(d, category)?.subcategories || []) if (!seen.has(s.slug)) seen.set(s.slug, s);
  return [...seen.values()];
};

export const categoryTitle = (department, category) =>
  lookIn(department)
    .map((d) => findCategory(d, category)?.title)
    .find(Boolean) || humanize(category);

export const subcategoryTitle = (department, category, subcategory) =>
  lookIn(department)
    .map((d) => findSubcategory(d, category, subcategory)?.title)
    .find(Boolean) || humanize(subcategory);

// "Men's Clothing", "Women's Shoes & Boots"; Electronics categories keep their own name ("Gaming").
export const departmentCategoryTitle = (department, category) =>
  findDepartment(department).unisex
    ? `${findDepartment(department).title}'s ${categoryTitle(department, category)}`
    : categoryTitle(department, category);

// "Men · Clothing · T-shirts" for product pages and the admin list.
export const placementLabel = ({ department, category, subcategory }) =>
  [
    department === 'unisex' ? 'Unisex' : findDepartment(department)?.title,
    category && categoryTitle(department, category),
    subcategory && subcategoryTitle(department, category, subcategory),
  ]
    .filter(Boolean)
    .join(' · ');

// Total of the API's /product/categories counts that fall under a department,
// category and/or subcategory (unisex products count under Men and Women).
export const countIn = (counts, { department, category, subcategory }) =>
  (counts || [])
    .filter(
      (r) =>
        (!department || r.department === department || (r.department === 'unisex' && unisexDepartments.includes(department))) &&
        (!category || r.category === category) &&
        (!subcategory || r.subcategory === subcategory)
    )
    .reduce((n, r) => n + r.count, 0);

// Men's and Women's menu sections (T-shirts, Shorts, ... Fragrance). Each one
// gathers one or more categories or single subcategories (taxonomy.json
// "sections"), so products keep their own category.
export const shopSections = taxonomy.sections.list;
export const hasSections = (department) => taxonomy.sections.departments.includes(department);
export const sectionsFor = (department) => (hasSections(department) ? shopSections : []);
export const findShopSection = (department, slug) => sectionsFor(department).find((s) => s.slug === slug) || null;
export const shopSectionLink = (department, slug) => `/${department}/${slug}`;

// How many products a section has in a department (from the /product/categories counts).
export const sectionCount = (counts, department, section) =>
  section.sources.reduce((n, src) => n + countIn(counts, { department, category: src.category, subcategory: src.subcategory }), 0);

// The kinds of product in a section, for its Type filter: one per subcategory
// with products ({ value: 'category/subcategory', label }). Names that appear
// twice (Joggers in Clothing and in Activewear) get their category added.
export const sectionTypes = (counts, department, section) => {
  const types = [];
  for (const src of section.sources) {
    const subs = src.subcategory ? [src.subcategory] : subcategoriesOf(department, src.category).map((s) => s.slug);
    for (const sub of subs) {
      const value = `${src.category}/${sub}`;
      if (types.some((t) => t.value === value)) continue;
      if (counts && countIn(counts, { department, category: src.category, subcategory: sub }) === 0) continue;
      types.push({ value, category: src.category, subcategory: sub, label: subcategoryTitle(department, src.category, sub) });
    }
  }
  return types.map((t) =>
    types.filter((o) => o.label === t.label).length > 1 ? { ...t, label: `${t.label} · ${categoryTitle(department, t.category)}` } : t
  );
};
