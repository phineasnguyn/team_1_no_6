import { test, expect } from '@playwright/test';
const list = '/#/admin/products';
const endpoint = '/api/admin/products.php?id=';
const name = (p) => p.getByLabel('Tên sản phẩm', { exact: true });
const get = async (p, id) => (await (await p.request.get(endpoint + id)).json()).data;
const button = (p, name) => p.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page, request }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill('admin001');
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await button(page, 'Đăng nhập').click();
  await expect(page.locator('h1')).toHaveText('Xin chào');
});
for (const path of [list, list + '/', list.toUpperCase() + '/']) {
  test('No07 · đổi mã và xem trước đúng sản phẩm ở ' + path, async ({ page }) => {
    const first = await get(page, 1),
      second = await get(page, 2);
    await page.goto(path + '?id=1');
    await expect(name(page)).toHaveValue(first.name);
    await page.goto(path + '?id=2');
    await expect(name(page)).toHaveValue(second.name);
    const preview = page.waitForRequest('**/api/admin/products.php');
    await button(page, 'Xác nhận').click();
    const body = (await preview).postData();
    expect(body).toMatch(/name="id"\r\n\r\n2\r\n/);
    expect(body).toMatch(/name="preview"\r\n\r\n1\r\n/);
    await expect(page.locator('dl')).toContainText(second.name);
    await page.goBack();
    await expect(name(page)).toHaveValue(first.name);
  });
}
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
test('No07 · bỏ lỗi cũ sau khi mở nháp khác', async ({ page }) => {
  const { route, response } = await hold(page, 999999);
  expect(response.status()).toBe(404);
  await page.goto(list + '?id=2');
  await name(page).fill('Nháp hai');
  await route.fulfill({ response });
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/products\?id=2$/);
  await expect(name(page)).toHaveValue('Nháp hai');
  await expect(page.locator('.toast')).toHaveCount(0);
});
for (const query of ['id=', 'id=1&id=2', 'id=999999', 'id=wrong']) {
  test('No07 · mở thất bại và quay lại danh sách ' + query, async ({ page }) => {
    await page.goto(list + '?' + query);
    await expect(page).toHaveURL(/products$/);
    await expect(button(page, '+ Thêm sản phẩm')).toBeVisible();
    await expect(name(page)).toHaveCount(0);
  });
}
test('No07 · từ chối dữ liệu chi tiết khác mã', async ({ page }) => {
  const other = await get(page, 2);
  await page.route('**' + endpoint + 1, (r) => r.fulfill({ json: { success: true, data: other } }));
  await page.goto(list + '?id=1');
  await expect(page).toHaveURL(/products$/);
  await expect(name(page)).toHaveCount(0);
});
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
    location.hash = '/admin/products?id=' + value;
  }, id);
  await page.waitForFunction(() => typeof window.resumeGuard === 'function');
  return () => page.evaluate(() => window.resumeGuard());
}
test('No07 · đang kiểm phiên cho mã mới thì lỗi cũ không được đổi URL', async ({ page }) => {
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
  await expect(page).toHaveURL(/products\?id=2$/);
});
test('No07 · đang kiểm phiên cho mã mới thì không gửi lệnh ghi mã cũ', async ({ page }) => {
  await page.goto(list + '?id=1');
  await page.getByRole('button', { name: 'Xác nhận' }).click();
  const save = page.getByRole('button', { name: 'Lưu sản phẩm' });
  await expect(save).toBeVisible();
  let attempts = 0;
  await page.route('**/api/admin/products.php', (r) => {
    attempts++;
    return r.fulfill({ json: { success: true, data: {} } });
  });
  const guard = await deferNavigation(page, 2);
  await page.evaluate(() => document.querySelector('main form')?.requestSubmit());
  await guard();
  await expect(name(page)).toBeVisible();
  await expect(page).toHaveURL(/products\?id=2$/);
  expect(attempts).toBe(0);
});
test('No07 · quay lại đúng địa chỉ khi yêu cầu mở trước đã bị bỏ', async ({ page }) => {
  const { route, response } = await hold(page, 1);
  const guard = await deferNavigation(page, 2);
  const done = page.waitForResponse('**' + endpoint + 1);
  await route.fulfill({ response });
  await done;
  await page.evaluate(() => {
    location.hash = '/admin/products?id=1';
  });
  await expect(name(page)).toHaveValue((await response.json()).data.name);
  await guard();
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/products\?id=1$/);
});

test('No07 · quay về cùng mã không nhận dữ liệu của lượt cũ', async ({ page }) => {
  const { route, response } = await hold(page, 1);
  await page.goto(list + '?id=2');
  await expect(name(page)).toHaveValue((await get(page, 2)).name);
  await page.goto(list + '?id=1');
  await name(page).fill('Tên đang sửa');
  await route.fulfill({ response });
  await page.waitForLoadState('networkidle');
  await expect(name(page)).toHaveValue('Tên đang sửa');
});
test('No07 · lỗi mạng khi mở chi tiết phục hồi về danh sách', async ({ page }) => {
  await page.route('**' + endpoint + 1, (r) => r.abort());
  await page.goto(list + '?id=1');
  await expect(page).toHaveURL(/products$/);
  await button(page, '+ Thêm sản phẩm').click();
  await expect(name(page)).toHaveValue('');
});

test('No07 · không cho sửa với danh mục trống do lỗi tải danh sách', async ({ page }) => {
  await page.route(
    '**/api/admin/products.php?*',
    (r) => {
      if (new URL(r.request().url()).searchParams.has('id')) return r.continue();
      return r.fulfill({ status: 500, json: { success: false, message: 'Không tải được dữ liệu' } });
    },
    { times: 1 },
  );
  await page.goto(list + '?id=1');
  await expect(page).toHaveURL(/products$/);
  await expect(name(page)).toHaveCount(0);
  await expect(page.locator('tbody tr').first()).toBeVisible();
});

test('No07 · Back khi chưa đổi xong URL vẫn giữ ảnh vừa chọn và tên nháp', async ({ page }) => {
  await page.goto(list + '?id=1');
  await name(page).fill('Tên đang sửa');
  const file = page.locator('input[type=file]');
  await file.setInputFiles('../final-api/web/collection/14.jpg');
  const photo = page.getByAltText('Ảnh xem trước');
  await expect(photo).toHaveAttribute('src', /^blob:/);
  const guard = await deferNavigation(page, 2);
  await expect(name(page)).toBeHidden();
  await page.evaluate(() => {
    location.hash = '/admin/products?id=1';
  });
  await expect(name(page)).toHaveValue('Tên đang sửa');
  await guard();
  await expect(photo).toHaveAttribute('src', /^blob:/);
  expect(await file.evaluate((el) => el.files[0]?.name)).toBe('14.jpg');
});

test('No07 · không mở nháp thêm trước khi thoát màn sửa', async ({ page }) => {
  await page.goto(list + '?id=1');
  await expect(name(page)).toBeVisible();
  const held = Promise.withResolvers();
  await page.route('**/api/session.php', (r) => held.resolve(r), { times: 1 });
  await button(page, 'Hủy').click();
  const session = await held.promise;
  const premature = await button(page, '+ Thêm sản phẩm').isVisible();
  await session.continue();
  await expect(page).toHaveURL(/products$/);
  await button(page, '+ Thêm sản phẩm').click();
  await expect(name(page)).toHaveValue('');
  expect(premature).toBe(false);
});

for (const editing of [false, true]) {
  test(
    (editing ? 'No07' : 'No06') + ' · một lần bấm về danh sách khi tải chậm sau lưu',
    async ({ page }) => {
      await page.goto(editing ? list + '?id=1' : list);
      if (!editing) {
        await button(page, '+ Thêm sản phẩm').click();
        await name(page).fill('QA quay lại ' + Date.now());
        await page.locator('fieldset select').selectOption({ index: 1 });
        await page.getByLabel('Mô tả').fill('QA');
        await page.getByLabel('Số lượng').fill('3');
        await page.getByLabel('Giá bán').fill('123000');
        await page.locator('input[type=file]').setInputFiles('../final-api/web/collection/14.jpg');
      }
      await button(page, 'Xác nhận').click();
      const save = button(page, 'Lưu sản phẩm');
      await expect(save).toBeVisible();
      const paused = Promise.withResolvers();
      let writes = 0;
      await page.route('**/api/admin/products.php*', async (route) => {
        if (route.request().method() === 'POST') {
          writes++;
          return route.fulfill({ json: { success: true, data: null } });
        }
        await paused.promise;
        await route.continue();
      });
      try {
        await save.click();
        const back = button(page, 'Về danh sách');
        await back.click();
        await expect(back).toBeHidden({ timeout: 3000 });
        await expect(page).toHaveURL(/products$/);
      } finally {
        paused.resolve();
      }
      await expect(page.locator('tbody tr').first()).toBeVisible();
      expect(writes).toBe(1);
    },
  );
}
