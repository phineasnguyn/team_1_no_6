import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
const button = (p, name) => p.getByRole('button', { name, exact: true });
export async function login(p, admin = false) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.getByRole('heading', { name: /Xin chào/ })).toBeVisible();
}
test('T4 · product image, edit, cleanup', async ({ page: p }) => {
  await login(p, true);
  await p.getByText('Quản lý sản phẩm', { exact: false }).click();
  await button(p, '+ Thêm sản phẩm').click();
  const name = 'QA ' + Date.now();
  await p.getByLabel('Tên sản phẩm').fill(name);
  await p.locator('fieldset select').selectOption({ index: 1 });
  await p.getByLabel('Mô tả').fill('Kiểm thử');
  await p.getByLabel('Số lượng').fill('6');
  await p.getByLabel('Giá bán').fill('345000');
  const file = p.locator('input[type=file]');
  await file.setInputFiles({
    name: 'fake.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not an image'),
  });
  await button(p, 'Xác nhận').click();
  await expect(p.locator('.error')).toBeVisible();
  await file.setInputFiles(resolve('../final-api/web/collection/14.jpg'));
  const save = async () => {
    for (const text of ['Xác nhận', 'Lưu sản phẩm', 'Về danh sách']) await button(p, text).click();
  };
  await save();
  const row = p.getByRole('row').filter({ hasText: name });
  await button(row, 'Sửa').click();
  await p.getByLabel('Số lượng').fill('4');
  await save();
  await expect(row.getByRole('cell', { name: '4', exact: true })).toBeVisible();
  p.once('dialog', (d) => d.accept());
  await button(row, 'Xóa').click();
  await expect(row).toHaveCount(0);
});
test('T4 · checkout, search by ID and cancel with restock', async ({ page: p, browser }) => {
  await login(p);
  await p.getByText('Xem bộ sưu tập', { exact: false }).click();
  const product = p.locator('article').filter({ hasText: 'Ivory' });
  await button(product, 'Thêm vào giỏ').click();
  await expect(p.getByLabel('Giỏ hàng')).toContainText('1');
  await p.getByLabel('Giỏ hàng').click();
  await button(p, '+').click();
  await expect(p.getByLabel('Giỏ hàng')).toContainText('2');
  await button(p, '−').click();
  await expect(p.getByLabel('Giỏ hàng')).toContainText('1');
  const qty = p.getByRole('spinbutton');
  await qty.fill('6');
  await qty.blur();
  await expect(p.getByRole('alert')).toContainText('Chỉ còn');
  await expect(qty).toHaveValue('1');
  await qty.fill('2');
  await qty.blur();
  await expect(p.getByLabel('Giỏ hàng')).toContainText('2');
  await button(p, 'Đặt hàng').click();
  await p.getByLabel('Số điện thoại').fill('0900000000');
  await p.getByLabel('Địa chỉ giao hàng').fill('QA UI');
  await button(p, 'Xác nhận').click();
  await button(p, 'Đặt hàng ngay').click();
  await expect(p.locator('h2')).toHaveText(/^OD/);
  const code = await p.locator('h2').textContent();
  const a = await browser.newPage();
  await login(a, true);
  await a.getByText('Quản lý đơn hàng', { exact: false }).click();
  await a.getByLabel('Tìm đơn').fill(code);
  await button(a, 'Tìm đơn').click();
  await a.getByText(code).click();
  await button(a, 'Hủy đơn').click();
  await a.getByLabel('Lý do hủy').fill('QA UI');
  await button(a, 'Xác nhận hủy').click();
  await expect(a.locator('.status')).toHaveText('Đã hủy');
  await a.close();
});
