import { test, expect } from '@playwright/test';

test('Nhiệt độ · hai đầu mút, hàng ẩn, hết hàng, URL và xóa lọc', async ({ page, request }) => {
  const find = async (temp) =>
    (await (await request.get('/api/shop/products.php?temp=' + temp)).json()).data.items;
  for (const t of [10, 18]) expect((await find(t)).map((p) => p.id)).toContain(15);
  expect((await find(19)).map((p) => p.id)).not.toContain(15);
  const end = await find(18);
  expect(end.some((p) => p.id === 10 && !p.quantity)).toBeTruthy();
  expect(end.some((p) => p.id === 17 || p.temp_min === null)).toBeFalsy();
  expect(await find(0)).toEqual([]);
  for (const q of ['temp=1.5', 'temp=61', 'temp%5B%5D=1', 'temp=-51'])
    expect((await request.get('/api/shop/products.php?' + q)).status()).toBe(422);
  await page.goto('/#/?q=Ivory&page=1');
  const field = page.getByLabel('Nhiệt độ (°C)', { exact: true });
  await field.fill('18');
  await page.getByRole('button', { name: 'Lọc', exact: true }).click();
  await expect(page).toHaveURL(/temp=18/);
  await page.reload();
  await expect(field).toHaveValue('18');
  await expect(page.locator('article h3')).toHaveText(['Áo len Ivory']);
  await field.fill('0');
  await page.getByRole('button', { name: 'Lọc', exact: true }).click();
  await expect(page.getByText('Không tìm thấy sản phẩm.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Xem lại' }).click();
  await expect(field).toHaveValue('');
  await expect(page.locator('article')).toHaveCount(10);
  await field.fill('12');
  await page.getByRole('button', { name: 'Xóa lọc' }).click();
  await expect(field).toHaveValue('');
  await expect(page.locator('article')).toHaveCount(10);
});
