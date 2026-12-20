import { test, expect } from '@playwright/test';

test('A01-3 session outage keeps restricted screens closed', async ({ page }) => {
  const adminRequests = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/admin/')) adminRequests.push(r.url());
  });
  await page.route('**/api/session.php', (route) => route.abort());
  await page.goto('/#/admin/categories');
  await expect(page).toHaveURL(/#\/login$/);
  await expect(page.locator('[autocomplete=username]')).toBeVisible();
  await expect(page.getByText('+ Thêm danh mục')).toHaveCount(0);
  expect(adminRequests).toHaveLength(0);
  await page.goto('/#/home');
  await expect(page).toHaveURL(/#\/login$/);
  await page.goto('/#/');
  await expect(page.locator('#shop article')).toHaveCount(10);
  await page.unroute('**/api/session.php');
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill('admin001');
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/home$/);
});

test('A01-4 cart outage does not discard a verified session', async ({ page }) => {
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill('user1@example.test');
  await page.locator('[autocomplete=current-password]').fill('User123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/home$/);
  await page.route('**/api/shop/cart.php', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Xin chào' })).toBeVisible();
  await expect(page.locator('.account-name')).toHaveText('Minh Anh');
  await expect(page).toHaveURL(/#\/home$/);
  await page.goto('/#/admin/categories');
  await expect(page).toHaveURL(/#\/login$/);
  await page.goto('/#/home');
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByRole('heading', { name: 'Xin chào' })).toBeVisible();
  await page.route('**/api/session.php', (route) => route.abort());
  await page.reload();
  await expect(page).toHaveURL(/#\/login$/);
});

test('A01-5 cart permission change closes the old user view', async ({ page }) => {
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill('user1@example.test');
  await page.locator('[autocomplete=current-password]').fill('User123!');
  await page.route('**/api/shop/cart.php', (r) =>
    r.fulfill({ status: 403, json: { success: false, message: 'Forbidden' } }),
  );
  const response = page.waitForResponse('**/api/shop/cart.php');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await response;
  await expect(page.locator('[autocomplete=username]')).toBeVisible();
  await expect(page.locator('.account-name')).toHaveCount(0);
  await page.goto('/#/cart');
  await expect(page).toHaveURL(/#\/login$/);
});

test('A01-6 old session outage does not revoke a newer navigation', async ({ page }) => {
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill('admin001');
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/home$/);
  const blocked = Promise.withResolvers();
  await page.route('**/api/session.php', (route) => blocked.resolve(route), { times: 1 });
  await page.goto('/#/admin/categories');
  const stale = await blocked.promise;
  await page.goto('/#/admin/products');
  await expect(page.locator('main')).toContainText('sản phẩm');
  const failure = page.waitForEvent('requestfailed', (req) => req === stale.request());
  await stale.abort();
  await failure;
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await expect(page.locator('.account-name')).toBeVisible();
  await expect(page).toHaveURL(/#\/admin\/products$/);
});
