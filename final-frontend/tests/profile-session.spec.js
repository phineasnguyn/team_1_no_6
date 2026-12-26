import { test, expect } from '@playwright/test';

test.use({ trace: 'off' });
const endpoint = '/api/user/profile.php';
const original = 'User123!';
const updated = 'QaUpdated040!';
async function change(p, current) {
  await p.getByLabel('Mật khẩu hiện tại').fill(current);
  await p.getByLabel('Mật khẩu mới', { exact: true }).fill(updated);
  await p.getByLabel('Nhập lại mật khẩu mới').fill(updated);
  const done = p.waitForResponse('**' + endpoint);
  await p.getByRole('button', { name: 'Đổi mật khẩu' }).click();
  return (await done).status();
}
async function restore(request, name) {
  const { data } = await (await request.get('/api/session.php')).json();
  const headers = { 'X-CSRF-Token': data.csrf };
  if (data.actor.name !== name)
    expect((await request.post(endpoint, { headers, multipart: { name } })).status()).toBe(200);
  expect(
    (
      await request.post(endpoint, {
        headers,
        data: { action: 'password', current: updated, password: original, confirm: original },
      })
    ).status(),
  ).toBe(200);
}
for (const fallback of [false, true]) {
  test(
    'No14 · cập nhật đúng một lần sau đổi mật khẩu ở tab khác ' +
      (fallback ? 'khi quay lại' : 'qua kênh'),
    async ({ page, context, request }) => {
      expect(process.env.TEST_DB).toBe('isolated');
      expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
      if (fallback)
        await context.addInitScript(() => {
          window.BroadcastChannel = undefined;
        });
      await page.goto('/#/login');
      await page.locator('[autocomplete=username]').fill('user2@example.test');
      await page.locator('[autocomplete=current-password]').fill(original);
      await page.getByRole('button', { name: 'Đăng nhập' }).click();
      await expect(page.locator('h1')).toHaveText('Xin chào');
      await page.goto('/#/profile');
      const field = page.getByLabel('Tên hiển thị');
      const name = await field.inputValue();
      expect(name).not.toBe('Nháp QA');
      await field.fill('Nháp QA');
      const secret = page.getByLabel('Mật khẩu hiện tại');
      await secret.fill('ChuaGui');
      const second = await context.newPage();
      await second.goto('/#/profile');
      await expect(second.locator('h1')).toHaveText('Hồ sơ');
      if (!fallback)
        await page.evaluate(() => {
          window.signals = [];
          window.observer = new BroadcastChannel('winter-session');
          window.observer.onmessage = (event) => window.signals.push(event.data === 'credentials');
        });
      let writes = 0;
      page.on('request', (r) => {
        if (r.url().endsWith(endpoint) && r.method() === 'POST') writes++;
      });
      expect(await change(second, 'WrongPass1')).toBe(422);
      await expect(secret).toHaveValue('ChuaGui');
      expect(await change(second, original)).toBe(200);
      try {
        await expect(second.getByText('Đã đổi mật khẩu.')).toBeVisible();
        if (fallback) await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        await expect.soft(secret).toHaveValue('');
        await expect(field).toHaveValue('Nháp QA');
        expect(writes).toBe(0);
        const done = page.waitForResponse('**' + endpoint);
        await page.getByRole('button', { name: 'Cập nhật hồ sơ' }).click();
        expect((await done).status()).toBe(200);
        await expect(page.getByText('Đã cập nhật hồ sơ.')).toBeVisible();
        expect(writes).toBe(1);
        if (!fallback) expect(await page.evaluate(() => window.signals)).toEqual([true]);
      } finally {
        await restore(second.request, name);
      }
    },
  );
}
test('No14 · bỏ lỡ tín hiệu thì làm mới sau 403, chỉ lưu lại khi bấm lần nữa', async ({
  page,
  request,
}) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
  let version = 1;
  let denied = false;
  let writes = 0;
  const session = () => ({ actor: { role: 'user', id: 1, name: 'QA' }, csrf: 'qa-' + version });
  await page.route('**/api/session.php', (r) => r.fulfill({ json: { success: true, data: session() } }));
  await page.route('**/api/shop/cart.php', (r) =>
    r.fulfill({ json: { success: true, data: { count: 0 } } }),
  );
  await page.route('**' + endpoint, (r) => {
    writes++;
    if (denied) return r.fulfill({ status: 403, json: { success: false, message: 'Không đủ quyền.' } });
    if (r.request().headers()['x-csrf-token'] !== session().csrf)
      return r.fulfill({ status: 403, json: { success: false, message: 'Phiên cũ' } });
    return r.fulfill({ json: { success: true, data: session() } });
  });
  await page.goto('/#/profile');
  const field = page.getByLabel('Tên hiển thị');
  await field.fill('Nháp mới');
  version++;
  const save = page.getByRole('button', { name: 'Cập nhật hồ sơ' });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('kiểm tra');
  await expect(field).toHaveValue('Nháp mới');
  expect(writes).toBe(1);
  await save.click();
  await expect(page.getByText('Đã cập nhật hồ sơ.')).toBeVisible();
  expect(writes).toBe(2);
  denied = true;
  await save.click();
  await expect(page.getByRole('alert')).toHaveText('Không đủ quyền.');
  expect(writes).toBe(3);
});
test('Đổi phiên · không để lại nháp đăng ký cho phiên khách kế tiếp', async ({
  page,
  context,
  request,
}) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
  await context.addInitScript(() => {
    window.BroadcastChannel = undefined;
  });
  await page.goto('/#/register');
  const field = page.getByLabel('Tên hiển thị');
  await field.fill('Nháp của khách cũ');
  const second = await context.newPage();
  await second.goto('/#/login');
  await second.locator('[autocomplete=username]').fill('user1@example.test');
  await second.locator('[autocomplete=current-password]').fill(original);
  await second.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(second.locator('h1')).toHaveText('Xin chào');
  await second.locator('.account > button').click();
  await second.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(second).toHaveURL(/#\/login$/);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(field).toHaveValue('');
});
test('Đổi phiên · bỏ lỗi mật khẩu trả về trễ', async ({ page, context }) => {
  await context.addInitScript(() => {
    window.BroadcastChannel = undefined;
  });
  let version = 1;
  await page.route('**/api/session.php', (r) =>
    r.fulfill({
      json: {
        success: true,
        data: { actor: { role: 'user', id: 1, name: 'QA' }, csrf: 'qa-' + version },
      },
    }),
  );
  await page.route('**/api/shop/cart.php', (r) =>
    r.fulfill({ json: { success: true, data: { count: 0 } } }),
  );
  const held = Promise.withResolvers();
  await page.route('**' + endpoint, (r) => held.resolve(r));
  await page.goto('/#/profile');
  const field = page.getByLabel('Mật khẩu hiện tại');
  await field.fill('Nháp');
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();
  const old = await held.promise;
  version++;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(field).toHaveValue('');
  await old.fulfill({ status: 422, json: { success: false, errors: { current: 'Lỗi cũ' } } });
  await expect(field).toBeEnabled();
  await expect(page.getByText('Lỗi cũ')).toHaveCount(0);
});
