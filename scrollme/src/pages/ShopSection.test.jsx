import { screen, fireEvent, waitFor } from '@testing-library/react';
import ShopSection from './ShopSection';
import { renderWithProviders } from '../test/renderWithProviders';
import { listCategoriesAPI, listProductsAPI } from '../services/products/productService';
import { _resetCategoryCounts } from '../hooks/useCategoryCounts';
import { sectionCount, sectionTypes, findShopSection } from '../utils/taxonomy';

jest.mock('../services/products/productService', () => ({
  listProductsAPI: jest.fn(),
  listCategoriesAPI: jest.fn(),
}));

const COUNTS = [
  { department: 'women', category: 'activewear', subcategory: 'joggers', count: 175 },
  { department: 'women', category: 'activewear', subcategory: 'gym-shorts', count: 107 },
  { department: 'men', category: 'clothing', subcategory: 'joggers', count: 300 },
  { department: 'men', category: 'activewear', subcategory: 'joggers', count: 7 },
  { department: 'unisex', category: 'clothing', subcategory: 'joggers', count: 2 },
  { department: 'men', category: 'coats-jackets', subcategory: 'puffer-jackets', count: 1 },
];

describe('menu sections', () => {
  beforeEach(() => {
    _resetCategoryCounts();
    listCategoriesAPI.mockResolvedValue(COUNTS);
    listProductsAPI.mockResolvedValue({ products: [], totalPages: 0, totalProducts: 0 });
  });

  it('counts a section across its categories, with unisex products in both departments', () => {
    expect(sectionCount(COUNTS, 'women', findShopSection('women', 'joggers'))).toBe(177);
    expect(sectionCount(COUNTS, 'men', findShopSection('men', 'joggers'))).toBe(309);
    expect(sectionCount(COUNTS, 'women', findShopSection('women', 'jackets'))).toBe(0);
    expect(sectionCount(COUNTS, 'men', findShopSection('men', 'jackets'))).toBe(1);
    expect(findShopSection('electronics', 'joggers')).toBeNull();
  });

  it('names each kind of product once, adding the category when two share a name', () => {
    expect(sectionTypes(COUNTS, 'men', findShopSection('men', 'joggers')).map((t) => [t.value, t.label])).toEqual([
      ['clothing/joggers', 'Joggers · Clothing'],
      ['activewear/joggers', 'Joggers · Activewear'],
    ]);
    expect(sectionTypes(COUNTS, 'women', findShopSection('women', 'joggers')).map((t) => t.label)).toEqual(['Joggers · Clothing', 'Joggers · Activewear']);
    expect(sectionTypes(COUNTS, 'women', findShopSection('women', 'shorts')).map((t) => t.label)).toEqual(['Shorts']);
  });

  it("asks the API for the section and narrows it with the Type filter", async () => {
    renderWithProviders(<ShopSection department='men' slug='joggers' />, { route: '/men/joggers' });
    expect(await screen.findByRole('heading', { name: "Men's Joggers" })).toBeInTheDocument();
    await waitFor(() => expect(listProductsAPI).toHaveBeenLastCalledWith(expect.objectContaining({ department: 'men', section: 'joggers', category: '', subcategory: '' })));
    fireEvent.change(await screen.findByLabelText('Type'), { target: { value: 'activewear/joggers' } });
    await waitFor(() =>
      expect(listProductsAPI).toHaveBeenLastCalledWith(
        expect.objectContaining({ section: 'joggers', category: 'activewear', subcategory: 'joggers' })
      )
    );
  });
});
