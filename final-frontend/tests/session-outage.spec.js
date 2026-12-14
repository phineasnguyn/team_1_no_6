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
