const { test, expect } = require('@playwright/test');
const { login, emailedCode } = require('./helpers');

test.describe('accounts', () => {
  test('registers, confirms the emailed code, stays signed in after reload, and logs out', async ({ page, request }) => {
    const id = Date.now();
    const email = `grace${id}@example.com`;
    await page.goto('/register');
    await page.getByLabel('First name').fill('Grace');
    await page.getByLabel('Last name').fill('Hopper');
    await page.getByLabel('Username').fill(`grace${id}`);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('Str0ng!Passw0rd');
    await page.getByLabel('Confirm password').fill('Str0ng!Passw0rd');
    await page.getByRole('button', { name: 'CREATE' }).click();

    await expect(page.getByRole('heading', { name: 'CONFIRM YOUR EMAIL' })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
    const code = await emailedCode(request, email, /confirmation code/);
    await page.getByLabel('6-digit code').fill(code === '000000' ? '111111' : '000000');
    await page.getByRole('button', { name: 'CONFIRM EMAIL' }).click();
    await expect(page.getByRole('alert')).toContainText('That code is wrong or has expired');
    await page.getByLabel('6-digit code').fill(code);
    await page.getByRole('button', { name: 'CONFIRM EMAIL' }).click();
    await expect(page.getByRole('link', { name: 'Account', exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('link', { name: 'Account', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
    // The server session is gone too: a protected page sends us to sign in.
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('rejects a weak password before submitting', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('First name').fill('Weak');
    await page.getByLabel('Last name').fill('Password');
    await page.getByLabel('Username').fill('weakpw');
    await page.getByLabel('Email').fill('weak@example.com');
    await page.getByLabel('Password', { exact: true }).fill('password');
    await page.getByLabel('Confirm password').fill('password');
    await page.getByRole('button', { name: 'CREATE' }).click();
    await expect(page.getByText(/^Password needs a capital letter/)).toBeVisible();
    await expect(page.locator('form [role=alert]')).toContainText('marked in red');
    await expect(page.getByLabel('Password', { exact: true })).toBeFocused();
  });

  test('explains a rejected sign-up under each box and accepts phone apostrophes', async ({ page }) => {
    const id = Date.now();
    await page.goto('/register');
    // Guidance sits under each box; the password checklist ticks off as you type.
    await expect(page.getByText('No spaces or @')).toBeVisible();
    await page.getByLabel('First name').fill('Shaq');
    await page.getByLabel('Last name').fill('O’Neal');
    await page.getByLabel('Username').fill(`shaq${id}@example.com`);
    await page.getByLabel('Email').fill(`shaq${id}@example.com`);
    await page.getByLabel('Password', { exact: true }).fill('Str0ng!Passw0rd');
    await expect(page.getByRole('list', { name: 'Your password needs' }).getByText('(done)')).toHaveCount(5);
    await page.getByLabel('Confirm password').fill('Str0ng!Passw0rd');
    await expect(page.getByText('Passwords match.')).toBeVisible();
    await page.getByRole('button', { name: 'CREATE' }).click();
    // The problem is shown under the box itself, which is outlined in red.
    await expect(page.getByText('Use a username here, not your email address')).toBeVisible();
    await expect(page.getByLabel('Username')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('form [role=alert]')).toContainText('marked in red');

    await page.getByLabel('Username').fill(`shaq${id}`);
    await page.getByRole('button', { name: 'CREATE' }).click();
    // Confirming the email can wait, but the account page asks for it.
    await expect(page.getByRole('heading', { name: 'CONFIRM YOUR EMAIL' })).toBeVisible();
    await page.getByRole('link', { name: 'skip for now' }).click();
    await expect(page.getByRole('link', { name: 'Account', exact: true })).toBeVisible();
    await page.goto('/account');
    await expect(page.getByText('Please confirm your email address.')).toBeVisible();
    await page.getByRole('link', { name: 'Enter the code' }).click();
    await expect(page.getByRole('heading', { name: 'CONFIRM YOUR EMAIL' })).toBeVisible();
  });

  test('resets a forgotten password with an emailed code', async ({ page, request }) => {
    const id = Date.now();
    const email = `ada${id}@example.com`;
    const res = await request.post('/api/auth/register', {
      data: { firstName: 'Ada', lastName: 'Byron', username: `ada${id}`, email, password: 'Old!Passw0rd', confirmPassword: 'Old!Passw0rd' },
    });
    expect(res.status()).toBe(201);

    await page.goto('/login');
    await page.getByRole('link', { name: 'FORGOTTEN YOUR PASSWORD?' }).click();
    // The sign-in page has an email box too, so wait for this page first.
    await expect(page.getByRole('heading', { name: 'RESET PASSWORD' })).toBeVisible();
    await page.getByLabel('Email').fill(email);
    await page.getByRole('button', { name: 'SEND CODE' }).click();
    await expect(page.getByRole('status')).toContainText(`If ${email} has an account, we have sent it a 6-digit code`);

    const code = await emailedCode(request, email, /password reset code/);
    await page.getByLabel('6-digit code').fill(code);
    await page.getByLabel('New password', { exact: true }).fill('New!Passw0rd');
    await expect(page.getByRole('list', { name: 'Your password needs' }).getByText('(done)')).toHaveCount(5);
    await page.getByLabel('Confirm new password').fill('New!Passw0rd');
    await page.getByRole('button', { name: 'CHANGE PASSWORD' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // The old password no longer works; the new one does.
    await page.getByLabel('Username or email').fill(email);
    await page.getByLabel('Password').fill('Old!Passw0rd');
    await page.getByRole('button', { name: 'LOGIN' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Invalid username or password' })).toBeVisible();
    await page.getByLabel('Password').fill('New!Passw0rd');
    await page.getByRole('button', { name: 'LOGIN' }).click();
    await expect(page).not.toHaveURL(/\/login$/);
  });

  test('shows an error for wrong credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Username or email').fill('johndoe');
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'LOGIN' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Invalid username or password' })).toBeVisible();
  });

  test('returns to the requested page after signing in', async ({ page }) => {
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel('Username or email').fill('johndoe');
    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'LOGIN' }).click();
    await expect(page).toHaveURL(/\/account$/);
  });

  test('guest wishlist is merged into the account on sign-in', async ({ page, request }) => {
    const res = await request.get('/api/product/list?limit=1&sort=price_desc');
    const product = (await res.json()).products[0];
    await page.goto(`/${product.category}/${product._id}`);
    const kept = page.waitForResponse('**/api/wishlist/guest');
    await page.getByRole('button', { name: 'Add to wishlist' }).click();
    await kept;
    await login(page);
    await page.goto('/wishlist');
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  });
});
