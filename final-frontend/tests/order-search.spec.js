import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}
test('Khoảng ngày đảo hiển thị hướng dẫn, xóa kết quả cũ và tìm lại', async ({ page: p }) => {
  await login(p);
  await p.goto('/#/admin/orders');
  await expect(p.locator('tbody tr').first()).toBeVisible();
  await p.getByLabel('Từ ngày').fill('2026-04-02');
  await p.getByLabel('Đến ngày').fill('2026-04-01');
  await button(p, 'Tìm đơn').click();
  await expect(p.getByRole('alert')).toHaveText('Ngày đặt từ phải trước hoặc bằng ngày đặt đến.');
  await expect(p.getByLabel('Từ ngày')).toHaveAccessibleDescription(
    'Ngày đặt từ phải trước hoặc bằng ngày đặt đến.',
  );
  await expect(p.locator('tbody tr')).toHaveCount(0);
  await expect(p.locator('.pager')).toHaveCount(0);
  await expect(p.getByText(/Tổng tiền \(trừ đơn hủy\)/)).toHaveCount(0);
  await p.getByLabel('Đến ngày').fill('2026-04-02');
  await button(p, 'Tìm đơn').click();
  await expect(p.locator('.pager span')).toHaveText('1 / 1');
  await expect(p.getByRole('alert')).toHaveCount(0);
});
