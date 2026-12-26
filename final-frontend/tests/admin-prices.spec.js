import { test, expect } from '@playwright/test';
const endpoint = '/api/admin/products.php';
const button = (p, name) => p.getByRole('button', { name, exact: true });
const lower = (p) => p.getByLabel('Giá từ');
const upper = (p) => p.getByLabel('Giá đến');
test.beforeEach(async ({ page, request }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect((await request.get('/api/session.php')).headers()['x-winter-test']).toBe('isolated');
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill('admin001');
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await button(page, 'Đăng nhập').click();
  await expect(page.locator('h1')).toHaveText('Xin chào');
  await page.goto('/#/admin/products');
  await expect(page.locator('tbody tr')).toHaveCount(10);
});
for (const action of ['Tìm', 'Lọc', 'Enter', 'Sau', 'size']) {
  test('No05 · ' + action + ' không bỏ qua giá nhập dở', async ({ page }) => {
    let reads = 0;
    page.on('request', (r) => {
      if (r.url().includes(endpoint + '?')) reads++;
    });
    await lower(page).pressSequentially('1e');
    expect(await lower(page).evaluate((el) => el.validity.badInput)).toBeTruthy();
    if (action === 'Enter') await page.getByLabel('Tên hoặc mô tả').press('Enter');
    else if (action === 'size') await page.getByLabel('Số dòng mỗi trang').selectOption('20');
    else await button(page, action).click();
    await expect(page.getByRole('alert')).toHaveText('Giá từ phải là số nguyên dương.', {
      timeout: 2000,
    });
    await expect(lower(page)).toBeFocused();
    expect(reads).toBe(0);
    await expect(page.getByLabel('Số dòng mỗi trang')).toHaveValue('10');
    await button(page, 'Xóa lọc').click();
    await expect(page.locator('tbody tr')).toHaveCount(10);
    expect(await lower(page).evaluate((el) => el.validity.badInput)).toBeFalsy();
  });
}
test('No05 · từng giới hạn, khoảng giá và lọc hợp lệ', async ({ page }) => {
  const alert = page.getByRole('alert');
  for (const [min, max, key] of [
    ['0', '', 'Giá từ'],
    ['1', '1.25', 'Giá đến'],
    ['', '2147483648', 'Giá đến'],
    ['-1', '', 'Giá từ'],
  ]) {
    await lower(page).fill(min);
    await upper(page).fill(max);
    await button(page, 'Lọc').click();
    await expect(alert).toHaveText(key + ' phải là số nguyên dương.');
    await expect(page.getByLabel(key)).toBeFocused();
  }
  await lower(page).fill('2');
  await upper(page).fill('1');
  await upper(page).press('Enter');
  await expect(alert).toHaveText('Giá từ phải nhỏ hơn hoặc bằng giá đến.');
  await lower(page).fill('1');
  await upper(page).fill('2147483647');
  const done = page.waitForResponse((r) => r.url().includes(endpoint + '?'));
  await button(page, 'Tìm').click();
  const response = await done;
  expect(response.status()).toBe(200);
  expect(new URL(response.url()).searchParams.get('min')).toBe('1');
  await expect(alert).toHaveCount(0);
  await expect(page.locator('tbody tr')).toHaveCount(10);
});
test('No05 · API kiểm từng trường giá, No15 nhận giá bằng 0', async ({ page }) => {
  for (const [k, v, label] of [
    ['min', '0', 'Giá từ'],
    ['max', '1e', 'Giá đến'],
    ['max', '1.25', 'Giá đến'],
  ]) {
    const response = await page.request.get(endpoint + '?' + k + '=' + v);
    expect(response.status()).toBe(422);
    expect((await response.json()).errors[k]).toBe(label + ' phải là số nguyên dương.');
  }
  expect((await page.request.get('/api/shop/products.php?min=0')).status()).toBe(200);
});
test('No05 · không để lỗi cũ thay thông báo giá mới', async ({ page }) => {
  const held = Promise.withResolvers();
  await page.route('**/api/admin/products.php?*', (r) => held.resolve(r), { times: 1 });
  await button(page, 'Tìm').click();
  const old = await held.promise;
  await upper(page).fill('0');
  await button(page, 'Tìm').click();
  const error = page.getByRole('alert');
  await expect(error).toHaveText('Giá đến phải là số nguyên dương.');
  const done = page.waitForResponse((r) => r.request() === old.request());
  await old.fulfill({ status: 422, json: { success: false, message: 'Lỗi cũ' } });
  await done;
  await page.waitForLoadState('networkidle');
  await expect(error).toHaveText('Giá đến phải là số nguyên dương.');
});

test('No05 · xóa cả giá sai hoàn chỉnh và bộ lọc đã áp dụng', async ({ page }) => {
  await page.getByLabel('Tên hoặc mô tả').fill('Ivory');
  await button(page, 'Tìm').click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await upper(page).fill('0');
  await button(page, 'Lọc').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await button(page, 'Xóa lọc').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.locator('tbody tr')).toHaveCount(10);
  await expect(upper(page)).toHaveValue('');
});
