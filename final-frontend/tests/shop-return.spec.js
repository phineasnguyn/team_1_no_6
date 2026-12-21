import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

for (const width of [390, 1280]) {
  test('Trang đã áp dụng qua đăng nhập, bỏ nháp và giữ bộ lọc ' + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 830 });
    const url = '/#/?min=0&max=99999999&sort=asc&per_page=10&page=2';
    await p.goto(url);
    await expect(p.locator('.pager span')).toHaveText('2 / 2');
    const rows = await p.locator('article h3').allTextContents();
    await p.getByLabel('Tìm sản phẩm').fill('Ivory');
    await p.getByLabel('Sắp xếp').selectOption('name');
    await p.locator('article .buy button:enabled').first().click();
    await expect(p).toHaveURL(/#\/login\?/);
    await p.reload();
    await p.locator('[autocomplete=username]').fill('user1@example.test');
    await p.locator('[autocomplete=current-password]').fill('User123!');
    await button(p, 'Đăng nhập').click();
    await expect(p.locator('.pager span')).toHaveText('2 / 2');
    await expect(p.locator('article h3')).toHaveText(rows);
    await expect(p.getByLabel('Tìm sản phẩm')).toHaveValue('');
    await expect(p.getByLabel('Sắp xếp')).toHaveValue('asc');
    const q = Object.fromEntries(new URLSearchParams(new URL(p.url()).hash.split('?')[1]));
    expect(q).toEqual({ min: '0', max: '99999999', sort: 'asc', per_page: '10', page: '2' });
    await expect(p.getByText('Xin chào Minh Anh', { exact: true })).toBeVisible();
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
test('Đăng ký trên mobile và bộ lọc giá', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto('/#/');
  await expect(p.locator('.pager span')).toBeVisible();
  const link = p.getByRole('link', { name: 'Đăng ký', exact: true });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', '#/register');
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const min = p.getByLabel('Giá từ'),
    max = p.getByLabel('Giá đến');
  for (const [a, b, message] of [
    ['-1', '', 'Giá từ phải là số nguyên dương.'],
    ['0', '0.5', 'Giá đến phải là số nguyên dương.'],
    ['5', '2', 'Giá từ phải nhỏ hơn hoặc bằng giá đến.'],
  ]) {
    await min.fill(a);
    await max.fill(b);
    await button(p, 'Lọc').click();
    await expect(p.getByRole('alert')).toHaveText(message);
    await expect(p.locator('article')).toHaveCount(0);
  }
  await min.fill('0');
  await max.fill('0');
  await button(p, 'Lọc').click();
  await expect(p.getByText(/Không tìm thấy sản phẩm/)).toBeVisible();
  await button(p, 'Xóa lọc').click();
  await expect(p.locator('article')).toHaveCount(10);
  await link.click();
  await expect(p.locator('h1')).toHaveText('Đăng ký');
});
test('Bốn thứ tự sản phẩm và đổi điều kiện khi sang trang', async ({ page: p }) => {
  for (const sort of ['', 'asc', 'desc', 'name']) {
    const result = await (await p.request.get('/api/shop/products.php?per_page=20&sort=' + sort)).json();
    const items = result.data.items;
    expect(items.length).toBeGreaterThan(10);
    const cmp = {
      '': (a, b) => b.id - a.id,
      asc: (a, b) => a.price - b.price,
      desc: (a, b) => b.price - a.price,
      name: (a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' }),
    };
    expect(items).toEqual(items.slice().sort(cmp[sort]));
  }
  await p.goto('/#/?page=1');
  await expect(p.locator('.pager span')).toHaveText('1 / 2');
  await p.getByLabel('Sắp xếp').selectOption('desc');
  await button(p, 'Sau').click();
  await expect(p).toHaveURL(/sort=desc/);
  await expect(p.locator('.pager span')).toHaveText('1 / 2');
});

test('Khôi phục từ khóa và danh mục, chỉ quay lại shop', async ({ page: p }) => {
  await p.goto('/#/?q=Ivory&category_id=2&per_page=20&page=1');
  await expect(p.locator('#shop article h3')).toHaveText('Áo len Ivory');
  await p.getByLabel('Danh mục').selectOption('');
  await p.getByLabel('Tìm sản phẩm').fill('NoResult');
  await button(p, 'Thêm vào giỏ').click();
  await expect(p.locator('[autocomplete=username]')).toBeVisible();
  await p.goto(p.url() + '&next=%2Fadmin%2Fusers');
  await p.locator('[autocomplete=username]').fill('user1@example.test');
  await p.locator('[autocomplete=current-password]').fill('User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('article h3')).toHaveText('Áo len Ivory');
  await expect(p.getByLabel('Danh mục')).toHaveValue('2');
  await expect(p.getByLabel('Tìm sản phẩm')).toHaveValue('Ivory');
  await expect(p.getByLabel('Giỏ hàng')).toHaveText('0');
  expect(new URL(p.url()).hash).not.toContain('next');
});

test('Kiểm tra lại số lượng, hết hàng và ẩn danh mục sau khi tải', async ({
  page: p,
  browser,
  baseURL,
}) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect(['localhost', '127.0.0.1']).toContain(new URL(baseURL).hostname);
  expect((await p.request.get('/api/session.php', { maxRedirects: 0 })).headers()['x-winter-test']).toBe(
    'isolated',
  );
  await login(p, false);
  await p.goto('/#/?q=Ivory');
  const item = p.locator('article');
  await expect(item.locator('h3')).toHaveText('Áo len Ivory');
  const added = async (q, msg) => {
    await item.getByRole('spinbutton').fill(q);
    await button(item, 'Thêm vào giỏ').click();
    await expect(p.getByRole('status')).toHaveText(msg);
  };
  await added('0', 'Số lượng phải là số nguyên lớn hơn 0.');
  const admin = await browser.newPage({ baseURL });
  try {
    await login(admin);
    const get = async (path) => (await (await admin.request.get('/api/' + path)).json()).data;
    const { csrf } = await get('session.php');
    const save = async (path, data) => {
      const r = await admin.request.post('/api/admin/' + path + '.php', {
        data,
        headers: { 'X-CSRF-Token': csrf },
      });
      expect(r.status()).toBe(200);
    };
    const [product] = (await get('shop/products.php?q=Ivory')).items;
    const category = await get('admin/categories.php?id=' + product.category_id);
    await added(
      String(product.quantity + 1),
      'Chỉ còn ' + product.quantity + ' sản phẩm, trong giỏ đã có 0.',
    );
    await save('products', { ...product, quantity: 0, original_quantity: product.quantity });
    try {
      await added('1', 'Sản phẩm đã hết hàng.');
    } finally {
      await save('products', { ...product, original_quantity: 0 });
    }
    await save('categories', { ...category, visible_flag: 0 });
    try {
      await added('1', 'Sản phẩm không tồn tại.');
    } finally {
      await save('categories', category);
    }
    await expect(p.getByLabel('Giỏ hàng')).toHaveText('0');
    const cart = async () => (await (await p.request.get('/api/shop/cart.php')).json()).data;
    expect((await cart()).items).toEqual([]);
    const session = await (await p.request.get('/api/session.php')).json();
    try {
      await added('1', 'Đã thêm Áo len Ivory vào giỏ hàng.');
      await added(
        String(product.quantity),
        'Chỉ còn ' + product.quantity + ' sản phẩm, trong giỏ đã có 1.',
      );
      expect((await cart()).count).toBe(1);
    } finally {
      const deleted = await p.request.post('/api/shop/cart.php', {
        headers: { 'X-CSRF-Token': session.data.csrf },
        data: { action: 'delete', product_id: product.id },
      });
      expect(deleted.status()).toBe(200);
    }
    expect((await cart()).items).toEqual([]);
  } finally {
    await admin.close();
  }
});

test('Giá đang gõ dở không được coi là bỏ trống', async ({ page: p }) => {
  await p.goto('/#/');
  await expect(p.locator('.pager span')).toBeVisible();
  const min = p.getByLabel('Giá từ');
  for (const target of ['Sau', 'Lọc', 'Tìm kiếm']) {
    await min.pressSequentially('1e');
    await button(p, target).click();
    await expect(p.getByRole('alert')).toHaveText('Giá từ phải là số nguyên dương.');
    await button(p, 'Xóa lọc').click();
    await expect(p.locator('.pager span')).toBeVisible();
    await expect(min).toHaveValue('');
  }
});
test('Chỉ gửi tham số danh sách đã biết tới API', async ({ page: p }) => {
  const seen = [];
  p.on('request', (r) => {
    if (r.url().includes('/api/shop/products.php')) seen.push(new URL(r.url()).searchParams);
  });
  await p.goto('/#/?unused=QA&page=1');
  await expect(p.locator('.pager span')).toBeVisible();
  await p.goto('/#/?unused=QA&page=2');
  await expect(p.locator('.pager span')).toHaveText('2 / 2');
  await button(p, 'Lọc').click();
  await expect(p.locator('.pager span')).toHaveText('1 / 2');
  expect(seen.length).toBeGreaterThanOrEqual(3);
  expect(seen.some((q) => q.has('unused'))).toBe(false);
});
