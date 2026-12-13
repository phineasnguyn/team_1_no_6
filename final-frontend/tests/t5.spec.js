import { test, expect } from '@playwright/test';
async function login(page, admin) {
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await page.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.locator('h1')).toHaveText(/Xin chào/);
}
test('T5 · report period, stock deep link', async ({ page: p }) => {
  await login(p, true);
  await p.getByText('Báo cáo bán hàng', { exact: false }).click();
  await expect(p.locator('.metrics strong')).toHaveCount(5);
  await expect(p.locator('details tbody tr')).toHaveCount(12);
  await expect(p.locator('canvas')).toHaveCount(2);
  await expect(p.locator('canvas').first()).toBeVisible();
  await p.getByLabel('Từ tháng').fill('1998-01');
  await p.getByRole('button', { name: 'Xem', exact: true }).click();
  await expect(p.getByRole('alert')).toHaveText(/24 tháng/);
  await p.getByText('Sửa ↗').first().click();
  await expect(p.getByLabel('Tên sản phẩm')).not.toHaveValue('');
});
test('T5 · user profile and history on mobile', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await login(p, false);
  await p.getByText('Hồ sơ ↗').click();
  await expect(p.getByLabel('Email')).toHaveValue('user1@example.test');
  await p.getByRole('button', { name: 'Cập nhật hồ sơ' }).click();
  await expect(p.getByRole('status')).toHaveText(/Đã cập nhật/);
  await p.getByText('← Trang chủ').click();
  await p.getByText('Đơn hàng của tôi ↗').click();
  await p.getByText('Chi tiết ↗').first().click();
  await expect(p.getByText('Lịch sử trạng thái')).toBeVisible();
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await p.getByText('← Về danh sách').click();
  await p.getByRole('combobox', { name: 'Trạng thái' }).selectOption('1');
  await p.getByRole('button', { name: 'Hủy đơn' }).first().click();
  await p.getByRole('combobox', { name: 'Lý do hủy' }).selectOption({ label: 'Khác' });
  await expect(p.locator('dialog textarea')).toBeVisible();
  await p.getByRole('button', { name: 'Quay lại' }).click();
  await expect(p.locator('dialog')).not.toBeVisible();
});
