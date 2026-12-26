import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
// The Mailpit response and activation request contain a single-use credential.
test.use({ trace: 'off' });
test('Lỗi tại từng ô và giữ dữ liệu trên màn xác nhận', async ({ page: p }) => {
  await p.goto('/#/register');
  const submit = () => p.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await submit();
  await expect(p.getByRole('alert')).toHaveCount(4);
  const photo = p.locator('input[type=file]');
  await photo.setInputFiles({
    name: 'big.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
  });
  await submit();
  await expect(p.getByRole('alert')).toHaveCount(5);
  await expect(photo).toHaveAccessibleDescription('Avatar không vượt quá 2MB.');
  const email = p.getByLabel('Email', { exact: true }),
    name = p.getByLabel('Tên hiển thị'),
    password = p.locator('[type=password]').first(),
    confirm = p.locator('[type=password]').last();
  await expect(email).toHaveAccessibleDescription('Hãy nhập email.');
  await email.fill('user1@example.test');
  await name.fill('đ'.repeat(51));
  await password.fill('abcdefgh');
  await confirm.fill('khác');
  await p
    .locator('[type=file]')
    .setInputFiles({ name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('fake') });
  await submit();
  await expect(p.getByRole('alert')).toHaveCount(5);
  await expect(password).toHaveAccessibleDescription('Mật khẩu phải có cả chữ và số.');
  await expect(email).toHaveAccessibleDescription('Email đã được đăng ký.');
  await expect(confirm).toHaveAccessibleDescription('Mật khẩu nhập lại không khớp.');
  await email.fill('a'.repeat(101));
  await password.fill('a123');
  await name.fill('đ'.repeat(50));
  await submit();
  await expect(email).toHaveAccessibleDescription('Không nhập quá 100 ký tự.');
  await expect(password).toHaveAccessibleDescription('Mật khẩu từ 8 đến 32 ký tự.');
  await email.fill('qa@');
  await submit();
  await expect(email).toHaveAccessibleDescription('Email không đúng định dạng.');
});
test('T5 · register with photo, activate, maintain account in admin list', async ({
  page: p,
  browser,
  baseURL,
  request,
}) => {
  test.setTimeout(60000);
  const mail = (process.env.MAIL_URL || 'http://127.0.0.1:8025') + '/api/v1/';
  const email = 'ui-' + randomUUID() + '@example.test';
  const password = 'ế'.repeat(24) + '9';
  const button = (name) => p.getByRole('button', { name, exact: true });
  expect(process.env.TEST_DB).toBe('isolated');
  const session = await request.get('/api/session.php');
  expect(session.headers()['x-winter-test']).toBe('isolated');
  await p.goto('/#/register');
  await p.getByLabel('Email').fill(email);
  await p.getByLabel('Tên hiển thị').fill('Hồ sơ thử');
  await p.locator('[type=password]').first().fill(password);
  await p.locator('[type=password]').last().fill(password);
  await p.locator('[type=file]').setInputFiles(resolve('../final-api/web/collection/12.jpg'));
  await button('Xác nhận').click();
  await expect(p.locator('dl')).toContainText(email);
  expect((await p.locator('dl').innerText()).includes(password)).toBe(false);
  await expect(p.locator('dl')).toContainText('••••••••');
  await expect(p.locator('form input:visible')).toHaveCount(0);
  await button('Sửa lại').click();
  expect(await p.locator('[type=file]').evaluate((el) => el.files.length)).toBe(1);
  await button('Xác nhận').click();
  await button('Đăng ký').click();
  const receipt = p.getByText(/Email kích hoạt đã được gửi tới/);
  await expect(receipt).toContainText(email);
  await expect(receipt).toContainText('24 giờ');
  const list = async () =>
    (await (await request.get(mail + 'messages?limit=100')).json()).messages.find((m) =>
      m.To.some((t) => t.Address === email),
    );
  await expect.poll(async () => !!(await list())).toBeTruthy();
  const { Text } = await (await request.get(mail + 'message/' + (await list()).ID)).json();
  expect((await list()).Subject).toBe('[Mini Shop] Kích hoạt tài khoản');
  expect(Text.includes('Xin chào Hồ sơ thử,')).toBe(true);
  expect(Text.includes('24 giờ') && Text.includes('xóa') && Text.includes('Nếu bạn không đăng ký')).toBe(
    true,
  );
  const link = Text.split(/\r?\n/).find((line) => /^https?:\/\//.test(line));
  const prefix = new URL(p.url()).origin + '/#/activate?token=';
  expect(
    link?.startsWith(prefix) && /^[a-f0-9]{64}$/.test(link.slice(prefix.length)),
    'Mailpit must contain the complete activation link for this QA site',
  ).toBe(true);
  await p.goto('/#/activate?token=invalid');
  const invalid = 'Liên kết kích hoạt không hợp lệ hoặc đã được sử dụng.';
  await expect(p.getByRole('alert')).toHaveText(invalid);
  // Change the hash in this tab without putting the credential in goto error messages.
  const openLink = () => p.evaluate((url) => window.location.assign(url), link);
  await openLink();
  const success = p.getByText('Kích hoạt tài khoản thành công. Bạn có thể đăng nhập.', { exact: true });
  await expect(success).toBeVisible();
  await expect(p.getByRole('alert')).toHaveCount(0);
  await p.goto('/#/activate');
  await expect(p.getByRole('alert')).toHaveText(invalid);
  await expect(success).toHaveCount(0);
  const reused = p.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/user/activate.php',
  );
  await openLink();
  expect((await reused).status()).toBe(422);
  await expect(p.getByRole('alert')).toHaveText(invalid);
  await expect(p.getByRole('link', { name: 'Đăng ký lại' })).toHaveCount(0);
  const userPage = await browser.newPage({ baseURL });
  try {
    await test.step('No14 · thông báo, ảnh và mật khẩu theo từng form', () =>
      exerciseProfile(userPage, email, password));
  } finally {
    await userPage.close();
  }
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill('admin001');
  await p.locator('[autocomplete=current-password]').fill('Admin123!');
  await button('Đăng nhập').click();
  await p.getByText(/Quản lý tài khoản/).click();
  await p.getByLabel('Email hoặc tên').fill(email);
  await button('Tìm kiếm').click();
  const row = p.getByRole('row').filter({ hasText: email });
  await expect(row).toContainText('Hoạt động');
  await row.getByRole('button', { name: /Xem ảnh/ }).click();
  await expect(p.locator('dialog[open] img')).toBeVisible();
  await button('Đóng').click();
  for (const name of ['Khóa', 'Mở khóa', 'Xóa']) {
    p.once('dialog', (d) => d.accept());
    await row.getByRole('button', { name, exact: true }).click();
  }
  await expect(row).toHaveCount(0);
});

async function exerciseProfile(p, email, password) {
  const button = (name) => p.getByRole('button', { name, exact: true });
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(email);
  await p.locator('[autocomplete=current-password]').fill(password);
  await button('Đăng nhập').click();
  await p.getByText('Hồ sơ ↗').click();
  const info = p.locator('form').first(),
    security = p.locator('form').last();
  const name = p.getByLabel('Tên hiển thị'),
    file = info.locator('[type=file]');
  const current = p.getByLabel('Mật khẩu hiện tại', { exact: true });
  const next = p.getByLabel('Mật khẩu mới', { exact: true });
  const confirm = p.getByLabel('Nhập lại mật khẩu mới', { exact: true });
  const save = () => button('Cập nhật hồ sơ').click(),
    change = () => button('Đổi mật khẩu').click();
  const read = async () => (await (await p.request.get('/api/session.php')).json()).data;
  await p.setViewportSize({ width: 390, height: 844 });
  const before = await read();
  await name.fill('  ');
  await file.setInputFiles({ name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('fake') });
  await save();
  await expect(name).toHaveAccessibleDescription('Hãy nhập tên hiển thị.');
  await expect(file).toHaveAccessibleDescription('Avatar phải là ảnh jpg, jpeg, png hoặc gif.');
  await change();
  await expect(current).toHaveAccessibleDescription('Hãy nhập mật khẩu hiện tại.');
  await expect(next).toHaveAccessibleDescription('Hãy nhập mật khẩu mới.');
  await expect(confirm).toHaveAccessibleDescription('Hãy nhập lại mật khẩu mới.');
  await expect(info.getByRole('alert')).toHaveCount(2);
  await name.fill('đ'.repeat(51));
  await file.setInputFiles([]);
  await save();
  await expect(name).toHaveAccessibleDescription('Không nhập quá 50 ký tự.');
  await name.fill('đ'.repeat(50));
  await file.setInputFiles({
    name: 'large.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.alloc(6 * 1024 * 1024),
  });
  await save();
  await expect(file).toHaveAccessibleDescription('Avatar không vượt quá 2MB.');
  expect((await read()).actor.name).toBe(before.actor.name);
  await file.setInputFiles(resolve('../final-api/web/collection/13.jpg'));
  await save();
  await expect(info.getByRole('status')).toHaveText('Đã cập nhật hồ sơ.');
  const after = await read();
  expect(after.actor.name).toBe('đ'.repeat(50));
  expect(after.actor.email).toBe(email);
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(after.actor.avatar).toBeTruthy();
  expect(after.actor.avatar).not.toBe(before.actor.avatar);
  const photo = (avatar) => p.request.get('/api/web/avatar/' + avatar);
  expect((await photo(before.actor.avatar)).status()).toBe(404);
  expect((await photo(after.actor.avatar)).ok()).toBeTruthy();
  await current.fill('wrong-password');
  await next.fill('1234567');
  await confirm.fill('abc');
  await change();
  await expect(current).toHaveAccessibleDescription('Mật khẩu hiện tại không đúng.');
  await expect(next).toHaveAccessibleDescription('Mật khẩu từ 8 đến 32 ký tự.');
  await expect(confirm).toHaveAccessibleDescription('Mật khẩu nhập lại không khớp.');
  await current.fill(password);
  await next.fill(password);
  await confirm.fill(password);
  await change();
  await expect(next).toHaveAccessibleDescription('Mật khẩu mới phải khác mật khẩu hiện tại.');
  const vietnamese = 'đ'.repeat(7) + '1';
  await next.fill(vietnamese);
  await confirm.fill(vietnamese);
  await change();
  await expect(security.getByRole('status')).toHaveText('Đã đổi mật khẩu.');
  await expect(current).toHaveValue('');
  expect((await read()).csrf !== after.csrf).toBe(true);
  const long = '🧣'.repeat(30) + 'đ1';
  await current.fill(vietnamese);
  await next.fill(long + 'a');
  await confirm.fill(long + 'a');
  await change();
  await expect(next).toHaveAccessibleDescription('Mật khẩu từ 8 đến 32 ký tự.');
  await next.fill(long);
  await confirm.fill(long);
  await change();
  await expect(security.getByRole('status')).toHaveText('Đã đổi mật khẩu.');
  await expect(current).toHaveValue('');
}
test('No14 · không dùng phản hồi hồ sơ của phiên trước', async ({ page: p }) => {
  const session = (id) => ({
    actor: { id, name: 'User ' + id, email: 'user' + id + '@example.test', role: 'user' },
    csrf: 'qa-' + id,
  });
  let id = 1;
  const ok = (r, data) => r.fulfill({ json: { success: true, data } });
  await p.route('**/api/session.php', (r) => ok(r, session(id)));
  await p.route('**/api/shop/cart.php', (r) => ok(r, { count: 0 }));
  let pending;
  const ready = new Promise((resolve) => {
    pending = resolve;
  });
  await p.route('**/api/user/profile.php', (route) => pending(route));
  await p.goto('/#/profile');
  await p.getByRole('button', { name: 'Cập nhật hồ sơ' }).click();
  const post = await ready;
  id = 2;
  await p.goto('/#/profile?tab=2');
  await expect(p.getByLabel('Email')).toHaveValue('user2@example.test');
  const response = p.waitForResponse('**/api/user/profile.php');
  await ok(post, session(1));
  await (await response).finished();
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  await expect(p.getByLabel('Tên hiển thị')).toHaveValue('User 2');
  await expect(p.getByLabel('Email')).toHaveValue('user2@example.test');
});
