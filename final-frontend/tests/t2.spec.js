import { test, expect } from '@playwright/test';
test('T2 · public catalog and categories', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('article')).toHaveCount(10);
  await expect(page.getByText('Áo khoác mẫu nội bộ')).toHaveCount(0);
  await page.getByLabel('Tìm sản phẩm').fill('Ivory');
  await page.getByLabel('Tìm kiếm', { exact: true }).click();
  await expect(page.locator('article')).toHaveCount(1);
  await page.getByRole('link', { name: 'Đăng nhập' }).click();
  await page.locator('[autocomplete=username]').fill('admin001');
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.getByText('Quản lý danh mục', { exact: false }).click();
  await page.getByText('+ Thêm danh mục').click();
  const name = 'QA ' + Date.now();
  await page.getByLabel('Tên danh mục').fill(name);
  await page.getByRole('button', { name: 'Xác nhận' }).click();
  await page.getByRole('button', { name: 'Lưu danh mục' }).click();
  await page.getByText('Về danh sách').click();
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await row.getByText('Xóa').click();
  await expect(row).toHaveCount(0);
  await page.getByText('admin001').click();
  await page.getByText('Đăng xuất').click();
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

async function signIn(page, admin) {
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await page.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/home$/);
}

test('A01 · admin returns home on login navigation and direct load', async ({ page }) => {
  await signIn(page, true);
  await page.getByRole('link', { name: /Quản lý danh mục/ }).click();
  await expect(page).toHaveURL(/#\/admin\/categories$/);
  await page.goto('/#/login');
  await expect(page).toHaveURL(/#\/home$/);
  // A new document must recover the current role from PHP before routing.
  await page.goto('/?reload=1#/login');
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByRole('link', { name: /Quản lý danh mục/ })).toBeVisible();
  await page.goto('/#/cart');
  await expect(page).toHaveURL(/#\/home$/);
  await page.goto('/?alias=1#/Login/');
  await expect(page).toHaveURL(/#\/home$/);
});

for (const width of [1280, 390]) {
  for (const admin of [true, false]) {
    const name = admin ? 'admin001' : 'Minh Anh';
    test('A01 · ' + name + ' · header and logout at ' + width, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/#/admin/categories');
      await expect(page).toHaveURL(/#\/login$/);
      await signIn(page, admin);
      const header = page.getByRole('banner');
      const toggle = header.getByRole('button', { name });
      const menu = header.locator('.dropdown');
      await expect(toggle).toBeVisible();
      const label = toggle.locator('.account-name');
      expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(page.getByRole('main')).not.toContainText(name);
      await expect(page.getByRole('link', { name: /Quản lý danh mục/ })).toHaveCount(admin ? 1 : 0);
      const avatar = toggle.locator('svg, img').first();
      await expect(avatar).toHaveCSS('width', '32px');
      await expect(avatar).toHaveCSS('height', '32px');
      await toggle.click();
      await expect(menu.locator('small')).toHaveText(/^Đăng nhập · \d{4}-\d\d-\d\d \d\d:\d\d$/);
      await expect(menu.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
      if (admin) await expect(menu.getByRole('link')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ path: testInfo.outputPath('header.png') });
      await page.locator('.ribbon').click();
      await expect(menu).toBeHidden();
      if (!admin) {
        await page.goto('/#/admin/categories');
        await expect(page).toHaveURL(/#\/login$/);
        await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
      }
      await toggle.click();
      await menu.getByRole('button', { name: 'Đăng xuất' }).click();
      await expect(toggle).toHaveCount(0);
      await expect(page).toHaveURL(/#\/login$/);
      await page.goto('/?signedOut=1#/admin/categories');
      await expect(page).toHaveURL(/#\/login$/);
      await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
      await expect(header.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();
    });
  }
}
