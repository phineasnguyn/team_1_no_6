import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

for (const target of ['shop', 'private', 'fresh', 'search', 'other-tab']) {
  test('Thu hồi phiên rồi vào ' + target, async ({ page: p, browser, baseURL }) => {
    expect(process.env.TEST_DB).toBe('isolated');
    expect(['127.0.0.1', 'localhost']).toContain(new URL(baseURL).hostname);
    const check = await p.request.get('/api/session.php', { maxRedirects: 0 });
    expect(check.headers()['x-winter-test']).toBe('isolated');
    await login(p, false);
    await p.goto('/#/cart');
    const link = p.getByRole('link', { name: /Tiếp tục mua hàng/ });
    await expect(link).toBeVisible();
    if (target === 'search') {
      await link.click();
      await expect(p.locator('article').first()).toBeVisible();
    }
    if (target === 'other-tab') {
      await p.goto('/#/?per_page=10&page=1');
      await expect(p.locator('article').first()).toBeVisible();
    }
    const admin = await browser.newPage({ baseURL });
    try {
      await login(admin);
      const { data } = await (await admin.request.get('/api/session.php')).json();
      const manage = async (action) => {
        const r = await admin.request.post('/api/admin/users.php', {
          data: { id: 1, action },
          headers: { 'X-CSRF-Token': data.csrf },
        });
        expect(r.status()).toBe(200);
      };
      await manage('lock');
      try {
        if (target === 'other-tab') {
          const tab = await p.context().newPage();
          await tab.goto('/#/orders');
          await expect(tab.locator('[autocomplete=username]')).toBeVisible();
          await tab.close();
          await button(p, 'Lọc').click();
        }
        if (target === 'search') await button(p, 'Lọc').click();
        if (target === 'shop') await link.click();
        if (target === 'private') await p.goto('/#/orders');
        if (target === 'fresh') {
          const fresh = await p.context().newPage();
          await fresh.goto('/#/');
          await expect(fresh).toHaveURL(/#\/login$/);
          await fresh.close();
        } else {
          await expect(p).toHaveURL(/#\/login$/);
          await expect(p.locator('.account-name')).toHaveCount(0);
        }
        expect((await p.request.get('/api/shop/cart.php')).status()).toBe(401);
      } finally {
        await manage('unlock');
      }
      await p.goto('/?guest=1#/');
      await expect(p.locator('#shop article').first()).toBeVisible();
    } finally {
      await admin.close();
    }
  });
}
for (const width of [390, 1280]) {
  test('Login chung và email quên mật khẩu ' + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 840 });
    await p.goto('/#/login');
    await expect(p.locator('h1')).toHaveText('Đăng nhập');
    await expect(p.locator('a[href="#/register"]')).toHaveCount(0);
    await p.getByRole('link', { name: /Quên mật khẩu/ }).click();
    const field = p.getByLabel('Email', { exact: true });
    for (const [value, message] of [
      ['', 'Hãy nhập email.'],
      ['x@', 'Email không đúng định dạng.'],
    ]) {
      await field.fill(value);
      await button(p, 'Gửi yêu cầu').click();
      await expect(field).toHaveAccessibleDescription(message);
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await expect(p.getByRole('alert')).toHaveCount(1);
    }
    await field.fill('unknown@example.test');
    await expect(p.getByRole('alert')).toHaveCount(0);
    await expect(p.locator('body')).toHaveJSProperty('scrollWidth', width);
  });
}
test('Khách mới xem shop, admin đã có phiên đi login về Home', async ({ page: p }) => {
  await p.goto('/#/');
  await expect(p.locator('#shop article').first()).toBeVisible();
  await login(p);
  await p.goto('/#/login');
  await expect(p).toHaveURL(/#\/home$/);
});
