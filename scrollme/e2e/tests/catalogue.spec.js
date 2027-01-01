const { test, expect } = require('@playwright/test');
const { findProduct, createProduct } = require('./helpers');

test.describe('catalogue', () => {
  test('home page shows the store sections and real products @phone', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('£2.99 UK DELIVERY · FREE FROM £50')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Footwear, sourced' })).toBeVisible();
    for (const name of ['Hot & trending', 'Shop by category', 'Brands and stores we source from', 'FAQ']) {
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
    }
    await expect(
      page.getByRole('region', { name: 'Categories', exact: true }).getByRole('link', { name: "Men's Shoes & Boots" })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Add .* to wishlist/ }).first()).toBeAttached();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('navbar search lists matching products and filters/sorting update the URL', async ({ page, request }) => {
    const product = await findProduct(request);
    const word = product.name.split(' ').find((w) => w.length > 3);
    await page.goto('/');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.getByLabel('Search products').fill(word);
    await page.getByLabel('Search products').press('Enter');
    await expect(page).toHaveURL(new RegExp(`/products\\?q=${word}`));
    await expect(page.getByRole('heading', { name: `Results for “${word}”` })).toBeVisible();

    await page.getByLabel('Sort products').selectOption('price_asc');
    await expect(page).toHaveURL(/sort=price_asc/);
    await expect(page.getByText(/^£\d/).first()).toBeVisible();
    const prices = await page.getByText(/^£\d/).allTextContents();
    const values = prices.map((t) => Number(t.replace(/[^\d.]/g, '')));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    // How many products there are is for admins only.
    await expect(page.getByText(/\d+ (products?|items?)\b/)).toHaveCount(0);
  });

  test('shows an empty state for searches without results', async ({ page }) => {
    await page.goto('/products?q=no-such-product-xyz');
    await expect(page.getByText('No products found')).toBeVisible();
  });

  test('category tiles and the Men/Women/Electronics menus open their pages', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('region', { name: 'Categories', exact: true }).getByRole('link', { name: "Men's Shoes & Boots" }).click();
    await expect(page).toHaveURL(/\/men\/shoes-boots$/);
    await expect(page.getByRole('heading', { level: 1, name: "Men's Shoes & Boots" })).toBeVisible();

    const nav = page.getByRole('navigation', { name: 'Main' });
    const openFromMenu = async (menu, link) => {
      await nav.getByRole('button', { name: menu, exact: true }).click();
      await page
        .getByRole('region', { name: `${menu} categories`, exact: true })
        .getByRole('link', { name: link, exact: true })
        .click();
    };
    for (const [menu, link, url] of [
      ['Men', 'T-shirts', /\/men\/t-shirts$/],
      ['Women', 'Jackets', /\/women\/jackets$/],
      ['Women', 'Fragrance', /\/women\/fragrance$/],
      ['Electronics', 'Gaming', /\/electronics\/gaming$/],
    ]) {
      await openFromMenu(menu, link);
      await expect(page).toHaveURL(url);
      await expect(page.getByRole('heading', { level: 1, name: new RegExp(link, 'i') })).toBeVisible();
    }
    // Only these four kinds of electronics are sold.
    await nav.getByRole('button', { name: 'Electronics', exact: true }).click();
    const electronics = page.getByRole('region', { name: 'Electronics categories', exact: true });
    for (const name of ['Phones & Tablets', 'Headphones & Speakers', 'Smart Watches', 'Gaming']) {
      await expect(electronics.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(electronics.getByRole('link', { name: /camera|laptop|tv/i })).toHaveCount(0);

    await page.goto('/women/not-a-category');
    await expect(page.getByText('This category does not exist')).toBeVisible();
    // Links from before Men and Women still land on the shop.
    await page.goto('/collections/footwear');
    await expect(page).toHaveURL(/\/products$/);
  });

  test('phone filters open from one button, and products start near the top @phone', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phones only');
    await page.goto('/products');
    const first = page.getByRole('button', { name: /to wishlist$/ }).first(); // on the first product's photo
    await first.waitFor();
    expect((await first.boundingBox()).y).toBeLessThan(page.viewportSize().height / 2);
    await page.getByRole('button', { name: 'Filter & sort' }).click();
    const panel = page.getByRole('dialog', { name: 'Filter & sort' });
    await panel.getByLabel('Sort products').selectOption('price_desc');
    await panel.getByLabel('Department').selectOption('women');
    await panel.getByRole('button', { name: 'Show products' }).click();
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(/sort=price_desc&department=women/);
    await page.getByRole('button', { name: 'Filter & sort (2)' }).click();
    await panel.getByRole('button', { name: 'Clear' }).click();
    await expect(page).toHaveURL(/\/products$/);
  });

  test('phone menu opens the Men and Women sections @phone', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'The hamburger menu only exists on phones');
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    for (const name of ['Home', 'Contact', 'About us', 'Login', 'Shop all Men']) {
      await expect(menu.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await menu.getByRole('link', { name: 'Shoes', exact: true }).click();
    await expect(page).toHaveURL(/\/men\/shoes$/);

    await page.getByRole('button', { name: 'Open menu' }).click();
    await menu.getByRole('button', { name: 'Women', exact: true }).click();
    await menu.getByRole('link', { name: 'Hoodies', exact: true }).click();
    await expect(page).toHaveURL(/\/women\/hoodies$/);
  });

  test('product page shows real sizes and colour, and 404s cleanly', async ({ page, request }) => {
    const product = await findProduct(request, 'inStock=true&category=clothing&subcategory=t-shirts&sort=rating');
    await page.goto(`/${product.category}/${product._id}`);
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
    // An item with reviews shows its stars; one without shows nothing (see the colours test).
    await expect(page.getByText(`${product.ratings.numberOfReviews} reviews`, { exact: true })).toBeVisible();
    if (product.sizes.length) {
      const sizes = await page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio').allTextContents();
      expect(sizes).toEqual(product.sizes);
    }
    await page.goto('/tshirts/507f1f77bcf86cd799439011');
    await expect(page.getByText('Product not found')).toBeVisible();
  });

  test('shows the retail price crossed out with the saving', async ({ page, request }) => {
    // Cheap earbuds: the other tests pick T-shirts or the newest product over £50, never these.
    const product = await createProduct(request, {
      name: `E2E Retail Price Earbuds ${Date.now()}`,
      department: 'electronics',
      category: 'audio',
      subcategory: 'earbuds',
      price: 15,
      retailPrice: 20,
    });
    await page.goto(`/${product.category}/${product._id}`);
    await expect(page.getByText('Retail price £20.00')).toBeVisible();
    await expect(page.getByText('Get It Sourced price')).toBeVisible();
    await expect(page.getByText('You save £5.00 (25%)')).toBeVisible();
  });

  test('switches between the colours of the same item', async ({ page, request }) => {
    // Cheap, so the other tests (which pick the newest product over £50) never choose these.
    const item = {
      name: `E2E Studio Headphones ${Date.now()}`,
      brand: 'Apple',
      department: 'electronics',
      category: 'audio',
      subcategory: 'headphones',
      price: 5,
    };
    const midnight = await createProduct(request, { ...item, color: 'Midnight', stock: 3 });
    const blue = await createProduct(request, { ...item, color: 'Blue', stock: 0 });

    await page.goto(`/${midnight.category}/${midnight._id}`);
    const colours = page.getByRole('list', { name: 'Colours' });
    await expect(colours.getByRole('link')).toHaveCount(2);
    await expect(colours.getByRole('link', { name: 'Midnight' })).toHaveAttribute('aria-current', 'true');
    // Only 3 left, but shoppers just get the button: how many is for admins.
    await expect(page.getByRole('button', { name: 'ADD TO BAG' })).toBeEnabled();
    await expect(page.getByText(/in stock|\d+ left/i)).toHaveCount(0);
    // No reviews yet, so no empty stars either.
    await expect(page.getByText(/reviews/i)).toHaveCount(0);
    await colours.getByRole('link', { name: 'Blue, out of stock' }).click();
    await expect(page).toHaveURL(new RegExp(`/audio/${blue._id}$`));
    await expect(page.getByText('Out of stock', { exact: true })).toBeVisible();
    await expect(colours.getByRole('link', { name: 'Blue, out of stock' })).toHaveAttribute('aria-current', 'true');
  });

  test('shoe colourways link by model name and the size guide opens', async ({ page, request }) => {
    const shoe = {
      brand: 'E2E Footwear',
      department: 'men',
      category: 'shoes-boots',
      subcategory: 'trainers',
      sizes: ['8', '9', '10'],
      price: 5,
    };
    const model = `E2E Court Trainers ${Date.now()}`;
    const black = await createProduct(request, { ...shoe, name: `${model} – Black/White`, color: 'Black/White' });
    const green = await createProduct(request, { ...shoe, name: `${model} – Green`, color: 'Green' });

    await page.goto(`/${black.category}/${black._id}`);
    const colours = page.getByRole('list', { name: 'Colours' });
    await expect(colours.getByRole('link')).toHaveCount(2);
    await colours.getByRole('link', { name: 'Green' }).click();
    await expect(page).toHaveURL(new RegExp(`/shoes-boots/${green._id}$`));
    await expect(page.getByRole('heading', { name: `${model} – Green` })).toBeVisible();

    await page.getByRole('button', { name: 'Size guide' }).click();
    const guide = page.getByRole('dialog', { name: "Men's shoe size guide" });
    await expect(guide).toBeVisible();
    await expect(guide.getByText('Foot length (cm)')).toBeVisible();
    await expect(guide.getByText('How to measure your foot')).toBeVisible();
    await guide.getByRole('button', { name: 'Close' }).click();
    await expect(guide).toBeHidden();
  });
});
