import { test, expect } from '@playwright/test';

// Keep the real session and router. Intercept account actions so a wrong form cannot reset a user.
async function observeActions(page) {
  const calls = [];
  await page.route(/\/api\/user\/(register|activate|forgot)\.php(\?|$)/, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    calls.push(request.method() + ' ' + url.pathname + url.search);
    return route.fulfill({ json: { success: true, data: null } });
  });
  return calls;
}

async function login(page, role) {
  await page.goto('/#/login');
  await page
    .locator('[autocomplete=username]')
    .fill(role === 'admin' ? 'admin001' : 'user1@example.test');
  await page
    .locator('[autocomplete=current-password]')
    .fill(role === 'admin' ? 'Admin123!' : 'User123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/home$/);
}

for (const path of ['register', 'register/', 'ReGiStEr', 'REGISTER/']) {
  test('Khách mở ' + path + ' và xác nhận đăng ký', async ({ page }) => {
    const calls = await observeActions(page);
    await page.goto('/#/' + path);
    await expect(page.locator('h1')).toHaveText('Đăng ký');
    await expect(page).toHaveURL(/#\/register$/);
    for (const input of await page.locator('form input').all()) await expect(input).toHaveValue('');
    await page.getByLabel('Email').fill('route@example.test');
    await page.getByLabel('Tên hiển thị').fill('QA Route');
    for (const input of await page.locator('[type=password]').all()) await input.fill('Route123!');
    await page.getByRole('button', { name: 'Xác nhận' }).click();
    await expect(page.locator('h1')).toHaveText('Xác nhận thông tin');
    expect(calls).toEqual(['POST /api/user/register.php']);
  });
}

for (const path of ['activate', 'activate/', 'AcTiVaTe', 'ACTIVATE/']) {
  test('Đúng màn và giữ token khi mở ' + path, async ({ page }) => {
    const calls = await observeActions(page);
    const token = 'ab12'.repeat(16);
    await page.goto('/#/' + path + '?token=' + token);
    await expect(page.locator('h1')).toHaveText('Kích hoạt');
    await expect(
      page.getByText('Kích hoạt tài khoản thành công. Bạn có thể đăng nhập.', { exact: true }),
    ).toBeVisible();
    expect(new URL(page.url()).hash).toBe('#/activate?token=' + token);
    expect(calls).toEqual(['GET /api/user/activate.php?token=' + token]);
    await expect(page.locator('form input')).toHaveCount(0);
  });
}

test('Chỉ gửi quên mật khẩu từ đúng màn hình, giữ riêng dữ liệu hai form', async ({ page }) => {
  const calls = await observeActions(page);
  await page.goto('/#/register');
  await page.getByLabel('Email').fill('first@example.test');
  await page.goto('/#/FoRgOt/');
  await expect(page.locator('h1')).toHaveText('Quên mật khẩu');
  await expect(page).toHaveURL(/#\/forgot$/);
  await expect(page.getByLabel('Email')).toHaveValue('');
  await expect(page.locator('[type=password]')).toHaveCount(0);
  expect(calls).toEqual([]);
  await page.getByLabel('Email').fill('second@example.test');
  await page.getByRole('button', { name: 'Gửi yêu cầu' }).click();
  await expect(page.getByText(/Đã ghi nhận yêu cầu/)).toBeVisible();
  await page.goto('/#/register/');
  await expect(page.getByLabel('Tên hiển thị')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue('');
  expect(calls).toEqual(['POST /api/user/forgot.php']);
});

test('Không gửi form quên mật khẩu cũ khi URL đã chuyển sang đăng ký', async ({ page }) => {
  const calls = await observeActions(page);
  await page.goto('/#/forgot');
  await page.getByLabel('Email').fill('pending@example.test');
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(
    '**/api/session.php',
    async (route) => {
      started.resolve();
      await release.promise;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await page.goto('/#/REGISTER/');
    await started.promise;
    await page.getByRole('button', { name: 'Gửi yêu cầu' }).click();
  } finally {
    release.resolve();
  }
  await expect(page.locator('h1')).toHaveText('Đăng ký');
  await expect(page.getByLabel('Email')).toHaveValue('');
  expect(calls).toEqual([]);
});

for (const role of ['user', 'admin']) {
  test(role + ' đã đăng nhập mở đăng ký trong tab và từ liên kết trực tiếp', async ({ page }) => {
    const calls = await observeActions(page);
    await login(page, role);
    const user = role === 'user';
    for (const url of ['/#/register', '/?fresh=1#/ReGiStEr/', '/#/REGISTER', '/?fresh=2#/register/']) {
      await page.goto(url);
      await expect(page).toHaveURL(user ? /#\/profile$/ : /#\/home$/);
      await expect(page.locator('h1')).toContainText(user ? 'Hồ sơ' : 'Xin chào');
      if (user) await expect(page.getByLabel('Email')).toHaveValue('user1@example.test');
      await expect(page.getByLabel('Nhập lại mật khẩu', { exact: true })).toHaveCount(0);
    }
    expect(calls).toEqual([]);
  });
}

test('Giỏ lỗi vẫn về hồ sơ, mất kết nối phiên không mở hồ sơ hoặc đăng ký', async ({ page }) => {
  const calls = await observeActions(page);
  await login(page, 'user');
  await page.route('**/api/shop/cart.php', (route) => route.abort());
  await page.goto('/#/register/');
  await expect(page.locator('h1')).toHaveText('Hồ sơ');
  await page.route('**/api/session.php', (route) => route.abort());
  await page.goto('/#/register');
  await expect(page).toHaveURL(/#\/login$/);
  await expect(page.locator('[autocomplete=username]')).toBeVisible();
  await expect(page.getByLabel('Tên hiển thị')).toHaveCount(0);
  expect(calls).toEqual([]);
});
