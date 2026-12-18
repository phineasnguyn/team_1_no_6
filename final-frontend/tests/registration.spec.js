import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
// The Mailpit response and activation request contain a single-use credential.
test.use({ trace: 'off' });
test('T5 · register with photo, activate, maintain account in admin list', async ({
  page: p,
  request,
}) => {
  const mail = (process.env.MAIL_URL || 'http://127.0.0.1:8025') + '/api/v1/';
  const email = 'ui-' + randomUUID() + '@example.test';
  const password = 'Test9' + randomUUID().slice(0, 8);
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
  await button('Đăng ký').click();
  await expect(p.getByText(/Kiểm tra email và mở/)).toBeVisible();
  const list = async () =>
    (await (await request.get(mail + 'messages?limit=100')).json()).messages.find((m) =>
      m.To.some((t) => t.Address === email),
    );
  await expect.poll(async () => !!(await list())).toBeTruthy();
  const { Text } = await (await request.get(mail + 'message/' + (await list()).ID)).json();
  const link = Text.split(/\r?\n/).find((line) => /^https?:\/\//.test(line));
  const prefix = new URL(p.url()).origin + '/#/activate?token=';
  expect(
    link?.startsWith(prefix) && /^[a-f0-9]{64}$/.test(link.slice(prefix.length)),
    'Mailpit must contain the complete activation link for this QA site',
  ).toBe(true);
  await p.goto(link);
  await expect(p.getByText(/Kích hoạt thành công/)).toBeVisible();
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
