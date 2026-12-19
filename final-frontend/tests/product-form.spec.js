import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

import { readFileSync } from 'node:fs';
async function isolated(p) {
  expect(process.env.TEST_DB).toBe('isolated');
  const check = await p.request.get('/api/session.php', { maxRedirects: 0 });
  expect(['localhost', '127.0.0.1']).toContain(new URL(check.url()).hostname);
  expect(check.headers()['x-winter-test']).toBe('isolated');
}
const jpg = readFileSync('../final-api/web/collection/14.jpg');
const file = (size = jpg.length) => ({
  name: 'qa.jpg',
  mimeType: 'image/jpeg',
  buffer: Buffer.concat([jpg, Buffer.alloc(size - jpg.length)]),
});
test.beforeEach(async ({ page: p }) => {
  await isolated(p);
  await login(p);
  await p.goto('/#/admin/products');
  await button(p, '+ Thêm sản phẩm').click();
});
test('Sáu lỗi, nhãn xác nhận và giữ ảnh khi sửa', async ({ page: p }) => {
  const confirm = button(p, 'Xác nhận');
  await confirm.click();
  await expect(p.getByRole('alert')).toHaveCount(6);
  const name = p.getByLabel('Tên sản phẩm');
  await expect(name).toHaveAccessibleDescription('Hãy nhập tên sản phẩm.');
  await name.fill('Mẫu thử ' + Date.now());
  await expect(p.getByRole('alert')).toHaveCount(5);
  await p.locator('fieldset select').selectOption({ index: 1 });
  await p.getByLabel('Mô tả').fill('Mô tả thử');
  await p.getByLabel('Số lượng').fill('0');
  await p.getByLabel('Giá bán').fill('320000');
  const upload = p.locator('[type=file]');
  await upload.setInputFiles(file(6 * 1024 * 1024));
  await confirm.click();
  await expect(upload).toHaveAccessibleDescription('Avatar không vượt quá 2MB.');
  await expect(p.getByRole('alert')).toHaveCount(1);
  await upload.setInputFiles(file());
  await confirm.click();
  await expect(p.locator('dl')).toContainText('320.000');
  await expect(p.locator('dl')).toContainText('Mô tả thử');
  await expect(p.locator('form input:visible,form select:visible,form textarea:visible')).toHaveCount(0);
  await expect(p.getByAltText('Ảnh xem trước')).toBeVisible();
  await button(p, 'Sửa lại').click();
  expect(await upload.evaluate((el) => el.files[0].name)).toBe('qa.jpg');
  await confirm.click();
  await expect(p.locator('dl')).toBeVisible();
});
test('Biên sản phẩm, MIME, kiểm tra lại trùng, kho và dọn ảnh', async ({ page: p }) => {
  const { data } = await (await p.request.get('/api/session.php')).json();
  const post = async (fields, code = 200) => {
    const r = await p.request.post('/api/admin/products.php', {
      multipart: fields,
      headers: { 'X-CSRF-Token': data.csrf },
    });
    expect(r.status()).toBe(code);
    return r.json();
  };
  const name = ('QA' + Date.now()).padEnd(100, 'đ');
  const a = {
    name,
    category_id: '1',
    description: 'đ'.repeat(1000),
    quantity: '0',
    price: '1000',
    avatar: file(),
  };
  const limit = 2 * 1024 * 1024;
  const bad = await post(
    {
      ...a,
      name: name + 'A',
      description: a.description + 'a',
      category_id: '9999999',
      quantity: '-1',
      price: '999',
      avatar: { ...file(), buffer: Buffer.from('fake') },
    },
    422,
  );
  expect(Object.keys(bad.errors).sort()).toEqual([
    'avatar',
    'category_id',
    'description',
    'name',
    'price',
    'quantity',
  ]);
  const high = await post(
    { ...a, quantity: '100000', price: '100000001', avatar: file(limit + 1) },
    422,
  );
  expect(Object.keys(high.errors).sort()).toEqual(['avatar', 'price', 'quantity']);
  for (const size of [limit - 1, limit])
    await post({ ...a, preview: '1', price: '100000000', quantity: '99999', avatar: file(size) });
  const find = async () =>
    (await (await p.request.get('/api/admin/products.php?q=' + encodeURIComponent(name))).json()).data
      .items[0];
  expect(await find()).toBeUndefined();
  await post(a);
  const saved = await find();
  const image = async (f) => (await p.request.get('/api/web/avatar/' + f)).status();
  try {
    expect(saved.quantity).toBe(0);
    expect(saved.description).toBe(a.description);
    expect((await post(a, 422)).errors.name).toBe('Tên sản phẩm đã tồn tại.');
    const edit = { ...a, id: String(saved.id), original_quantity: '0', quantity: '99999' };
    delete edit.avatar;
    await post(edit);
    expect((await find()).avatar).toBe(saved.avatar);
    await post({ ...edit, avatar: file() }, 409);
    expect((await find()).quantity).toBe(99999);
    expect(await image(saved.avatar)).toBe(200);
    await post({ ...edit, original_quantity: '99999', avatar: file() });
    expect(await image(saved.avatar)).toBe(404);
  } finally {
    const last = await find();
    await post({ id: String(saved.id), action: 'delete' });
    expect(await image(last.avatar)).toBe(404);
  }
});
test('Chặn mở form khác khi đang tải sản phẩm theo ID', async ({ page: p }) => {
  const wait = Promise.withResolvers(),
    pending = Promise.withResolvers();
  await p.route('**/admin/products.php?id=1', async (r) => {
    pending.resolve();
    await wait.promise;
    await r.continue();
  });
  await p.goto('/#/admin/products?id=1');
  await pending.promise;
  try {
    await expect(button(p, '+ Thêm sản phẩm')).toHaveCount(0);
    await expect(p.locator('tbody')).toHaveCount(0);
  } finally {
    wait.resolve();
  }
  await expect(p.getByRole('heading', { name: 'Sửa sản phẩm' })).toBeVisible();
  await expect(p.getByLabel('Tên sản phẩm')).not.toHaveValue('');
});
