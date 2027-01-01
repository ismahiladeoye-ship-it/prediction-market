import { screen, waitFor, fireEvent, within } from '@testing-library/react';
import ProductGallery from './ProductGallery';
import { renderWithProviders } from '../test/renderWithProviders';
import { listCategoriesAPI, listProductsAPI } from '../services/products/productService';

jest.mock('../services/products/productService', () => ({
  listProductsAPI: jest.fn(),
  listCategoriesAPI: jest.fn(),
}));

const product = (id, extra = {}) => ({
  _id: id,
  name: `Product ${id}`,
  brand: 'brand',
  category: 'shirts',
  price: 10,
  inStock: true,
  description: 'desc',
  ratings: { averageRating: 4, numberOfReviews: 2 },
  ...extra,
});

describe('ProductGallery', () => {
  beforeEach(() => {
    listCategoriesAPI.mockResolvedValue([
      { department: 'men', category: 'clothing', subcategory: 'shirts', count: 2 },
      { department: 'unisex', category: 'clothing', subcategory: 't-shirts', count: 1 },
    ]);
  });

  it('passes URL filters to the API and renders products', async () => {
    listProductsAPI.mockResolvedValue({
      products: [product('1'), product('2', { description: undefined, ratings: undefined, inStock: false })],
      totalPages: 1,
      totalProducts: 2,
    });
    renderWithProviders(<ProductGallery />, { route: '/products?q=shirt&sort=price_asc&page=1' });
    expect(await screen.findByText('Product 1')).toBeInTheDocument();
    expect(screen.getByText('Product 2')).toBeInTheDocument();
    // Shoppers see "Sold out" or nothing, never how many are left.
    expect(screen.getAllByText('Sold out')).toHaveLength(1);
    expect(screen.queryByText(/left/)).not.toBeInTheDocument();
    expect(listProductsAPI).toHaveBeenCalledWith(expect.objectContaining({ q: 'shirt', sort: 'price_asc', page: 1 }));
    expect(screen.getByText('Results for “shirt”')).toBeInTheDocument();
  });

  it('can hide what has sold out, and does not offer to sort by reviews the shop does not have', async () => {
    listProductsAPI.mockResolvedValue({ products: [product('1')], totalPages: 1, totalProducts: 1 });
    renderWithProviders(<ProductGallery />, { route: '/products' });
    expect(screen.queryByRole('option', { name: 'Top rated' })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByLabelText('Hide sold out'));
    await waitFor(() => expect(listProductsAPI).toHaveBeenLastCalledWith(expect.objectContaining({ inStock: 'true' })));
    expect(screen.queryByText(/in stock/i)).not.toBeInTheDocument();
  });

  it('puts the filters behind one button on phones, which says how many are in use', async () => {
    listProductsAPI.mockResolvedValue({ products: [product('1')], totalPages: 1, totalProducts: 1 });
    renderWithProviders(<ProductGallery />, { route: '/products?q=shirt&department=men&sort=price_asc' });
    fireEvent.click(await screen.findByRole('button', { name: 'Filter & sort (2)' }));
    const panel = await screen.findByRole('dialog', { name: 'Filter & sort' });
    expect(within(panel).getByLabelText('Department')).toHaveValue('men');
    fireEvent.click(within(panel).getByLabelText('Hide sold out'));
    await waitFor(() => expect(listProductsAPI).toHaveBeenLastCalledWith(expect.objectContaining({ inStock: 'true', department: 'men' })));
    // Clear takes the choices off and keeps the search.
    fireEvent.click(within(panel).getByRole('button', { name: 'Clear' }));
    await waitFor(() =>
      expect(listProductsAPI).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'shirt', department: '', sort: 'newest', inStock: '' }))
    );
    fireEvent.click(within(panel).getByRole('button', { name: 'Show products' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Filter & sort' })).toBeInTheDocument();
  });

  it('lists a tag (the Premium page) and shows ? for contact-us items', async () => {
    listProductsAPI.mockResolvedValue({
      products: [product('p1', { name: 'Goyard Backpack', price: 0, priceOnRequest: true })],
      totalPages: 1,
      totalProducts: 1,
    });
    renderWithProviders(<ProductGallery tag='premium' title='Premium' />, { route: '/premium' });
    expect(await screen.findByText('Goyard Backpack')).toBeInTheDocument();
    expect(screen.getByLabelText('Price: contact us')).toHaveTextContent('Contact only');
    expect(screen.queryByText(/£0/)).not.toBeInTheDocument();
    expect(listProductsAPI).toHaveBeenCalledWith(expect.objectContaining({ tag: 'premium' }));
    expect(screen.queryByLabelText('Filters')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Filter/ })).not.toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    listProductsAPI.mockResolvedValue({ products: [], totalPages: 0, totalProducts: 0 });
    renderWithProviders(<ProductGallery />, { route: '/products?q=zzz' });
    expect(await screen.findByText('No products found')).toBeInTheDocument();
  });

  it('shows an error with a retry button', async () => {
    listProductsAPI.mockRejectedValueOnce({ response: { data: { message: 'Database unavailable' } } });
    listProductsAPI.mockResolvedValueOnce({ products: [product('9')], totalPages: 1, totalProducts: 1 });
    renderWithProviders(<ProductGallery />, { route: '/products' });
    expect(await screen.findByText(/Database unavailable/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Try again'));
    await waitFor(() => expect(screen.getByText('Product 9')).toBeInTheDocument());
  });

  it('restricts a category page to its category', async () => {
    listProductsAPI.mockResolvedValue({ products: [product('1')], totalPages: 1, totalProducts: 1 });
    renderWithProviders(<ProductGallery category='lounge-pants' />, { route: '/lounge-pants' });
    expect(await screen.findByText('Lounge Pants')).toBeInTheDocument();
    expect(listProductsAPI).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'lounge-pants' }));
  });

  it('narrows a department page by subcategory, without showing product counts', async () => {
    listProductsAPI.mockResolvedValue({ products: [product('1')], totalPages: 1, totalProducts: 1 });
    renderWithProviders(<ProductGallery department='men' category='clothing' title="Men's Clothing" />, {
      route: '/men/clothing?subcategory=shirts',
    });
    expect(await screen.findByText("Men's Clothing")).toBeInTheDocument();
    expect(listProductsAPI).toHaveBeenLastCalledWith(
      expect.objectContaining({ department: 'men', category: 'clothing', subcategory: 'shirts' })
    );
    expect(screen.queryByLabelText('Department')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Filter & sort (1)' }));
    const panel = await screen.findByRole('dialog', { name: 'Filter & sort' });
    expect(within(panel).getByLabelText('Subcategory')).toHaveValue('shirts');
    expect(within(panel).getByRole('option', { name: 'Shirts' })).toBeInTheDocument();
    expect(within(panel).queryByRole('option', { name: /\(\d+\)/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ products/)).not.toBeInTheDocument();
  });
});
