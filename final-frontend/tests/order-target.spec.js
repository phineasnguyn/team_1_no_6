import { test, expect } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page) => page.locator('h1');
const dialog = (page) => page.locator('dialog[open]');
const order = (id, status) => ({
  id,
  status,
  order_code: 'QA-' + id,
  created: '2026-12-18 10:00',
  total_amount: 50000,
  items: [],
  history: [],
});

// Authenticate normally, but intercept every order read/write, including a misdirected POST.
async function setup(page, admin, status = 1) {
  const path = admin ? '/#/admin/orders' : '/#/orders';
  const posts = [];
  await page.route(/\/api\/(admin\/order|shop\/orders|shop\/order_cancel)\.php(\?|$)/, async (route) => {
    const req = route.request();
    const ok = (data) => route.fulfill({ json: { success: true, data } });
    if (req.method() === 'POST') {
      posts.push(req.postDataJSON());
      return ok({ mail_sent: true });
    }
    const id = new URL(req.url()).searchParams.get('id');
    if (id === null) return ok({ items: [order(11, status)], amount: 50000 });
    if (!Number(id)) return fail(route, 422);
    if (id === '99') return fail(route, 404);
    return ok(order(Number(id), status));
  });
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await page.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(page, 'Đăng nhập').click();
  await expect(heading(page)).toContainText('Xin chào');
  return { posts, path, go: (id) => page.goto(path + '?id=' + id) };
}

function fail(route, status) {
  return route.fulfill({ status, json: { success: false, message: 'QA lỗi ' + status } });
}

for (const [admin, status, label] of [
  [true, 1, 'Xác nhận giao hàng'],
  [true, 2, 'Hoàn tất'],
  [true, 2, 'Hủy đơn'],
  [false, 1, 'Hủy đơn'],
]) {
  test('Đổi đơn khi đang xác nhận · ' + (admin ? 'admin ' : 'khách ') + label, async ({ page }) => {
    const { go, posts } = await setup(page, admin, status);
    const cancel = label === 'Hủy đơn';
    const submit = button(page, cancel ? 'Xác nhận hủy' : 'Xác nhận');
    await go(11);
    await button(page, label).click();
    if (!admin) await dialog(page).locator('select').selectOption({ label: 'Khác' });
    await dialog(page).locator('textarea').fill('Ghi chú A');
    await go(22);
    await expect(heading(page)).toHaveText('QA-22');
    if (await submit.isVisible()) {
      await Promise.all([page.waitForRequest((req) => req.method() === 'POST'), submit.click()]);
    }
    expect(posts).toEqual([]);
    await expect(dialog(page)).toHaveCount(0);

    await button(page, label).click();
    if (admin) {
      await expect(dialog(page).locator('textarea')).toHaveValue('');
      await dialog(page).locator('textarea').fill('Ghi chú B');
    } else {
      await expect(dialog(page).locator('select')).toHaveValue('');
      await dialog(page).locator('select').selectOption({ label: 'Đặt nhầm' });
    }
    await submit.click();
    await expect.poll(() => posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({
      id: 22,
      status,
      action: cancel ? 'cancel' : 'next',
      note: admin ? 'Ghi chú B' : '',
      cancel_reason: admin ? 'Ghi chú B' : 'Đặt nhầm',
    });
  });
}

test('Admin · ID sai, quay lại, 404 không giữ xác nhận', async ({ page }) => {
  const { go, posts } = await setup(page, true);
  await go(11);
  for (const id of ['0', 'abc', '', '11&id=22']) {
    await button(page, 'Hủy đơn').click();
    await go(id);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await expect(button(page, 'Hủy đơn')).toHaveCount(0);
    await page.goBack();
    await expect(heading(page)).toHaveText('QA-11');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(dialog(page)).toHaveCount(0);
  }
  await go(99);
  await expect(heading(page)).toHaveText('Đơn hàng');
  await expect(page.getByRole('status')).toHaveText('QA lỗi 404');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(dialog(page)).toHaveCount(0);
  expect(posts).toEqual([]);
});

test('ID sai, quay lại, 404 và hủy từ danh sách', async ({ page }) => {
  const { go, path, posts } = await setup(page, false);
  await page.goto(path);
  await button(page, 'Hủy đơn').click();
  await dialog(page).locator('select').selectOption({ label: 'Đặt nhầm' });
  for (const id of ['0', 'abc', '', '11&id=22']) {
    await go(id);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await expect(button(page, 'Hủy đơn')).toHaveCount(0);
    await expect(heading(page)).toHaveCount(0);
    await page.goBack();
    await expect(heading(page)).toHaveText('QA-11');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(dialog(page)).toHaveCount(0);
    await button(page, 'Hủy đơn').click();
    await expect(dialog(page).locator('select')).toHaveValue('');
  }
  await go(99);
  await expect(heading(page)).toHaveText('Đơn hàng của tôi');
  await expect(page.getByRole('status')).toHaveText('QA lỗi 404');
  await expect(dialog(page)).toHaveCount(0);
  expect(posts).toEqual([]);
});

test('Không dùng lại dòng hủy cũ nếu tải lại danh sách thất bại', async ({ page }) => {
  const { path, posts } = await setup(page, false);
  await page.goto(path);
  await button(page, 'Hủy đơn').click();
  await button(page, 'Quay lại').click();
  await page.route('**/shop/orders.php?*', (route) => fail(route, 500), { times: 1 });
  await page.getByText('← Về danh sách').click();
  await expect(page.getByRole('alert')).toHaveText('QA lỗi 500');
  await expect(button(page, 'Hủy đơn')).toHaveCount(0);
  await expect(page.getByText('QA-11')).toHaveCount(0);
  expect(posts).toEqual([]);
});

test('Từ chối chi tiết sai ID và tải trạng thái mới sau tranh chấp', async ({ page }) => {
  const { go, posts } = await setup(page, true);
  const reply = (status) => (route) =>
    route.fulfill({ json: { success: true, data: order(11, status) } });
  await page.route('**/admin/order.php?id=22', reply(1));
  await go(22);
  await expect(page.getByRole('alert')).toContainText('không khớp');
  await expect(button(page, 'Hủy đơn')).toHaveCount(0);
  await go(11);
  await button(page, 'Xác nhận giao hàng').click();
  await expect(dialog(page)).toContainText('QA-11');
  await page.route('**/admin/order.php', (route) => fail(route, 409), { times: 1 });
  await page.route('**/admin/order.php?id=11', reply(2));
  await button(page, 'Xác nhận').click();
  await expect(page.getByRole('status')).toHaveText('QA lỗi 409');
  await expect(button(page, 'Hoàn tất')).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  await button(page, 'Hoàn tất').click();
  await button(page, 'Xác nhận').click();
  await expect.poll(() => posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({ id: 11, status: 2, action: 'next' });
});

// Hold a single response until the next view is ready.
async function hold(page, pattern) {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(
    pattern,
    async (route) => {
      started.resolve();
      await release.promise;
      await route.fallback();
    },
    { times: 1 },
  );
  return {
    started: started.promise,
    async finish() {
      const done = page.waitForResponse(pattern);
      release.resolve();
      await (await done).finished();
    },
  };
}

test('Chặn cả lúc router còn chờ kiểm tra phiên', async ({ page }) => {
  const { go, posts } = await setup(page, true);
  await go(11);
  await button(page, 'Xác nhận giao hàng').click();
  const wait = await hold(page, '**/api/session.php');
  await go(22);
  await wait.started;
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, 'Xác nhận giao hàng')).toHaveCount(0);
  await wait.finish();
  await expect(heading(page)).toHaveText('QA-22');
  expect(posts).toEqual([]);
});

test('Không hiện chi tiết cũ khi chờ và bỏ qua 404 muộn', async ({ page }) => {
  const { go, posts } = await setup(page, true);
  await go(11);
  await button(page, 'Hủy đơn').click();
  const wait = await hold(page, '**/admin/order.php?id=99');
  await go(99);
  await wait.started;
  await expect(dialog(page)).toHaveCount(0);
  await expect(heading(page)).toHaveCount(0);
  await expect(button(page, 'Hủy đơn')).toHaveCount(0);
  await go(22);
  await expect(heading(page)).toHaveText('QA-22');
  await wait.finish();
  await button(page, 'Hủy đơn').click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole('status')).toHaveCount(0);
  expect(posts).toEqual([]);
});

test('Chỉ gửi một lần và bỏ qua kết quả cũ khi quay lại cùng ID', async ({ page }) => {
  const { go, posts } = await setup(page, true);
  await go(11);
  await button(page, 'Xác nhận giao hàng').click();
  const wait = await hold(page, '**/admin/order.php');
  await dialog(page)
    .locator('form')
    .evaluate((form) => {
      form.requestSubmit();
      form.requestSubmit();
    });
  await wait.started;
  await expect(button(page, 'Xác nhận')).toBeDisabled();
  await go(22);
  await expect(heading(page)).toHaveText('QA-22');
  await page.goBack();
  await expect(heading(page)).toHaveText('QA-11');
  await button(page, 'Hủy đơn').click();
  await dialog(page).locator('textarea').fill('Ghi chú mới');
  await wait.finish();
  await expect(dialog(page).locator('textarea')).toHaveValue('Ghi chú mới');
  await expect(button(page, 'Xác nhận hủy')).toBeEnabled();
  await expect(page.getByRole('status')).toHaveCount(0);
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({ id: 11, status: 1, action: 'next' });
});
