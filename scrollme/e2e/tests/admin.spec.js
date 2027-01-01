const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { login, chooseSize, ADMIN, NEW_ADMIN, totpCode, findProduct, createProduct, fillAddress } = require('./helpers');

// Real JPEGs, made with the API's own image library.
const sharp = require(path.resolve(__dirname, '../../backend/node_modules/sharp'));
const photo = (colour) =>
  sharp({ create: { width: 1200, height: 1600, channels: 3, background: colour } })
    .jpeg()
    .toBuffer();

test.describe('administration', () => {
  test('customers cannot open admin pages or call admin APIs', async ({ page }) => {
    await login(page);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/$/);
    const status = await page.evaluate(async () => (await fetch('/api/admin/stats')).status);
    expect(status).toBe(403);
  });

  test('admin fulfils an order and edits stock', async ({ page, browser, request }) => {
    // A customer places and pays for an order.
    const product = await findProduct(request, 'inStock=true&minPrice=50');
    const customer = await browser.newPage();
    await login(customer);
    await customer.goto(`/${product.category}/${product._id}`);
    if (product.sizes.length) await chooseSize(customer, product.sizes[0]);
    await customer.getByRole('button', { name: 'BUY NOW' }).click();
    await expect(customer).toHaveURL(/\/checkout$/);
    await fillAddress(customer);
    await customer.getByRole('button', { name: 'PLACE ORDER' }).click();
    await customer.getByTestId('pay-option-card').click();
    await customer.getByRole('button', { name: 'Confirm' }).click();
    await customer.getByLabel('Card number').fill('4242424242424242');
    await customer.getByLabel('Expiry').fill('12/34');
    await customer.getByLabel('Security code').fill('123');
    await customer.getByLabel('Name on card').fill('John Doe');
    await customer.getByRole('button', { name: /^Pay / }).click();
    await expect(customer.getByTestId('order-status')).toHaveText('Waiting to be sourced');
    const orderNumber = (await customer.getByRole('heading', { name: /^ORDER GIS-/ }).textContent()).replace('ORDER ', '').trim();

    // The admin sources it, then sends it out with a tracking number.
    await login(page, ADMIN);
    await page.goto('/admin');
    await expect(page.getByText('Orders to fulfil')).toBeVisible();
    await page.goto(`/admin/orders?q=${orderNumber}`);
    await page.getByRole('button', { name: 'Manage' }).click();
    await page.getByLabel('New status').selectOption({ label: 'Sourced' });
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Order marked Sourced')).toBeVisible();
    await customer.reload();
    await expect(customer.getByTestId('order-status')).toHaveText('Sourced');
    await page.getByLabel('New status').selectOption({ label: 'Out for delivery' });
    await page.getByLabel('Tracking number').fill('1Z999AA10123456784');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Order marked Out for delivery')).toBeVisible();

    // The customer sees the tracking update.
    await customer.reload();
    await expect(customer.getByTestId('order-status')).toHaveText('Out for delivery');
    await expect(customer.getByText('1Z999AA10123456784')).toBeVisible();

    await page.getByLabel('New status').selectOption({ label: 'Delivered' });
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Order marked Delivered')).toBeVisible();
    await customer.reload();
    await expect(customer.getByTestId('order-status')).toHaveText('Delivered');

    // The sale shows in this month's order book, and in its spreadsheet.
    await page.goto('/admin/order-book');
    await expect(page.getByRole('heading', { name: /^What sold in / })).toBeVisible();
    const sold = page.getByRole('table', { name: 'Products sold' });
    await expect(sold.getByRole('link', { name: product.name }).first()).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()]);
    expect(download.suggestedFilename()).toMatch(/^order-book-\d{4}-\d{2}\.csv$/);
    const csv = require('node:fs').readFileSync(await download.path(), 'utf8');
    expect(csv).toContain(product.name);

    // Stock adjustment
    await page.goto(`/admin/products?q=${encodeURIComponent(product.name)}`);
    page.once('dialog', (d) => d.accept('+5'));
    await page.getByRole('button', { name: 'Stock' }).first().click();
    await expect(page.getByText('Stock updated')).toBeVisible();
  });

  test('admin bulk uploads products from a spreadsheet with photos', async ({ page }) => {
    const sku = `E2E-TRK-${Date.now()}`;
    const csv = [
      'sku,name,brand,department,category,price,stock,sizes,colour,images,active',
      `${sku},E2E Relaxed Tracksuit ${sku},Fear of God Essentials,Men,Tracksuits,185,4,S|M|L,Black,front.jpg|back.jpg,yes`,
    ].join('\n');
    await login(page, ADMIN);
    await page.goto('/admin/products');
    await page.getByRole('link', { name: 'Bulk upload' }).first().click();
    await expect(page).toHaveURL(/\/admin\/import$/);
    await expect(page.getByRole('link', { name: 'Download the template' })).toHaveAttribute(
      'href',
      '/templates/product-upload-template.csv'
    );

    await page.getByLabel('Spreadsheet (.csv)').setInputFiles({ name: 'stock.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await page.getByLabel('Photos').setInputFiles([
      { name: 'front.jpg', mimeType: 'image/jpeg', buffer: await photo('#111111') },
      { name: 'back.jpg', mimeType: 'image/jpeg', buffer: await photo('#444444') },
    ]);
    await page.getByRole('button', { name: 'Check spreadsheet' }).click();
    await expect(page.getByText('Ready to import')).toBeVisible();
    await page.getByRole('button', { name: 'Import 1 products' }).click();
    await expect(page.getByText('Imported 1 new and updated 0 existing product(s)').first()).toBeVisible({ timeout: 30000 });

    // Live in the shop under Men › Clothing › Tracksuits, with both photos.
    await page.goto(`/men/clothing/tracksuits?q=${sku}`);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Tracksuits');
    await page
      .getByRole('link', { name: `E2E Relaxed Tracksuit ${sku}` })
      .first()
      .click();
    await expect(page.getByRole('heading', { name: `E2E Relaxed Tracksuit ${sku}` })).toBeVisible();
    const thumbs = page.getByRole('group', { name: 'Product photos' }).getByRole('button');
    await expect(thumbs).toHaveCount(2);
    await thumbs.nth(1).click();
    await expect(page.getByRole('img', { name: `E2E Relaxed Tracksuit ${sku}` })).toHaveAttribute(
      'src',
      /^\/api\/uploads\/[a-f0-9]{32}\.webp$/
    );
    const loaded = await page
      .getByRole('img', { name: `E2E Relaxed Tracksuit ${sku}` })
      .evaluate((img) => img.complete && img.naturalWidth > 0);
    expect(loaded).toBe(true);
  });

  test('a new admin must set up two-factor, and can sign in with a recovery code', async ({ page, browser }) => {
    await login(page, NEW_ADMIN);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Turn on two-factor sign-in' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Admin sections' })).toHaveCount(0);
    await expect(page.getByAltText('QR code for your authenticator app')).toBeVisible();

    // Scan-free: type the key into "the app".
    const secret = (await page.locator('code').first().textContent()).replace(/\s/g, '');
    await page.getByLabel('Code from your authenticator app').fill(totpCode(secret));
    await page.getByRole('button', { name: 'Turn on' }).click();

    await expect(page.getByRole('heading', { name: 'Save your recovery codes' })).toBeVisible();
    const codes = await page.getByLabel('Recovery codes').locator('code').allTextContents();
    expect(codes).toHaveLength(10);
    const proceed = page.getByRole('button', { name: 'Continue' });
    await expect(proceed).toBeDisabled();
    await page.getByText('I have saved my recovery codes').click();
    await proceed.click();

    await expect(page.getByRole('navigation', { name: 'Admin sections' })).toBeVisible();
    await page.getByRole('navigation', { name: 'Admin sections' }).getByRole('link', { name: 'Security' }).click();
    await expect(page.getByText('Recovery codes left: 10')).toBeVisible();

    // Signing in on another device needs the second step; a recovery code works once.
    const other = await browser.newPage();
    await other.goto('/login');
    await other.getByLabel('Username or email').fill(NEW_ADMIN.username);
    await other.getByLabel('Password').fill(NEW_ADMIN.password);
    await other.getByRole('button', { name: 'LOGIN' }).click();
    await expect(other.getByLabel('Authentication code')).toBeVisible();
    await other.getByRole('button', { name: 'Use a recovery code instead' }).click();
    await other.getByLabel('Recovery code').fill(codes[0]);
    await other.getByRole('button', { name: 'VERIFY' }).click();
    await expect(other).not.toHaveURL(/\/login$/);
    await other.goto('/admin/security');
    await expect(other.getByText('Recovery codes left: 9')).toBeVisible();
  });

  test('admin chooses what the mailing-list offer is on, and switches it off and on', async ({ page, browser }) => {
    await login(page, ADMIN);
    const name = `Offer trainers ${Date.now()}`;
    await createProduct(page.request, { name, price: 80 });
    await page.goto('/admin/mailing-list');
    const percent = page.getByLabel('Percent off');
    // The box itself is hidden behind the switch, so press its label.
    const flip = (from) => page.getByText(`The offer is ${from}`).click();
    const save = async () => {
      const saved = page.waitForResponse((r) => r.url().endsWith('/api/admin/offer') && r.request().method() === 'PUT');
      await page.getByRole('button', { name: 'Save offer' }).click();
      expect((await saved).status()).toBe(200);
    };
    // A new visitor each time: browsers keep the shop's details for a few minutes.
    const shopperSees = async (heading, items) => {
      const shopper = await browser.newPage();
      await shopper.goto('/offer');
      await expect(shopper.getByRole('contentinfo').getByRole('heading', { name: heading })).toBeVisible();
      await expect(shopper.getByRole('main').getByRole('link', { name, exact: true })).toHaveCount(items);
      await shopper.close();
    };

    await page.getByLabel('Add an item').fill(name);
    await page.getByRole('button', { name: `Add ${name}` }).click();
    await expect(page.getByText('£80.00, or £72.00 with a code')).toBeVisible();
    await percent.fill('15');
    await expect(page.getByText('£80.00, or £68.00 with a code')).toBeVisible();
    await save();
    await shopperSees('Sign up for 15% off select items', 2); // the photo and the name
    await flip('on');
    await save();
    await shopperSees('Sign up for new drops and restocks', 0);
    await flip('off');
    await percent.fill('10');
    await save();
    await shopperSees('Sign up for 10% off select items', 2);
  });

  test('admin sets the home page cover images from their own photos', async ({ page, browser }) => {
    await login(page, ADMIN);
    await page.goto('/admin/home');
    await expect(page.getByText('These are the starter cover images.')).toBeVisible();
    const first = page.getByRole('group', { name: 'Cover image 1' });
    await first
      .getByLabel('Photo for cover image 1')
      .setInputFiles({ name: 'restock.jpg', mimeType: 'image/jpeg', buffer: await photo('#222222') });
    await expect(first.getByRole('img', { name: 'Cover image 1 preview' })).toHaveAttribute('src', /^\/api\/uploads\/[a-f0-9]{32}\.webp$/);
    await first.getByRole('textbox', { name: 'Heading', exact: true }).fill('Our shoe restock is here');
    await first.getByLabel('Text under the heading').fill('New pairs this week');
    await first.getByLabel('Button goes to').selectOption({ label: 'Men · Shoes' });
    await page.getByRole('group', { name: 'Cover image 4' }).getByRole('button', { name: 'Remove' }).click();
    // The shop shows them in colour unless this is ticked.
    await expect(page.getByRole('checkbox', { name: 'Show cover images in black and white' })).not.toBeChecked();
    await page.getByRole('button', { name: 'Save cover images' }).click();
    await expect(page.getByText('Home page updated').first()).toBeVisible();

    // Each look at the shop is a new visitor: a browser keeps its copy for a few minutes.
    const visitor = await browser.newPage();
    await visitor.goto('/');
    const featured = visitor.locator('[aria-label="Featured"]');
    await expect(featured.getByRole('heading', { level: 1, name: 'Our shoe restock is here' })).toBeVisible();
    await expect(featured.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/men/shoes');
    const backgrounds = await featured.evaluate((el) =>
      [...el.querySelectorAll('[aria-hidden="true"]')]
        .map((d) => `${getComputedStyle(d).backgroundImage} ${getComputedStyle(d).filter}`)
        .filter((b) => b.includes('url('))
    );
    expect(backgrounds).toHaveLength(3);
    expect(backgrounds[0]).toMatch(/\/api\/uploads\/[a-f0-9]{32}\.webp/);
    expect(backgrounds[0]).not.toContain('grayscale');

    // Back to the starter cover images (other tests expect them).
    await page.goto('/admin/home');
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Use the starter cover images' }).click();
    await expect(page.getByText('Starter cover images restored').first()).toBeVisible();
    const nextVisitor = await browser.newPage();
    await nextVisitor.goto('/');
    await expect(nextVisitor.getByRole('heading', { level: 1, name: 'Footwear, sourced' })).toBeVisible();
  });
});
