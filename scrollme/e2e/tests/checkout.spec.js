const { test, expect } = require('@playwright/test');
const { login, chooseSize, findProduct, createProduct, setOffer, stockOf, fillAddress, lastEmail, money } = require('./helpers');

// Tests share the demo account, so its bag may hold something from the one before.
const emptyBag = async (page) => expect((await page.request.delete('/api/cart/clear')).ok()).toBe(true);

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
    await emptyBag(page);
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

  // Safari does this after a week without a visit. Cookies set by the server stay.
  test("keeps a guest's bag and wishlist when the browser clears the page's storage @phone", async ({ page, request }) => {
    const product = await findProduct(request, 'inStock=true&minPrice=60');
    await addToBag(page, product);
    const kept = page.waitForResponse('**/api/wishlist/guest');
    await page.getByRole('button', { name: 'Add to wishlist' }).click();
    await kept;
    await page.evaluate(() => localStorage.clear());
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Bag, 1 item' }).first()).toBeVisible();
    await page.goto('/wishlist');
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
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
    await expect(other.getByTestId('order-status')).toHaveText('Waiting to be sourced');
  });

  test('joining the mailing list after 40 seconds takes 10% off select items @phone', async ({ page, request }) => {
    const product = await findProduct(request, 'inStock=true&minPrice=60');
    const fullPrice = await createProduct(request, { name: `Full price ${Date.now()}`, price: 55 });
    await setOffer(request, { productIds: [product._id] });
    const email = `joiner${Date.now()}@gmail.com`;
    const offer = page.getByRole('dialog', { name: '10% off select items' });
    await page.clock.install();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Sign up for 10% off select items' })).toBeVisible();
    await page.clock.runFor(38000);
    await expect(offer).toBeHidden();
    await page.clock.runFor(3000);
    await offer.getByLabel('Email').fill(email);
    await offer.getByRole('button', { name: 'Get my 10% off' }).click();
    const joined = page.getByRole('dialog', { name: "You're in" });
    const code = await joined.getByText(/^GIS10-/).textContent();
    const { text } = await lastEmail(request, email, /10% off code/);
    expect(text).toContain(code);
    await joined.getByRole('link', { name: 'See the items' }).click();
    await expect(page).toHaveURL(/\/offer$/);
    await expect(joined).toBeHidden();
    const items = page.getByRole('main');
    await expect(items.getByText(`Your code ${code} is on your bag`)).toBeVisible();
    await expect(items.getByRole('article')).toHaveCount(1);
    await expect(items.getByRole('link', { name: product.name }).first()).toBeVisible();

    // It takes nothing off anything else.
    await addToBag(page, fullPrice);
    await page.goto('/cart');
    await expect(page.getByText(`Code ${code}`)).toBeVisible();
    await expect(page.getByText('None are in your bag yet.', { exact: false })).toBeVisible();
    await expect(page.getByText('Discount', { exact: true })).toBeHidden();

    // 10% tax is set for the tests; delivery is free from £50.
    await addToBag(page, product);
    await page.goto('/checkout');
    await expect(page.getByText(`Code ${code}`)).toBeVisible();
    const discount = Math.round(product.price * 10) / 100;
    const total = Math.round((fullPrice.price + product.price - discount) * 110) / 100;
    await expect(page.getByText(`−${money(discount)}`)).toBeVisible();
    await expect(page.getByTestId('order-total')).toHaveText(money(total));
    await fillAddress(page);
    await page.getByLabel('Email address').fill(email);
    await payWith(page, 'card');
    await fillCard(page, '4242 4242 4242 4242');
    await page.getByRole('button', { name: `Pay ${money(total)}` }).click();
    await expect(page.getByText('Your payment was received')).toBeVisible();
    await expect(page.getByText(`−${money(discount)}`, { exact: true })).toBeVisible();

    // A second code, for the same person: one each, so they can take it off and carry on.
    await page.goto('/');
    await page.clock.runFor(60000);
    await expect(offer).toBeHidden();
    const footer = page.getByRole('contentinfo');
    await footer.getByLabel('Email').fill(email);
    await footer.getByRole('button', { name: 'Subscribe' }).click();
    await expect(footer.getByText(/Your code is GIS10-/)).toBeVisible();
    await addToBag(page, product);
    await page.goto('/checkout');
    await fillAddress(page);
    await page.getByLabel('Email address').fill(email);
    await payWith(page, 'card');
    await expect(page.getByRole('alert').getByText("You've already used one of our codes. Remove it to carry on.").first()).toBeVisible();
    await page.getByRole('button', { name: 'Remove discount code' }).click();
    await expect(page.getByRole('button', { name: 'Have a discount code?' })).toBeVisible();
    await payWith(page, 'card');
    await expect(page.getByLabel('Card number')).toBeVisible();

    // The email's link takes them off the list.
    const link = new URL(text.match(/Unsubscribe: (\S+)/)[1]);
    await page.goto(link.pathname + link.search);
    await page.getByRole('button', { name: 'UNSUBSCRIBE' }).click();
    await expect(page.getByText("You've been unsubscribed.", { exact: false })).toBeVisible();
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
    await expect(page.getByTestId('order-status')).toHaveText('Waiting to be sourced');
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
    await emptyBag(page);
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
