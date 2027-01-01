import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import ProductTile from './ProductTile';
import { listProductsAPI } from '../services/products/productService';
import { getErrorMessage } from '../api/client';
import { categoriesOf, categoryTitle, departments, subcategoriesOf } from '../utils/taxonomy';
import {
  Box,
  Button,
  Checkbox,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  HStack,
  Select,
  Spinner,
  Text,
  useDisclosure,
} from '@chakra-ui/react';
import { HiOutlineAdjustmentsHorizontal } from 'react-icons/hi2';

export const Title = styled.h1`
  font-family: var(--font-display);
  font-weight: 400;
  text-transform: uppercase;
  font-size: clamp(44px, 10vw, 80px);
  line-height: 1;
  padding: 32px 16px 8px;
  text-align: center;
  word-break: break-word;
`;

export const Intro = styled.p`
  max-width: 640px;
  margin: 0 auto;
  padding: 0 16px 8px;
  text-align: center;
  color: var(--muted, #6b6b6b);
`;

const Crumbs = styled.nav`
  padding: 24px 16px 0;
  text-align: center;
  font-size: 13px;
  color: var(--muted, #6b6b6b);
  ol {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li + li::before {
    content: '/';
    margin-right: 6px;
  }
  a:hover {
    text-decoration: underline;
  }
`;

// Quick links to the categories (or subcategories) of the page.
const Chips = styled.nav`
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 8px 16px 4px;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
  @media (min-width: 900px) {
    flex-wrap: wrap;
    justify-content: center;
    padding: 8px 32px 4px;
  }
  a {
    flex-shrink: 0;
    padding: 8px 16px;
    border: 1px solid var(--line);
    border-radius: 999px;
    font-size: 14px;
    white-space: nowrap;
  }
  a:hover {
    border-color: var(--ink);
  }
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px 12px;
  @media (min-width: 900px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 32px 20px;
  }
`;

// Phones get one button for all the filters, so products start near the top.
const FilterButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 46px;
  border: 1px solid var(--field);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
`;

const PAGE_SIZE = 40;
const SORTS = [
  ['newest', 'Newest'],
  ['price_asc', 'Price (asc)'],
  ['price_desc', 'Price (desc)'],
  ['name', 'Name (A–Z)'],
];

// A labelled filter dropdown; options are [value, label] pairs.
const FilterSelect = ({ label, value, onChange, allLabel, options }) => (
  <Box minW={{ base: '100%', sm: '200px' }}>
    <Text fontSize='sm' fontWeight={600} mb={1}>
      {label}
    </Text>
    <Select
      bg='var(--surface)'
      borderColor='var(--line)'
      color='var(--ink)'
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
    >
      <option value=''>{allLabel}</option>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </Select>
  </Box>
);

// Catalogue grid. All filters live in the URL so results can be shared,
// bookmarked and restored with the Back button. The department, category and
// subcategory props fix those filters (the /men/... and /women/... pages).
// A menu section (section + types, e.g. Women's Joggers) shows a Type filter
// (?type=category/subcategory) instead of Category and Subcategory.
const ProductGallery = ({
  department: fixedDepartment,
  category: fixedCategory,
  subcategory: fixedSubcategory,
  section,
  types = [],
  title,
  breadcrumbs = [],
  links = [],
  brands,
  // Owner tag that fixes the list (the Premium page uses "premium").
  tag = '',
  intro = '',
  notFound = false,
  notFoundText = 'This page does not exist',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ products: [], totalPages: 0, totalProducts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const filterPanel = useDisclosure();

  const page = Math.max(parseInt(searchParams.get('page'), 10) || 1, 1);
  const q = searchParams.get('q') || '';
  const department = fixedDepartment || searchParams.get('department') || '';
  const type = section ? types.find((t) => t.value === searchParams.get('type')) : null;
  const category = section ? type?.category || '' : fixedCategory || searchParams.get('category') || '';
  const subcategory = section ? type?.subcategory || '' : fixedSubcategory || searchParams.get('subcategory') || '';
  const sort = searchParams.get('sort') || 'newest';
  // Brand sections fix a list of brands; ?brand= picks one of them.
  const brandList = brands?.length ? brands.join(',') : '';
  const brand = brands?.includes(searchParams.get('brand')) ? searchParams.get('brand') : '';
  const inStock = searchParams.get('inStock') === 'true';

  const updateParams = (changes, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value === false || value === undefined || value === null) next.delete(key);
      else next.set(key, String(value));
    });
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (notFound) {
        setData({ products: [], totalPages: 0, totalProducts: 0 });
        return;
      }
      const response = await listProductsAPI({
        page,
        limit: PAGE_SIZE,
        q,
        department,
        section,
        category,
        subcategory,
        brands: brandList,
        brand,
        tag,
        sort,
        inStock: inStock ? 'true' : '',
      });
      setData({ products: response?.products || [], totalPages: response?.totalPages || 0, totalProducts: response?.totalProducts || 0 });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, q, department, section, category, subcategory, brandList, brand, tag, sort, inStock, notFound]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const goToPage = (p) => {
    updateParams({ page: p > 1 ? p : '' }, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filter choices show names only: shoppers are not shown how many products we have.
  const categoryOptions = categoriesOf(department).map((c) => [c.slug, c.title]);
  const subcategoryOptions = category ? subcategoriesOf(department, category).map((sc) => [sc.slug, sc.title]) : [];

  const heading = title || (q ? `Results for “${q}”` : category ? categoryTitle(department, category) : 'All products');
  const hasFilters = Boolean(
    q ||
      (!fixedDepartment && department) ||
      (!section && !fixedCategory && category) ||
      (!section && !fixedSubcategory && subcategory) ||
      type ||
      brand ||
      inStock
  );

  // How many choices are made on this page, for the button phones see.
  const chosen = [
    !fixedDepartment && department,
    !section && !fixedCategory && category,
    !section && !fixedSubcategory && subcategory,
    type,
    brand,
    inStock,
    sort !== 'newest',
  ].filter(Boolean).length;
  const clearChosen = () => updateParams({ department: '', category: '', subcategory: '', type: '', brand: '', inStock: '', sort: '' });

  const filters = (
    <>
      {!fixedDepartment && (
        <FilterSelect
          label='Department'
          allLabel='All departments'
          value={department}
          onChange={(v) => updateParams({ department: v })}
          options={departments.map((d) => [d.slug, d.title])}
        />
      )}
      {brands?.length > 0 && (
        <FilterSelect
          label='Brand'
          allLabel='All brands'
          value={brand}
          onChange={(v) => updateParams({ brand: v })}
          options={brands.map((b) => [b, b])}
        />
      )}
      {section && types.length > 1 && (
        <FilterSelect
          label='Type'
          allLabel={`All ${(title || '').toLowerCase()}`}
          value={type?.value || ''}
          onChange={(v) => updateParams({ type: v })}
          options={types.map((t) => [t.value, t.label])}
        />
      )}
      {!section && !fixedCategory && (
        <FilterSelect
          label='Category'
          allLabel='All categories'
          value={category}
          onChange={(v) => updateParams({ category: v, subcategory: '' })}
          options={categoryOptions}
        />
      )}
      {!section && !fixedSubcategory && category && subcategoryOptions.length > 0 && (
        <FilterSelect
          label='Subcategory'
          allLabel={`All ${categoryTitle(department, category).toLowerCase()}`}
          value={subcategory}
          onChange={(v) => updateParams({ subcategory: v })}
          options={subcategoryOptions}
        />
      )}
      <Box minW={{ base: '100%', sm: '180px' }}>
        <Text fontSize='sm' fontWeight={600} mb={1}>
          Sort by
        </Text>
        <Select
          bg='var(--surface)'
          borderColor='var(--line)'
          color='var(--ink)'
          value={sort}
          onChange={(e) => updateParams({ sort: e.target.value === 'newest' ? '' : e.target.value })}
          aria-label='Sort products'
        >
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Box>
      <Checkbox
        colorScheme='brand'
        sx={{ '.chakra-checkbox__control[data-checked]': { bg: 'var(--ink)', borderColor: 'var(--ink)', color: 'var(--paper)' } }}
        isChecked={inStock}
        onChange={(e) => updateParams({ inStock: e.target.checked ? 'true' : '' })}
        pb={2}
      >
        Hide sold out
      </Checkbox>
    </>
  );

  return (
    <React.Fragment>
      {breadcrumbs.length > 0 && (
        <Crumbs aria-label='Breadcrumb'>
          <ol>
            {breadcrumbs.map((b, i) => (
              <li key={b.to || b.label}>
                {i < breadcrumbs.length - 1 ? <Link to={b.to}>{b.label}</Link> : <span aria-current='page'>{b.label}</span>}
              </li>
            ))}
          </ol>
        </Crumbs>
      )}
      <Title>{heading}</Title>
      {intro && <Intro>{intro}</Intro>}
      {links.length > 0 && (
        <Chips aria-label={`${heading} categories`}>
          {links.map((l) => (
            <Link key={l.to} to={l.to}>
              {l.label}
            </Link>
          ))}
        </Chips>
      )}
      <Box px={{ base: 4, md: 8 }} py={4} minHeight='60vh'>
        {/* A tag page (Premium) is a short hand-picked list: no filters. */}
        {!tag && (
          <>
            <Flex as='section' aria-label='Filters' display={{ base: 'none', md: 'flex' }} gap={3} wrap='wrap' align='flex-end' mb={6}>
              {filters}
              {hasFilters && (
                <Button variant='link' color='var(--ink)' pb={2} onClick={() => setSearchParams(new URLSearchParams())}>
                  Clear filters
                </Button>
              )}
            </Flex>
            <Box display={{ base: 'block', md: 'none' }} mb={4}>
              <FilterButton type='button' aria-haspopup='dialog' onClick={filterPanel.onOpen}>
                <HiOutlineAdjustmentsHorizontal size={20} aria-hidden='true' />
                Filter &amp; sort{chosen > 0 && ` (${chosen})`}
              </FilterButton>
              <Drawer isOpen={filterPanel.isOpen} onClose={filterPanel.onClose} placement='bottom'>
                <DrawerOverlay />
                <DrawerContent borderTopRadius='20px' maxH='85vh'>
                  <DrawerCloseButton top={4} right={4} />
                  <DrawerHeader>Filter &amp; sort</DrawerHeader>
                  <DrawerBody display='flex' flexDirection='column' gap={4} pt={0}>
                    {filters}
                  </DrawerBody>
                  <DrawerFooter gap={3}>
                    <Button
                      flex='1'
                      variant='outline'
                      color='var(--ink)'
                      borderColor='var(--field)'
                      isDisabled={!chosen}
                      onClick={clearChosen}
                    >
                      Clear
                    </Button>
                    <Button flex='2' bg='var(--ink)' color='var(--paper)' _hover={{ opacity: 0.9 }} onClick={filterPanel.onClose}>
                      Show products
                    </Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
            </Box>
          </>
        )}

        {loading ? (
          <Box textAlign='center' mt={5}>
            <Spinner size='xl' />
            <Text mt={4}>Loading products...</Text>
          </Box>
        ) : error ? (
          <Box textAlign='center' mt={5} role='alert'>
            <Text color='red.500'>Error fetching products: {getErrorMessage(error)}</Text>
            <Button mt={3} onClick={fetchProducts}>
              Try again
            </Button>
          </Box>
        ) : data.products.length === 0 ? (
          <Box textAlign='center' mt={10}>
            <Text fontSize='xl' fontWeight={600}>
              {notFound ? notFoundText : 'No products found'}
            </Text>
            <Text mt={2} color='var(--muted)'>
              Try a different search or remove some filters.
            </Text>
          </Box>
        ) : (
          <Grid>
            {data.products.map((product) => (
              <ProductTile product={product} key={product._id} />
            ))}
          </Grid>
        )}

        {data.totalPages > 1 && !loading && !error && (
          <HStack spacing={4} mt={6} justify='center'>
            <Button onClick={() => goToPage(page - 1)} isDisabled={page <= 1}>
              Previous
            </Button>
            <Text>
              Page {page} of {data.totalPages}
            </Text>
            <Button onClick={() => goToPage(page + 1)} isDisabled={page >= data.totalPages}>
              Next
            </Button>
          </HStack>
        )}
      </Box>
    </React.Fragment>
  );
};

export default ProductGallery;
