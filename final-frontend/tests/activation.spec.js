import { test, expect } from '@playwright/test';

test.use({ trace: 'off' });
const invalid = 'Liên kết kích hoạt không hợp lệ hoặc đã được sử dụng.';
const expired = 'Liên kết kích hoạt đã hết hạn. Vui lòng đăng ký lại.';
const success = 'Kích hoạt tài khoản thành công. Bạn có thể đăng nhập.';
const link = (key) => '/#/activate?token=' + key.repeat(64);
const retry = (page) => page.getByRole('link', { name: 'Đăng ký lại' });
const alert = (page) => page.getByRole('alert');
const result = (page) => page.getByText(success, { exact: true });

function reply(route, status) {
  const message = status === 410 ? expired : status === 422 ? invalid : 'OK';
  return route.fulfill({ status, json: { success: status === 200, message, data: null } });
}

test('Đổi liên kết trong cùng tab và quay lại liên kết đã dùng', async ({ page }) => {
  let used = false;
  let requests = 0;
  await page.route('**/user/activate.php*', (route) => {
    requests++;
    const key = new URL(route.request().url()).searchParams.get('token');
    if (key === 'b'.repeat(64) && !used) {
      used = true;
      return reply(route, 200);
    }
    return reply(route, 422);
  });
  await page.goto(link('a'));
  await expect(alert(page)).toHaveText(invalid);
  await page.goto(link('b'));
  await expect(result(page)).toBeVisible();
  await expect(alert(page)).toHaveCount(0);
  await expect(page.getByRole('link', { name: /← Đăng nhập/ })).toHaveAttribute('href', '#/login');
  await page.goto(link('b') + '&source=mail');
  await expect(result(page)).toBeVisible();
  await page.goto(link('c'));
  await expect(alert(page)).toHaveText(invalid);
  await expect(result(page)).toHaveCount(0);
  await expect(retry(page)).toHaveCount(0);
  await page.goBack();
  await expect.poll(() => requests).toBe(4);
  await expect(alert(page)).toHaveText(invalid);
  await expect(retry(page)).toHaveCount(0);
});

test('Chuẩn hóa lại cùng liên kết không kẹt tải hoặc dùng token lần nữa', async ({ page }) => {
  let calls = 0;
  await page.route('**/user/activate.php*', (route) => {
    calls++;
    return reply(route, calls === 1 ? 200 : 422);
  });
  await page.goto(link('a'));
  await expect(result(page)).toBeVisible();
  const session = Promise.withResolvers();
  await page.route(
    '**/api/session.php',
    async (route) => {
      await session.promise;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await page.goto(link('a').replace('/activate?', '/ACTIVATE/?'));
    await expect(page.getByText('Đang kích hoạt…')).toBeVisible();
  } finally {
    session.resolve();
  }
  await expect(result(page)).toBeVisible();
  expect(calls).toBe(1);
});

test('Chỉ cho đăng ký lại khi hết hạn, xóa lỗi khi đổi token', async ({ page }) => {
  await page.route('**/user/activate.php*', (route) => reply(route, 410), { times: 1 });
  await page.goto(link('e'));
  await expect(alert(page)).toHaveText(expired);
  await expect(retry(page)).toHaveAttribute('href', '#/register');
  await page.route('**/user/activate.php*', (route) => route.abort());
  await page.goto(link('d'));
  await expect(alert(page)).toHaveText(/kết nối/i);
  await expect(retry(page)).toHaveCount(0);
});

test('Thiếu, sai, trùng khóa và dài 65 ký tự đều là liên kết không hợp lệ', async ({ page }) => {
  let requests = 0;
  await page.route('**/user/activate.php*', (route) => {
    requests++;
    return reply(route, 200);
  });
  const queries = [
    '',
    '?token=',
    '?token=abc',
    '?token=' + 'f'.repeat(65),
    '?token=x&token=y',
    '?token[]=x&token=' + 'b'.repeat(64),
  ];
  for (const [index, query] of queries.entries()) {
    await page.goto('/?case=' + index + '#/activate' + query);
    await expect(alert(page)).toHaveText(invalid);
    await expect(retry(page)).toHaveCount(0);
  }
  expect(requests).toBe(0);
});

for (const late of [200, 410]) {
  test('Bỏ phản hồi muộn HTTP ' + late + ' khi đã đổi token', async ({ page }) => {
    const pending = Promise.withResolvers();
    const release = Promise.withResolvers();
    await page.route('**/user/activate.php*', async (route) => {
      if (new URL(route.request().url()).searchParams.get('token') === 'a'.repeat(64)) {
        pending.resolve();
        await release.promise;
        return reply(route, late);
      }
      return reply(route, late === 200 ? 410 : 200);
    });
    await page.goto(link('a'));
    await pending.promise;
    const fresh = late === 200 ? alert(page) : result(page);
    const done = page.waitForResponse((r) => r.url().includes('activate.php') && r.status() === late);
    try {
      await page.goto(link('b'));
      await expect(fresh).toBeVisible();
    } finally {
      release.resolve();
      await (await done).finished();
    }
    await expect(fresh).toHaveText(late === 200 ? expired : success);
    await expect(retry(page)).toHaveCount(late === 200 ? 1 : 0);
    await expect(late === 200 ? result(page) : alert(page)).toHaveCount(0);
  });
}

test('Ẩn kết quả cũ khi đang xác minh phiên và tải liên kết mới', async ({ page }) => {
  await page.route('**/user/activate.php*', (route) => reply(route, 410), { times: 1 });
  await page.goto(link('e'));
  await expect(retry(page)).toBeVisible();
  const session = Promise.withResolvers();
  const loading = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(
    '**/api/session.php',
    async (route) => {
      await session.promise;
      await route.continue();
    },
    { times: 1 },
  );
  await page.route('**/user/activate.php*', async (route) => {
    loading.resolve();
    await release.promise;
    await reply(route, 200);
  });
  try {
    await page.goto(link('b'));
    await expect(retry(page)).toHaveCount(0);
    await expect(alert(page)).toHaveCount(0);
    session.resolve();
    await loading.promise;
    await expect(page.getByText('Đang kích hoạt…')).toBeVisible();
    await expect(alert(page)).toHaveCount(0);
  } finally {
    session.resolve();
    release.resolve();
  }
  await expect(result(page)).toBeVisible();
});
