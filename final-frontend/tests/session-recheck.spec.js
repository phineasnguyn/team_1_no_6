import { test, expect } from '@playwright/test';

const field = (p) => p.getByLabel('Tên hiển thị', { exact: true });
const focus = (p) => p.evaluate(() => window.dispatchEvent(new Event('focus')));

test.beforeEach(async ({ request }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
});

async function login(p, id) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(id ? 'user' + id + '@example.test' : 'admin001');
  await p.locator('[autocomplete=current-password]').fill(id ? 'User123!' : 'Admin123!');
  await p.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

test.describe('Không có BroadcastChannel', () => {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
      window.BroadcastChannel = undefined;
    });
  });
  test('No01 · thiếu kênh, đổi chủ khi đang xem hồ sơ và một đơn riêng', async ({ page, context }) => {
    await login(page, 1);
    await page.goto('/#/profile');
    await expect(page.getByLabel('Email')).toHaveValue('user1@example.test');
    const orders = await context.newPage();
    await orders.goto('/#/orders');
    await orders.getByText('Chi tiết ↗').first().click();
    await expect(orders.getByText('Lịch sử trạng thái')).toBeVisible();
    const id = new URLSearchParams(new URL(orders.url()).hash.split('?')[1]).get('id');
    expect(id).toMatch(/^\d+$/);
    const tab = await context.newPage();
    await login(tab, 2);
    await Promise.all([focus(page), focus(orders)]);
    for (const p of [page, orders]) {
      await expect(p).toHaveURL(/#\/home$/);
      await expect(p.locator('.account-name')).toHaveText(
        await tab.locator('.account-name').innerText(),
      );
      await expect(p.getByLabel('Email')).toHaveCount(0);
      await expect(p.getByText('Lịch sử trạng thái')).toHaveCount(0);
    }
    expect((await orders.request.get('/api/shop/orders.php?id=' + id)).status()).toBe(404);
  });

  test('No01 · che cả tiêu đề khi xác minh, giữ nháp đúng phiên và bỏ lỗi muộn', async ({ page }) => {
    await login(page, 1);
    await page.goto('/#/profile');
    await field(page).fill('Giữ bản nháp');
    const held = Promise.withResolvers();
    await page.route('**/api/session.php', (route) => held.resolve(route), { times: 1 });
    await focus(page);
    await expect(field(page)).toBeHidden({ timeout: 2500 });
    await expect(page.locator('.account-name')).toBeHidden();
    const old = await held.promise;
    await focus(page);
    await expect(field(page)).toBeVisible();
    await expect(field(page)).toHaveValue('Giữ bản nháp');
    const failed = page.waitForEvent('requestfailed', (r) => r === old.request());
    await old.abort();
    await failed;
    await page.waitForLoadState('networkidle');
    await expect(field(page)).toHaveValue('Giữ bản nháp');
    await expect(page).toHaveURL(/#\/profile$/);
  });

  test('No01 · quay lại trang quản trị từ bộ nhớ trình duyệt khi API mất kết nối', async ({ page }) => {
    await login(page, 0);
    await page.goto('/#/admin/users');
    await expect(page.locator('tbody tr').first()).toBeVisible();
    await page.route('**/api/session.php', (r) => r.abort());
    await page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
    );
    await expect(page).toHaveURL(/#\/login$/);
    await expect(page.locator('tbody tr')).toHaveCount(0);
    await expect(page.locator('.account-name')).toHaveCount(0);
  });

  test('No01 · đăng xuất khi tab hồ sơ không có kênh đồng bộ', async ({ page, context }) => {
    await login(page, 1);
    await page.goto('/#/profile');
    await expect(field(page)).toBeVisible();
    const other = await context.newPage();
    await other.goto('/#/home');
    // The account menu is already mounted while the initial route is still loading.
    await expect(other.locator('h1')).toHaveText('Xin chào');
    await other.locator('.account > button').click();
    await other.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(other).toHaveURL(/#\/login$/);
    await focus(page);
    await expect(page).toHaveURL(/#\/login$/);
    await expect(field(page)).toHaveCount(0);
  });
});
test('No01 · có kênh đồng bộ sẵn nhưng bỏ lỡ thông báo khi trang bị đóng băng', async ({ page }) => {
  await login(page, 1);
  await page.goto('/#/profile');
  await expect(field(page)).toBeVisible();
  // Clearing the browser session models expiry without another tab sending a message.
  await page.context().clearCookies();
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
  );
  await expect(page).toHaveURL(/#\/login$/);
  await expect(field(page)).toHaveCount(0);
  await expect(page.locator('.account-name')).toHaveCount(0);
});
test('No01 · ảnh phóng to cũng phải được che khi xác minh', async ({ page }) => {
  await login(page, 0);
  await page.goto('/#/admin/products');
  await page.locator('button.photo').first().click();
  const modal = page.locator('dialog.zoom[open]');
  await expect(modal).toBeVisible();
  const held = Promise.withResolvers();
  await page.route('**/api/session.php', (r) => held.resolve(r), { times: 1 });
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
  );
  const check = await held.promise;
  await expect(modal).toBeHidden({ timeout: 2000 });
  await check.continue();
  await expect(page.locator('.account-name')).toBeVisible();
});
test('No01 · giỏ được khôi phục sau khi hết phiên', async ({ page }) => {
  await login(page, 1);
  await page.goto('/#/cart');
  await expect(page.locator('h1')).toHaveText('Giỏ hàng');
  await page.waitForLoadState('networkidle');
  await page.context().clearCookies();
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
  );
  await expect(page).toHaveURL(/#\/login$/);
  await expect(page.locator('.account-name')).toHaveCount(0);
});
