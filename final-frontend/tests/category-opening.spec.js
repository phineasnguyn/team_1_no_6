import { test, expect } from '@playwright/test';

const list = '/#/admin/categories';
const endpoint = '/api/admin/categories.php?id=';
const add = (p) => p.getByRole('button', { name: '+ Thêm danh mục' });
const name = (p) => p.locator('#category-name');

test.beforeEach(async ({ page, request }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill('admin001');
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.locator('h1')).toHaveText('Xin chào');
});

async function hold(p, id) {
  const held = Promise.withResolvers();
  await p.route(
    '**' + endpoint + id,
    async (route) => {
      const response = await route.fetch();
      held.resolve({ route, response });
    },
    { times: 1 },
  );
  await p.goto(list + '?id=' + id);
  return held.promise;
}
test('No04 · không mở nháp thêm trong khi chờ dữ liệu sửa', async ({ page }) => {
  let writes = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('categories.php')) writes++;
  });
  const { route, response } = await hold(page, 1);
  expect(response.status()).toBe(200);
  if (await add(page).isVisible()) {
    await add(page).click();
    await name(page).fill('Nháp không được mất');
  }
  const hadDraft = await name(page).isVisible();
  await route.fulfill({ response });
  await expect(name(page)).toHaveValue((await response.json()).data.name);
  expect(hadDraft, 'Đã cho nhập nháp rồi thay bằng danh mục cũ').toBe(false);
  expect(writes).toBe(0);
});
test('No04 · lỗi 404 cũ không đẩy bản sửa khác về danh sách', async ({ page }) => {
  const { route, response } = await hold(page, 999999);
  expect(response.status()).toBe(404);
  await page.goto(list + '?id=2');
  await name(page).fill('Nháp số hai');
  const done = page.waitForResponse('**' + endpoint + 999999);
  await route.fulfill({ response });
  await done;
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/categories\?id=2$/);
  await expect(name(page)).toHaveValue('Nháp số hai');
  await expect(page.getByText('Danh mục không tồn tại.')).toHaveCount(0);
});
test('No04 · về danh sách và thêm mới trong khi yêu cầu cũ vẫn chạy', async ({ page }) => {
  const { route, response } = await hold(page, 1);
  await page.goto(list);
  await add(page).click();
  await name(page).fill('Nháp mới');
  await route.fulfill({ response });
  await page.waitForLoadState('networkidle');
  await expect(name(page)).toHaveValue('Nháp mới');
});
for (const failure of ['404', 'network']) {
  test('No04 · mở lại danh sách sau lỗi ' + failure, async ({ page }) => {
    if (failure === 'network') await page.route('**' + endpoint + 999999, (r) => r.abort());
    await page.goto(list + '?id=999999');
    await expect(page).toHaveURL(/categories$/);
    await expect(page.locator('.toast')).toBeVisible();
    await add(page).click();
    await expect(name(page)).toHaveValue('');
  });
}
test('No04 · URL có dấu gạch cuối, đổi mã vẫn mở đúng mục', async ({ page }) => {
  const second = (await (await page.request.get(endpoint + 2)).json()).data;
  await page.goto(list + '/?id=1');
  await expect(name(page)).toBeVisible();
  await page.goto(list + '/?id=2');
  await expect(name(page)).toHaveValue(second.name);
});
test('No04 · xác nhận chỉ xem trước, sửa lại rồi lưu đúng một danh mục', async ({ page }) => {
  const path = '/api/admin/categories.php';
  const headers = {
    'X-CSRF-Token': (await (await page.request.get('/api/session.php')).json()).data.csrf,
  };
  const post = (data) => page.request.post(path, { headers, data });
  const initial = { name: 'QA040-' + Date.now(), sort_order: 15, visible_flag: 1 };
  const created = await post(initial);
  expect(created.status()).toBe(200);
  const { id } = (await created.json()).data;
  const read = async () => (await (await page.request.get(endpoint + id)).json()).data;
  try {
    await page.goto(list + '?id=' + id);
    await expect(name(page)).toHaveValue(initial.name);
    const next = initial.name + ' mới';
    await name(page).fill(next);
    await page.getByLabel('Thứ tự hiển thị').fill('123');
    await page.getByRole('checkbox', { name: 'Hiển thị' }).uncheck();
    const preview = page.getByRole('button', { name: 'Xác nhận' });
    await preview.click();
    await expect(page.getByText('Đang ẩn')).toBeVisible();
    expect(await read()).toMatchObject(initial);
    await page.getByRole('button', { name: 'Sửa lại' }).click();
    await expect(name(page)).toHaveValue(next);
    await preview.click();
    await page.getByRole('button', { name: 'Lưu danh mục' }).click();
    await expect(page.getByText('Đã lưu danh mục thành công.')).toBeVisible();
    expect(await read()).toMatchObject({ id, name: next, sort_order: 123, visible_flag: 0 });
    await page.getByRole('button', { name: 'Về danh sách' }).click();
    await expect(page).toHaveURL(/categories$/);
    await expect(add(page)).toBeVisible();
  } finally {
    expect((await post({ action: 'delete', id })).status()).toBe(200);
  }
});
for (const query of ['id=1&id=2', 'id=', 'id']) {
  test('No04 · không tự chọn danh mục khi URL sai ' + query, async ({ page }) => {
    await page.goto(list + '?' + query);
    await expect(page).toHaveURL(/categories$/);
    await expect(add(page)).toBeVisible();
    await expect(name(page)).toHaveCount(0);
  });
}
async function deferNavigation(page, id) {
  await page.evaluate((value) => {
    const send = window.fetch;
    window.fetch = async (...args) => {
      if (!String(args[0]).endsWith('/session.php')) return send(...args);
      window.fetch = send;
      const response = await send(...args);
      await new Promise((resolve) => {
        window.resumeGuard = resolve;
      });
      return response;
    };
    location.hash = '/admin/categories?id=' + value;
  }, id);
  await page.waitForFunction(() => typeof window.resumeGuard === 'function');
  return () => page.evaluate(() => window.resumeGuard());
}
test('No04 · đang kiểm phiên cho mã mới thì lỗi cũ không được đổi URL', async ({ page }) => {
  const { route, response } = await hold(page, 999999);
  const guard = await deferNavigation(page, 2);
  const done = page.waitForResponse('**' + endpoint + 999999);
  await route.fulfill({ response });
  await done;
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  await guard();
  await expect(name(page)).toBeVisible();
  await expect(page).toHaveURL(/categories\?id=2$/);
});
test('No04 · đang kiểm phiên cho mã mới thì không gửi lệnh ghi mã cũ', async ({ page }) => {
  await page.goto(list + '?id=1');
  await page.getByRole('button', { name: 'Xác nhận' }).click();
  const save = page.getByRole('button', { name: 'Lưu danh mục' });
  await expect(save).toBeVisible();
  let attempts = 0;
  await page.route('**/api/admin/categories.php', (r) => {
    attempts++;
    return r.fulfill({ json: { success: true, data: {} } });
  });
  const guard = await deferNavigation(page, 2);
  await page.evaluate(() => document.querySelector('.category-panel form')?.requestSubmit());
  await guard();
  await expect(name(page)).toBeVisible();
  await expect(page).toHaveURL(/categories\?id=2$/);
  expect(attempts).toBe(0);
});
test('No04 · quay lại đúng địa chỉ khi yêu cầu mở trước đã bị bỏ', async ({ page }) => {
  const { route, response } = await hold(page, 1);
  const guard = await deferNavigation(page, 2);
  const done = page.waitForResponse('**' + endpoint + 1);
  await route.fulfill({ response });
  await done;
  await page.evaluate(() => {
    location.hash = '/admin/categories?id=1';
  });
  await expect(name(page)).toHaveValue((await response.json()).data.name);
  await guard();
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/categories\?id=1$/);
});
