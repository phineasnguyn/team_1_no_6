import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

test('Đang khóa, hủy xác nhận rồi gửi tới đúng người', async ({ page: p }) => {
  await login(p);
  const email = 'reset@example.test';
  let writes = 0;
  await p.route('**/api/admin/users.php*', (r) => {
    if (r.request().method() === 'POST') {
      expect(r.request().postDataJSON()).toEqual({ id: 11, action: 'reset' });
      writes++;
      return r.fulfill({ json: { success: true, data: null } });
    }
    const user = {
      id: 11,
      email,
      name: 'QA',
      status: 1,
      reset_requested: writes ? 0 : 1,
      created: '2026-01-01',
    };
    return r.fulfill({
      json: {
        success: true,
        data: {
          items: [
            user,
            { ...user, id: 12, status: 2, email: 'locked@example.test', reset_requested: 1 },
          ],
          pagination: { total: 2, page: 1, per_page: 10, total_pages: 1 },
        },
      },
    });
  });
  await p.goto('/#/admin/users');
  const action = button(p, 'Cấp lại mật khẩu');
  await expect(action).toHaveCount(1);
  await expect(p.locator('tr').filter({ hasText: 'locked@example.test' })).toContainText('Chờ mở khóa');
  for (const accept of [false, true]) {
    let message;
    p.once('dialog', (d) => {
      message = d.message();
      return accept ? d.accept() : d.dismiss();
    });
    await action.click();
    expect(message).toBe('Cấp lại mật khẩu cho ' + email + '? Mật khẩu mới sẽ được gửi qua email.');
    if (!accept) expect(writes).toBe(0);
  }
  await expect(p.getByRole('status')).toHaveText('Đã gửi mật khẩu mới tới ' + email + '.');
  await expect(action).toHaveCount(0);
  expect(writes).toBe(1);
});
test('Không để lại địa chỉ nhận sau khi rời quản trị', async ({ page: p }) => {
  await login(p);
  await p.route('**/api/admin/users.php*', (r) =>
    r.fulfill({
      json: {
        success: true,
        data:
          r.request().method() === 'POST'
            ? null
            : {
                items: [
                  {
                    id: 8,
                    status: 1,
                    reset_requested: 1,
                    email: 'private@example.test',
                    name: 'QA',
                    created: '2026-01-01',
                  },
                ],
                pagination: { total_pages: 1, page: 1, total: 1 },
              },
      },
    }),
  );
  await p.goto('/#/admin/users');
  p.once('dialog', (d) => d.accept());
  await button(p, 'Cấp lại mật khẩu').click();
  await expect(p.getByRole('status')).toContainText('private@example.test');
  await p.goto('/#/home');
  await expect(p.locator('h1')).toHaveText('Xin chào');
  expect(await p.locator('body').innerText()).not.toContain('private@example.test');
});
