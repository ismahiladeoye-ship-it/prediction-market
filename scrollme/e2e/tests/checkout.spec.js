const { test, expect } = require('@playwright/test');
const { login, chooseSize, findProduct, createProduct, stockOf, fillAddress, lastEmail, money } = require('./helpers');

const addToBag = async (page, product) => {
  await page.goto(`/${product.category}/${product._id}`);
  if (product.sizes.length) await chooseSize(page, product.sizes[0]);
  await page.getByRole('button', { name: 'ADD TO BAG' }).click();
  await expect(page.getByText('Added to your bag.')).toBeVisible();
};

// Chooses a way to pay in the sheet that opens after PLACE ORDER.
const payWith = async (page, method) => {
  await page.getByRole('button', { name: 'PLACE ORDER' }).click();
  const sheet = page.getByRole('dialog', { name: 'Secure Payment' });
  await sheet.getByTestId(`pay-option-${method}`).click();
  await sheet.getByRole('button', { name: 'Confirm' }).click();
};
const fillCard = async (page, number) => {
  await page.getByLabel('Card number').fill(number);
  await page.getByLabel('Expiry').fill('12/34');
  await page.getByLabel('Security code').fill('123');
  await page.getByLabel('Name on card').fill('Ada Lovelace');
};

test.describe('cart and checkout', () => {
  test('cart totals come from the server and quantity updates', async ({ page, request }) => {
    const product = await findProduct(request, 'inStock=true&minPrice=100&maxPrice=500');
    await login(page);
    await page.goto('/cart');
    // Start from an empty cart.
    for (const btn of await page.getByRole('button', { name: 'Remove' }).all()) await btn.click();
    await addToBag(page, product);

    await page.goto('/cart');
    await expect(page.getByText(product.name)).toBeVisible();
    const subtotal = product.price;
    await expect(page.getByText(money(subtotal)).first()).toBeVisible();
    await page.getByRole('button', { name: 'Increase quantity' }).click();
    await expect(page.getByLabel('Quantity', { exact: true })).toHaveText('2');
    // subtotal x2, 10% tax (set for the tests), free delivery from £50
    const total = subtotal * 2 + Math.round(subtotal * 2 * 0.1 * 100) / 100;
    await expect(page.getByText(money(total))).toBeVisible();
    await expect(page.getByText('Free', { exact: true })).toBeVisible();
  });

  test('requires a size before adding to the bag', async ({ page, request }) => {
    const product = await findProduct(request, 'inStock=true&category=clothing&subcategory=t-shirts');
    await page.goto(`/${product.category}/${product._id}`);
    await page.getByRole('button', { name: 'ADD TO BAG' }).click();
    await expect(page.getByText('Please choose a size.')).toBeVisible();
  });

  test('buys without an account, and opens the order from the emailed link @phone', async ({ page, request, browser }) => {
    const product = await findProduct(request, 'inStock=true&minPrice=60');
    const email = `guest${Date.now()}@gmail.com`;
    await addToBag(page, product);
    // The bag is still there on the next visit.
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Bag, 1 item' }).first()).toBeVisible();
    await page.goto('/checkout');

    await fillAddress(page);
    await page.getByRole('button', { name: 'PLACE ORDER' }).click();
    await expect(page.getByText('Enter your email address, e.g. name@example.com')).toBeVisible();
    await page.getByLabel('Email address').fill(email.replace('gmail', 'gmial'));
    await page.getByLabel('City').click();
    await page.getByRole('button', { name: email }).click();
    await expect(page.getByLabel('Email address')).toHaveValue(email);

    await payWith(page, 'card');
    await fillCard(page, '4242 4242 4242 4242');
    await page.getByRole('button', { name: /^Pay / }).click();
    await expect(page.getByText('Your payment was received')).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
    const orderUrl = page.url().split('?')[0];
    await expect(page.getByRole('link', { name: 'Bag, 0 items' }).first()).toBeVisible();

    // Someone else can't open the order from its address, only from the email.
    const other = await browser.newPage();
    await other.goto(orderUrl);
    await expect(other.getByRole('heading', { name: 'Order not found' })).toBeVisible();
    const { text } = await lastEmail(request, email, /Order confirmed/);
    await other.goto(text.match(/View your order: (\S+)/)[1]);
    await expect(other).toHaveURL(orderUrl);
    await expect(other.getByTestId('order-status')).toHaveText('Paid');
  });

  test('signing in half-way keeps the bag and comes back to checkout', async ({ page, request }) => {
    const product = await findProduct(request, 'inStock=true&minPrice=60');
    await addToBag(page, product);
    await page.goto('/checkout');
    await page.getByRole('link', { name: 'Sign in', exact: true }).click();
    await page.getByLabel('Username or email').fill('janesmith');
    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'LOGIN' }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByText(product.name)).toBeVisible();
    await expect(page.getByText("We'll send your confirmation and tracking to jane@example.com")).toBeVisible();
    await page.request.delete('/api/cart/clear');
  });

  test('full purchase with card: validation, decline, success, history and stock @phone', async ({ page, request }) => {
    const product = await findProduct(request, 'inStock=true&minPrice=200');
    const before = await stockOf(request, product._id);
    await login(page);
    await addToBag(page, product);
    await page.goto('/checkout');

    // Address validation
    await page.getByRole('button', { name: 'PLACE ORDER' }).click();
    await expect(page.getByText('Enter a valid phone number')).toBeVisible();
    await fillAddress(page);

    // Payment method sheet
    await page.getByRole('button', { name: 'PLACE ORDER' }).click();
    const sheet = page.getByRole('dialog', { name: 'Secure Payment' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText('Your payment is 100% secure')).toBeVisible();
    await expect(sheet.getByText('PayPal', { exact: true })).toBeVisible();
    await sheet.getByTestId('pay-option-card').click();
    await sheet.getByRole('button', { name: 'Confirm' }).click();

    // Test-mode card page
    await expect(page).toHaveURL(/\/checkout\/mock\?order=/);
    await fillCard(page, '4000 0000 0000 0002');
    await page.getByRole('button', { name: /^Pay / }).click();
    await expect(page.getByText('Your card was declined')).toBeVisible();
    await page.getByLabel('Card number').fill('4242 4242 4242 4242');
    await page.getByRole('button', { name: /^Pay / }).click();

    await expect(page).toHaveURL(/\/orders\/.+checkout=success/);
    await expect(page.getByText('Your payment was received')).toBeVisible();
    await expect(page.getByTestId('order-status')).toHaveText('Paid');
    const orderNumber = (await page.getByRole('heading', { name: /^ORDER GIS-/ }).textContent()).replace('ORDER ', '').trim();

    await page.goto('/account');
    await expect(page.getByText(orderNumber)).toBeVisible();

    expect(await stockOf(request, product._id)).toBe(before - 1);

    // The purchased line left the cart.
    await page.goto('/cart');
    await expect(page.getByText('Your bag is empty.')).toBeVisible();
  });

  test('pays with PayPal and can cancel an unpaid order', async ({ page, request }) => {
    // Under £50, so that delivery is charged.
    const product = await createProduct(request, { name: `E2E Basic Tee ${Date.now()}`, price: 35.5 });
    await login(page);
    await page.goto('/cart');
    for (const btn of await page.getByRole('button', { name: 'Remove' }).all()) await btn.click();
    await addToBag(page, product);

    // £2.99 delivery and a nudge towards free delivery.
    await page.goto('/cart');
    await expect(page.getByText(`Spend ${money(50 - product.price)} more for free UK delivery`)).toBeVisible();
    await expect(page.getByText(money(2.99), { exact: true })).toBeVisible();

    await page.goto('/checkout');
    await fillAddress(page);
    // Standard delivery only (express is not offered by default).
    await expect(page.getByRole('radio', { name: /Standard delivery.*£2\.99/ })).toBeChecked();
    await expect(page.getByRole('radio', { name: /Express/ })).toHaveCount(0);
    await payWith(page, 'paypal');
    await expect(page.getByRole('button', { name: 'Pay with PayPal' })).toBeVisible();

    // Walk away, then cancel from the order page.
    await page.getByRole('link', { name: 'Cancel and return to the store' }).click();
    await expect(page.getByText('Payment was not completed')).toBeVisible();
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'CANCEL ORDER' }).click();
    await expect(page.getByTestId('order-status')).toHaveText('Cancelled');
  });
});
