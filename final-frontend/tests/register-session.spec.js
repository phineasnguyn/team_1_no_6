import { test, expect } from '@playwright/test';

async function fill(page) {
  await page.goto('/#/register');
  await page.getByLabel('Tên hiển thị').fill('Tên đang nhập');
  await page.getByLabel('Email').fill('demo-registration-040@example.test');
  for (const input of await page.locator('input[type=password]').all()) await input.fill('Register123!');
}

test.beforeEach(async ({ request }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
});
for (const admin of [false, true]) {
  test(
    'No12 · đăng nhập ở tab khác khi đang ' + (admin ? 'xác nhận' : 'nhập') + ' đăng ký',
    async ({ page, context }) => {
      let calls = 0;
      page.on('request', (r) => {
        if (r.url().endsWith('/user/register.php')) calls++;
      });
      await fill(page);
      if (admin) {
        await page.getByRole('button', { name: 'Xác nhận' }).click();
        await expect(page.locator('h1')).toHaveText('Xác nhận thông tin');
      }
      const second = await context.newPage();
      await second.goto('/#/login');
      await second.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
      await second.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
      await second.getByRole('button', { name: 'Đăng nhập' }).click();
      await expect(second.locator('h1')).toHaveText('Xin chào');
      await expect(page).toHaveURL(admin ? /#\/home$/ : /#\/profile$/);
      await expect(page.locator('h1')).toHaveText(admin ? 'Xin chào' : 'Hồ sơ');
      await expect(page.getByLabel('Nhập lại mật khẩu', { exact: true })).toHaveCount(0);
      expect(calls).toBe(admin ? 1 : 0);
    },
  );
}
test('No12 · thiếu kênh giữ nháp của khách và về hồ sơ khi quay lại sau đăng nhập', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    window.BroadcastChannel = undefined;
  });
  await fill(page);
  const focus = () => page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const confirmed = page.waitForResponse('**/api/session.php', { timeout: 4000 });
  await focus();
  await confirmed;
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Tên đang nhập');
  const second = await context.newPage();
  await second.goto('/#/login');
  await second.locator('[autocomplete=username]').fill('user1@example.test');
  await second.locator('[autocomplete=current-password]').fill('User123!');
  await second.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(second.locator('h1')).toHaveText('Xin chào');
  await focus();
  await expect(page).toHaveURL(/#\/profile$/);
  await expect(page.getByLabel('Email')).toHaveValue('user1@example.test');
});

test('No12 · không gửi nháp trong lúc kiểm tra lại phiên', async ({ context, page }) => {
  await context.addInitScript(() => {
    window.BroadcastChannel = undefined;
  });
  let writes = 0;
  await page.route('**/api/user/register.php', (r) => {
    writes++;
    return r.fulfill({ json: { success: true, data: null } });
  });
  await fill(page);
  const held = Promise.withResolvers();
  await page.route('**/api/session.php', (r) => held.resolve(r), { times: 1 });
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
    document.querySelector('main form').requestSubmit();
  });
  await expect(page.locator('main')).toBeHidden({ timeout: 2000 });
  await (await held.promise).continue();
  await expect(page.locator('h1')).toHaveText('Đăng ký');
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Tên đang nhập');
  expect(writes).toBe(0);
});
