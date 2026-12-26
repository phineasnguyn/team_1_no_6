import { test, expect } from '@playwright/test';
test('T2 · public catalog and categories', async ({ page }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  await page.goto('/');
  await expect(page.locator('article')).toHaveCount(10);
  await expect(page.getByText('Áo khoác mẫu nội bộ')).toHaveCount(0);
  await page.getByLabel('Tìm sản phẩm').fill('Ivory');
  await page.getByLabel('Tìm kiếm', { exact: true }).click();
  await expect(page.locator('article')).toHaveCount(1);
  await page.getByRole('link', { name: 'Đăng nhập' }).click();
  await page.locator('[autocomplete=username]').fill('admin001');
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.getByText('Quản lý danh mục', { exact: false }).click();
  await page.getByText('+ Thêm danh mục').click();
  const name = 'QA ' + Date.now();
  await page.getByLabel('Thứ tự hiển thị').fill('0');
  await page.getByLabel('Tên danh mục').fill(name);
  await page.getByRole('button', { name: 'Xác nhận' }).click();
  await page.getByRole('button', { name: 'Đăng ký' }).click();
  await page.getByText('Về danh sách').click();
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await row.getByText('Xóa').click();
  await expect(row).toHaveCount(0);
  await page.getByText('admin001').click();
  await page.getByText('Đăng xuất').click();
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

async function signIn(page, admin) {
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await page.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/home$/);
}

test('A01 · admin returns home on login navigation and direct load', async ({ page }) => {
  await signIn(page, true);
  await page.getByRole('link', { name: /Quản lý danh mục/ }).click();
  await expect(page).toHaveURL(/#\/admin\/categories$/);
  await page.goto('/#/login');
  await expect(page).toHaveURL(/#\/home$/);
  // A new document must recover the current role from PHP before routing.
  await page.goto('/?reload=1#/login');
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByRole('link', { name: /Quản lý danh mục/ })).toBeVisible();
  await page.goto('/#/cart');
  await expect(page).toHaveURL(/#\/home$/);
  await page.goto('/?alias=1#/Login/');
  await expect(page).toHaveURL(/#\/home$/);
});

for (const width of [1280, 390]) {
  for (const admin of [true, false]) {
    const name = admin ? 'admin001' : 'Minh Anh';
    test('A01 · ' + name + ' · header and logout at ' + width, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/#/admin/categories');
      await expect(page).toHaveURL(/#\/login$/);
      await signIn(page, admin);
      const header = page.getByRole('banner');
      const toggle = header.getByRole('button', { name });
      const menu = header.locator('.dropdown');
      await expect(toggle).toBeVisible();
      const label = toggle.locator('.account-name');
      expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(page.getByRole('main')).not.toContainText(name);
      await expect(page.getByRole('link', { name: /Quản lý danh mục/ })).toHaveCount(admin ? 1 : 0);
      const avatar = toggle.locator('svg, img').first();
      await expect(avatar).toHaveCSS('width', '32px');
      await expect(avatar).toHaveCSS('height', '32px');
      await toggle.click();
      await expect(menu.locator('small')).toHaveText(/^Đăng nhập · \d{4}-\d\d-\d\d \d\d:\d\d$/);
      await expect(menu.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
      if (admin) await expect(menu.getByRole('link')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ path: testInfo.outputPath('header.png') });
      await page.getByRole('heading', { name: 'Xin chào' }).click({ position: { x: 4, y: 4 } });
      await expect(menu).toBeHidden();
      if (!admin) {
        await page.goto('/#/admin/categories');
        await expect(page).toHaveURL(/#\/login$/);
        await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
      }
      await toggle.click();
      await menu.getByRole('button', { name: 'Đăng xuất' }).click();
      await expect(toggle).toHaveCount(0);
      await expect(page).toHaveURL(/#\/login$/);
      await page.goto('/?signedOut=1#/admin/categories');
      await expect(page).toHaveURL(/#\/login$/);
      await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
      await expect(header.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();
    });
  }
}

test('A01-2 · native constraints show both errors before any request', async ({ page }, testInfo) => {
  await page.goto('/#/login');
  const login = page.getByLabel('Email hoặc tên quản trị', { exact: true });
  const password = page.getByLabel('Mật khẩu', { exact: true });
  const submit = page.getByRole('button', { name: 'Đăng nhập' });
  let posts = 0;
  page.on('request', (r) => {
    if (r.url().endsWith('/login.php')) posts++;
  });
  await submit.click();
  await expect(login).toHaveAccessibleDescription('Hãy nhập login id');
  await expect(password).toHaveAccessibleDescription('Hãy nhập password');
  await expect(login).toBeFocused();
  await expect(login).toHaveAttribute('aria-invalid', 'true');
  await expect(password).toHaveAttribute('aria-invalid', 'true');
  await login.pressSequentially('abc');
  await expect(login).not.toHaveAttribute('aria-invalid', 'true');
  await expect(password).toHaveAccessibleDescription('Hãy nhập password');
  await password.pressSequentially('12345');
  await submit.click();
  await expect(login).toHaveAccessibleDescription('Hãy nhập login id tối thiểu 4 ký tự');
  await expect(password).toHaveAccessibleDescription('Hãy nhập mật khẩu tối thiểu 6 ký tự');
  await expect(login).toHaveValue('abc');
  await expect(password).toHaveValue('');
  expect(posts).toBe(0);
  await page.screenshot({ path: testInfo.outputPath('login-fields.png') });
});

test('A01-2 · server errors, retry and success on mobile', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/login');
  const login = page.getByLabel('Email hoặc tên quản trị', { exact: true });
  const password = page.getByLabel('Mật khẩu', { exact: true });
  const submit = page.getByRole('button', { name: 'Đăng nhập' });
  await login.fill('  abc  ');
  await password.fill('      ');
  const response = page.waitForResponse((r) => r.url().endsWith('/login.php'));
  await submit.click();
  expect((await response).status()).toBe(422);
  await expect(login).toHaveAccessibleDescription('Hãy nhập login id tối thiểu 4 ký tự');
  await expect(password).toHaveAccessibleDescription('Hãy nhập password');
  await expect(password).toHaveValue('');
  await expect(login).toHaveValue('  abc  ');
  await page.screenshot({ path: testInfo.outputPath('login-mobile.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await login.fill('user1@example.test');
  await password.fill('Incorrect!');
  await submit.click();
  await expect(page.getByRole('alert')).toHaveText('Tài khoản hoặc mật khẩu không đúng.');
  await expect(login).toHaveValue('user1@example.test');
  await expect(password).toHaveValue('');
  await expect(password).toBeFocused();
  await expect(login).not.toHaveAttribute('aria-describedby');
  await expect(password).not.toHaveAttribute('aria-describedby');
  await password.fill('User123!');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await submit.click();
  await expect(page).toHaveURL(/#\/home$/);
});

test('A01-2 · account notices stay separate from input errors', async ({ page }) => {
  await page.goto('/#/login');
  for (const [email, message] of [
    ['pending@example.test', 'Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email.'],
    ['locked@example.test', 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.'],
  ]) {
    await page.locator('[autocomplete=username]').fill(email);
    const password = page.locator('[autocomplete=current-password]');
    await password.fill('User123!');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByRole('alert')).toHaveText(message);
    await expect(password).toHaveValue('');
    await expect(page.locator('[aria-invalid=true]')).toHaveCount(0);
  }
});

test('A01-2 · native rejection also reports whitespace in the other field', async ({ page }) => {
  await page.goto('/#/login');
  const login = page.getByLabel('Email hoặc tên quản trị', { exact: true });
  const password = page.getByLabel('Mật khẩu', { exact: true });
  let posts = 0;
  page.on('request', (r) => {
    if (r.url().endsWith('/login.php')) posts++;
  });
  for (const [id, pass, idError, passError] of [
    ['    ', '12345', 'Hãy nhập login id', 'Hãy nhập mật khẩu tối thiểu 6 ký tự'],
    ['  abc  ', '', 'Hãy nhập login id tối thiểu 4 ký tự', 'Hãy nhập password'],
    ['abc', '      ', 'Hãy nhập login id tối thiểu 4 ký tự', 'Hãy nhập password'],
    ['abcd', '12345', '', 'Hãy nhập mật khẩu tối thiểu 6 ký tự'],
    ['abc', '123456', 'Hãy nhập login id tối thiểu 4 ký tự', ''],
  ]) {
    await login.press('ControlOrMeta+a');
    await login.pressSequentially(id);
    if (pass) await password.pressSequentially(pass);
    await password.press('Enter');
    await expect(login).toHaveAccessibleDescription(idError);
    await expect(password).toHaveAccessibleDescription(passError);
    await expect(idError ? login : password).toBeFocused();
    await expect(password).toHaveValue('');
  }
  expect(posts).toBe(0);
});

async function categoriesPage(page) {
  await page.goto('/#/admin/categories');
  await page.getByRole('button', { name: '+ Thêm danh mục' }).click();
}

test('B03 · field errors, read-only preview, two forms and completion', async ({
  page,
  context,
}, testInfo) => {
  expect(process.env.TEST_DB).toBe('isolated');
  await signIn(page, true);
  await categoriesPage(page);
  const name = page.getByLabel('Tên danh mục', { exact: true });
  const order = page.getByLabel('Thứ tự hiển thị', { exact: true });
  const visible = page.getByRole('checkbox', { name: 'Hiển thị' });
  const preview = page.getByRole('button', { name: 'Xác nhận', exact: true });
  await expect(name).toHaveValue('');
  await expect(order).toHaveValue('');
  await expect(visible).toBeChecked();
  await preview.click();
  await expect(name).toHaveAccessibleDescription('Hãy nhập tên danh mục.');
  await expect(order).toHaveAccessibleDescription('Hãy nhập thứ tự hiển thị.');
  await name.fill('Á'.repeat(51));
  await order.fill('1.5');
  await visible.uncheck();
  await preview.click();
  await expect(name).toHaveAccessibleDescription('Không nhập quá 50 ký tự.');
  await expect(order).toHaveAccessibleDescription('Thứ tự phải là số nguyên từ 0 đến 999.');
  await expect(order).toHaveValue('1.5');
  await name.fill('Đồ len');
  await order.fill('999');
  await preview.click();
  await expect(name).toHaveAccessibleDescription('Tên danh mục đã tồn tại.');
  await expect(visible).not.toBeChecked();
  await page.screenshot({ path: testInfo.outputPath('category-error.png'), fullPage: true });
  const title = 'Khăn mùa đông ' + Date.now();
  await name.fill(title);
  await page.screenshot({ path: testInfo.outputPath('category-input.png'), fullPage: true });
  await preview.click();
  const summary = page.locator('dl');
  await expect(summary.locator('dd')).toHaveText([title, '999', 'Đang ẩn']);
  await expect(page.locator('form input')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('category-preview.png'), fullPage: true });
  await page.getByRole('button', { name: 'Sửa lại' }).click();
  await expect(name).toHaveValue(title);
  await expect(order).toHaveValue('999');
  await expect(visible).not.toBeChecked();
  await preview.click();
  await expect(summary).toBeVisible();
  const other = await context.newPage();
  await categoriesPage(other);
  const otherName = other.getByLabel('Tên danh mục', { exact: true });
  await otherName.fill(title);
  await other.getByLabel('Thứ tự hiển thị').fill('0');
  await other.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(other.locator('dl dd')).toHaveText([title, '0', 'Hiển thị']);
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await expect(page.getByText('Bạn đã đăng ký thành công danh mục.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Trở về trang chủ' })).toHaveAttribute('href', /#\/home$/);
  await page.screenshot({ path: testInfo.outputPath('category-done.png'), fullPage: true });
  await other.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await expect(otherName).toHaveAccessibleDescription('Tên danh mục đã tồn tại.');
  await expect(otherName).toHaveValue(title);
  await expect(other.getByLabel('Thứ tự hiển thị')).toHaveValue('0');
  await other.close();
  await page.getByText('Về danh sách').click();
  const row = page.getByRole('row').filter({ hasText: title });
  await expect(row.locator('td').nth(4)).toHaveText('Đang ẩn');
  page.once('dialog', (d) => d.accept());
  await row.getByRole('button', { name: 'Xóa' }).click();
  await expect(row).toHaveCount(0);
});

test('B03 · search, count, cancel, protected products and page after deletion', async ({ page }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  await signIn(page, true);
  await page.goto('/#/admin/categories');
  const search = async (q) => {
    await page.getByLabel('Tên danh mục').fill(q);
    await page.getByRole('button', { name: 'Tìm kiếm' }).click();
  };
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(10);
  await search('nội bộ');
  await expect(rows).toHaveCount(1);
  await expect(rows.locator('td').nth(3)).toHaveText('1');
  await expect(rows.locator('td').nth(4)).toHaveText('Đang ẩn');
  page.once('dialog', (d) => d.accept());
  await rows.getByRole('button', { name: 'Xóa' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'Danh mục đang có sản phẩm, không thể xóa. Hãy chuyển sản phẩm sang danh mục khác hoặc ẩn danh mục.',
  );
  await expect(rows).toHaveCount(1);
  const prefix = 'QA trang ' + Date.now();
  await search(prefix);
  await expect(page.getByText('0 danh mục', { exact: true })).toBeVisible();
  const session = await page.request.get('/api/session.php');
  const { data } = await session.json();
  const post = async (body) => {
    const res = await page.request.post('/api/admin/categories.php', {
      data: body,
      headers: { 'X-CSRF-Token': data.csrf },
    });
    expect(res.status()).toBe(200);
    return (await res.json()).data;
  };
  const ids = [];
  try {
    for (let i = 0; i < 11; i++) {
      const item = await post({ name: prefix + ' ' + i, sort_order: i, visible_flag: 1 });
      ids.push(item.id);
    }
    await search(prefix);
    await expect(page.getByText('11 danh mục', { exact: true })).toBeVisible();
    await expect(rows).toHaveCount(10);
    await expect(rows.first().locator('td').nth(1)).toHaveText(prefix + ' 10');
    const size = page.getByLabel('Số dòng mỗi trang');
    await size.selectOption('20');
    await expect(rows).toHaveCount(11);
    await size.selectOption('10');
    await expect(rows).toHaveCount(10);
    await page.getByRole('button', { name: 'Sau', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('td').first()).toHaveText('11');
    await search('x'.repeat(101));
    await expect(page.getByRole('alert')).toHaveText('Từ khóa tìm kiếm không được vượt quá 100 ký tự.');
    await page.getByLabel('Tên danh mục').fill(prefix);
    const remove = rows.getByRole('button', { name: 'Xóa' });
    let prompt;
    page.once('dialog', (d) => {
      prompt = d.message();
      return d.dismiss();
    });
    await remove.click();
    expect(prompt).toBe('Bạn có chắc chắn muốn xóa danh mục ' + prefix + ' 0?');
    await expect(rows).toHaveCount(1);
    page.once('dialog', (d) => d.accept());
    const response = page.waitForResponse(
      (r) => r.url().endsWith('categories.php') && r.request().method() === 'POST',
    );
    await remove.click();
    expect((await response).status()).toBe(200);
    ids.shift();
    await expect(rows).toHaveCount(10);
    await expect(page.getByText('1 / 1', { exact: true })).toBeVisible();
    await expect(page.getByText('10 danh mục', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Tên danh mục')).toHaveValue(prefix);

    // Simulate a second tab deleting the newest row before this tab confirms.
    await post({ action: 'delete', id: ids.pop() });
    page.once('dialog', (d) => d.accept());
    await rows.first().getByRole('button', { name: 'Xóa' }).click();
    await expect(page.getByRole('alert')).toHaveText('Danh mục không tồn tại.');
    await expect(rows).toHaveCount(9);
  } finally {
    for (const id of ids) await post({ action: 'delete', id });
  }
});

test('C15 · continuous numbering and product details across page sizes', async ({ page }, testInfo) => {
  await page.goto('/');
  const shop = page.locator('#shop');
  const cards = shop.getByRole('article');
  const response = await page.request.get('/api/shop/products.php?per_page=20');
  expect(response.ok()).toBe(true);
  const { data } = await response.json();
  expect(data.items).toHaveLength(16);
  await expect(shop.locator('sup')).toHaveText('16');
  const checkPage = async (start, end) => {
    const items = data.items.slice(start - 1, end);
    await expect(cards.locator('h3')).toHaveText(items.map((p) => p.name));
    await expect(cards.locator('small')).toHaveText(
      items.map((p, i) => {
        const stock = p.quantity ? 'Còn ' + p.quantity : 'Hết hàng';
        return String(start + i).padStart(2, '0') + ' · ' + p.category + ' · ' + stock;
      }),
    );
  };
  await checkPage(1, 10);
  await shop.getByRole('button', { name: 'Sau', exact: true }).click();
  await checkPage(11, 16);
  await expect(shop.locator('.pager span')).toHaveText('2 / 2');
  await shop.screenshot({ path: testInfo.outputPath('catalog-page-2.png') });
  await shop.getByLabel('Số dòng mỗi trang').selectOption('20');
  await checkPage(1, 16);
  await expect(shop.locator('.pager span')).toHaveText('1 / 1');
  await expect(cards.locator('.product span')).toHaveText(['Hết hàng', 'Hết hàng']);
  for (const [i, p] of data.items.entries()) {
    const card = cards.nth(i);
    await expect(card.getByText(p.price.toLocaleString('vi-VN') + ' ₫', { exact: true })).toBeVisible();
    const img = card.getByRole('img', { name: p.name, exact: true });
    await expect(img).toHaveAttribute('src', '/api/web/collection/' + p.avatar);
    await img.scrollIntoViewIfNeeded();
    await img.evaluate((image) => image.decode());
  }
});

test('C15 · new searches reset the page and empty results offer recovery', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  const shop = page.locator('#shop');
  const search = async (keyword) => {
    await page.getByRole('banner').getByLabel('Tìm sản phẩm').fill(keyword);
    await page.getByRole('banner').getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  };
  const cards = shop.getByRole('article');
  await shop.getByRole('button', { name: 'Sau', exact: true }).click();
  await expect(cards).toHaveCount(6);
  await search('Ivory');
  await expect(cards.locator('h3')).toHaveText(['Áo len Ivory']);
  await expect(cards.locator('small')).toHaveText(/^01 ·/);
  await expect(shop.locator('.pager span')).toHaveText('1 / 1');
  await search('Phom thoải mái');
  await expect(shop.locator('sup')).toHaveText('16');
  await expect(cards).toHaveCount(10);
  await shop.getByRole('button', { name: 'Sau', exact: true }).click();
  await expect(cards).toHaveCount(6);
  await expect(cards.first().locator('small')).toHaveText(/^11 ·/);
  await search('nội bộ');
  await expect(shop.locator('sup')).toHaveText('0');
  await expect(cards).toHaveCount(0);
  await expect(shop.getByText('Không tìm thấy sản phẩm.')).toBeVisible();
  await shop.screenshot({ path: testInfo.outputPath('catalog-empty.png') });
  await shop.getByRole('button', { name: 'Xem lại' }).click();
  await expect(page.getByRole('banner').getByLabel('Tìm sản phẩm')).toHaveValue('');
  await expect(cards).toHaveCount(10);
  await expect(cards.first().locator('small')).toHaveText(/^01 ·/);
});

test('C15 · changing the keyword before clicking Next starts a new result set', async ({ page }) => {
  await page.goto('/');
  const shop = page.locator('#shop');
  const next = shop.getByRole('button', { name: 'Sau', exact: true });
  await expect(next).toBeEnabled();
  await page.getByRole('banner').getByLabel('Tìm sản phẩm').fill('Ivory');
  await next.click();
  await expect(shop.locator('sup')).toHaveText('1');
  await expect(shop.locator('.pager span')).toHaveText('1 / 1');
  await expect(shop.locator('article h3')).toHaveText(['Áo len Ivory']);
  await expect(shop.locator('article small')).toHaveText(/^01 ·/);
});
