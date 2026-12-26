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
  await expect(
    p.locator('details').filter({ hasText: 'Số liệu theo tháng' }).locator('tbody tr'),
  ).toHaveCount(12);
  const allocation = p.locator('details').filter({ hasText: 'Doanh thu và tồn kho theo cỡ' });
  await allocation.locator('summary').click();
  const siena = allocation.locator('tbody tr').filter({ hasText: 'Trench dáng dài Siena' });
  await expect(siena).toHaveCount(4);
  await expect(siena.filter({ has: p.getByRole('cell', { name: 'M', exact: true }) })).toBeVisible();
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
test('No10 · kỳ áp dụng độc lập với ô nhập, lỗi và phản hồi đến muộn', async ({ page: p }) => {
  await login(p, true);
  await p.getByText('Báo cáo bán hàng', { exact: false }).click();
  const period = p.getByText(/^Kỳ đang hiển thị/);
  const from = p.getByLabel('Từ tháng'),
    to = p.getByLabel('Đến tháng');
  const apply = p.getByRole('button', { name: 'Xem', exact: true });
  await expect(period).toBeVisible();
  await expect(
    p.locator('details').filter({ hasText: 'Số liệu theo tháng' }).locator('tbody tr'),
  ).toHaveCount(12);
  const initial = await period.textContent();
  await from.fill('2000-01');
  await to.fill('2001-12');
  await expect(period).toHaveText(initial);
  await apply.click();
  await expect(period).toHaveText('Kỳ đang hiển thị từ 2000-01 đến 2001-12');
  await expect(
    p.locator('details').filter({ hasText: 'Số liệu theo tháng' }).locator('tbody tr'),
  ).toHaveCount(24);
  await expect(p.locator('canvas')).toHaveCount(2);
  await expect(p.getByText('Chưa có sản phẩm bán ra trong kỳ.')).toBeVisible();
  await to.fill('2002-01');
  await apply.click();
  await expect(p.getByRole('alert')).toContainText('24 tháng');
  await expect(period).toHaveText('Kỳ đang hiển thị từ 2000-01 đến 2001-12');
  await from.fill('');
  await apply.click();
  await expect(p.getByRole('alert')).toContainText('Hãy chọn tháng');
  await from.fill('2001-01');
  await to.fill('2000-01');
  await apply.click();
  await expect(p.getByRole('alert')).toHaveText('Từ tháng phải trước hoặc bằng đến tháng.');
  await from.fill('2000-01');
  await to.fill('2000-01');
  let release, started;
  const ready = new Promise((resolve) => {
    started = resolve;
  });
  const hold = new Promise((resolve) => {
    release = resolve;
  });
  await p.route('**/api/admin/report.php?from=2000-01&to=2000-01', async (route) => {
    const response = await route.fetch();
    started();
    await hold;
    await route.fulfill({ response });
  });
  await apply.click();
  await ready;
  await to.fill('2000-02');
  await apply.click();
  await expect(period).toHaveText('Kỳ đang hiển thị từ 2000-01 đến 2000-02');
  const late = p.waitForResponse((res) => res.url().endsWith('to=2000-01'));
  release();
  await (await late).finished();
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  await expect(
    p.locator('details').filter({ hasText: 'Số liệu theo tháng' }).locator('tbody tr'),
  ).toHaveCount(2);
  await expect(to).toHaveValue('2000-02');
  await expect(p.locator('canvas')).toHaveCount(2);
  await expect(p.getByRole('alert')).toHaveCount(0);
  await p.route(
    '**/api/admin/report.php?from=2000-01&to=2000-03',
    (route) => route.fulfill({ status: 503, json: { success: false, message: 'Tạm dừng báo cáo.' } }),
    { times: 1 },
  );
  await to.fill('2000-03');
  await apply.click();
  await expect(p.getByRole('alert')).toHaveText('Tạm dừng báo cáo.');
  await expect(period).toHaveText('Kỳ đang hiển thị từ 2000-01 đến 2000-02');
  await apply.click();
  await expect(period).toHaveText('Kỳ đang hiển thị từ 2000-01 đến 2000-03');
  await expect(
    p.locator('details').filter({ hasText: 'Số liệu theo tháng' }).locator('tbody tr'),
  ).toHaveCount(3);
  await expect(p.getByRole('alert')).toHaveCount(0);
});
