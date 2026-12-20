import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
for (const scenario of ['địa chỉ', 'biên nhận', 'thông tin khi quay lại tab']) {
  test('Đổi người mua xóa ' + scenario, async ({ page: p }) => {
    let id = 1;
    const ok = (r, data) => r.fulfill({ json: { success: true, data } });
    const cart = {
      items: [{ product_id: 1, name: 'QA', price: 1000, quantity: 1, stock: 1, visible_flag: 1 }],
      count: 1,
      total: 1000,
    };
    await p.route('**/api/session.php', (r) =>
      ok(r, { actor: { role: 'user', id, name: 'User ' + id }, csrf: 'qa-' + id }),
    );
    await p.route('**/api/shop/cart.php', (r) =>
      ok(r, id === 1 ? cart : { items: [], count: 0, total: 0 }),
    );
    await p.route('**/api/shop/checkout.php', (r) =>
      ok(
        r,
        r.request().postDataJSON().preview
          ? { ...cart, version: 'QA' }
          : { order_code: 'QA-1', total: 1000, mail_sent: true },
      ),
    );
    await p.goto('/#/cart');
    await button(p, 'Đặt hàng').click();
    await p.getByLabel('Số điện thoại').fill('0900000000');
    await p.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ cũ');
    await button(p, 'Xác nhận').click();
    await expect(p.locator('dl')).toContainText('Địa chỉ cũ');
    await expect(button(p, 'Đặt hàng ngay')).toBeVisible();
    if (scenario === 'biên nhận') {
      await button(p, 'Đặt hàng ngay').click();
      await expect(p.locator('.panel')).toContainText('QA-1');
    }
    id = 2;
    if (scenario === 'thông tin khi quay lại tab') {
      await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    } else {
      await p.goto('/#/cart?other=1');
    }
    await expect(p.locator('.account-name')).toHaveText('User 2');
    await expect(p.getByLabel('Địa chỉ giao hàng')).toHaveCount(0);
    await expect(p.locator('main')).not.toContainText('Địa chỉ cũ');
    await expect(p.locator('main')).not.toContainText('QA-1');
    await expect(p.getByText('Giỏ hàng chưa có sản phẩm.')).toBeVisible();
  });
}

test('A→B→A không áp dụng xác nhận muộn của lượt mua trước', async ({ page: p }) => {
  let id = 1;
  const ok = (r, data) => r.fulfill({ json: { success: true, data } });
  const cart = {
    items: [{ product_id: 1, name: 'QA', price: 1000, quantity: 1, stock: 3, visible_flag: 1 }],
    count: 1,
    total: 1000,
  };
  const start = Promise.withResolvers(),
    end = Promise.withResolvers();
  await p.route('**/api/session.php', (r) =>
    ok(r, { actor: { role: 'user', id, name: 'User ' + id }, csrf: 'qa-' + id }),
  );
  await p.route('**/api/shop/cart.php', (r) => ok(r, cart));
  await p.route('**/api/shop/checkout.php', async (r) => {
    start.resolve();
    await end.promise;
    await ok(r, { ...cart, version: 'old' });
  });
  await p.goto('/#/cart');
  await button(p, 'Đặt hàng').click();
  await p.getByLabel('Số điện thoại').fill('0900000000');
  await p.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ cũ');
  await button(p, 'Xác nhận').click();
  await start.promise;
  id = 2;
  await p.goto('/#/cart?user=2');
  await expect(p.locator('.account-name')).toHaveText('User 2');
  await expect(button(p, 'Đặt hàng')).toBeVisible();
  id = 1;
  await p.goto('/#/cart?user=1');
  await expect(p.locator('.account-name')).toHaveText('User 1');
  await button(p, 'Đặt hàng').click();
  await p.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ mới');
  const done = p.waitForResponse('**/api/shop/checkout.php');
  end.resolve();
  await (await done).finished();
  await expect(p.getByLabel('Địa chỉ giao hàng')).toHaveValue('Địa chỉ mới');
  await expect(button(p, 'Xác nhận')).toBeEnabled();
  await expect(button(p, 'Đặt hàng ngay')).toHaveCount(0);
});
test('Chỉ nhận lượt xác minh phiên mới nhất và thử lại sau lỗi', async ({ page: p }) => {
  let id = 1;
  const ok = (r, data) => r.fulfill({ json: { success: true, data } });
  const actor = (n) => ({ actor: { role: 'user', id: n, name: 'User ' + n }, csrf: 'q' + n });
  await p.route('**/api/session.php', (r) => ok(r, actor(id)));
  await p.route('**/api/shop/cart.php', (r) =>
    ok(r, {
      items: [{ product_id: 1, name: 'QA', price: 1, quantity: 1, stock: 3, visible_flag: 1 }],
      count: 1,
      total: 1,
    }),
  );
  await p.goto('/#/cart');
  await button(p, 'Đặt hàng').click();
  await p.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ A');
  const start = Promise.withResolvers(),
    end = Promise.withResolvers();
  await p.route(
    '**/api/session.php',
    async (r) => {
      start.resolve();
      await end.promise;
      await ok(r, actor(1));
    },
    { times: 1 },
  );
  const focus = () => p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await focus();
  await start.promise;
  await expect(p.getByLabel('Địa chỉ giao hàng')).toHaveCount(0);
  id = 2;
  await focus();
  await expect(p.locator('.account-name')).toHaveText('User 2');
  const done = p.waitForResponse('**/api/session.php');
  end.resolve();
  await (await done).finished();
  await expect(button(p, 'Đặt hàng')).toBeVisible();
  await expect(p.locator('.account-name')).toHaveText('User 2');
  await p.route('**/api/session.php', (r) => r.abort(), { times: 1 });
  await focus();
  await expect(p.getByRole('alert')).toContainText('xác minh');
  await focus();
  await button(p, 'Đặt hàng').click();
  await expect(p.getByLabel('Người nhận')).toHaveValue('User 2');
  await expect(p.getByLabel('Địa chỉ giao hàng')).toHaveValue('');
});

test('Đăng nhập B trong tab khác xóa địa chỉ A dù tab giỏ chưa nhận focus', async ({
  page: a,
  context,
}) => {
  expect(process.env.TEST_DB).toBe('isolated');
  const login = async (page, id) => {
    await page.goto('/#/login');
    await page.locator('[autocomplete=username]').fill('user' + id + '@example.test');
    await page.locator('[autocomplete=current-password]').fill('User123!');
    await button(page, 'Đăng nhập').click();
    await expect(page.locator('h1')).toHaveText('Xin chào');
  };
  const cart = async (action) => {
    const {
      data: { csrf, actor },
    } = await (await a.request.get('/api/session.php')).json();
    expect(actor.id).toBe(1);
    const res = await a.request.post('/api/shop/cart.php', {
      headers: { 'X-CSRF-Token': csrf },
      data: { action, product_id: 2, quantity: 1 },
    });
    expect(res.ok()).toBe(true);
  };
  await login(a, 1);
  expect((await (await a.request.get('/api/shop/cart.php')).json()).data.count).toBe(0);
  await cart('add');
  try {
    await a.goto('/#/cart');
    await button(a, 'Đặt hàng').click();
    await a.getByLabel('Số điện thoại').fill('0900000000');
    await a.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ A');
    await button(a, 'Xác nhận').click();
    await expect(button(a, 'Đặt hàng ngay')).toBeVisible();
    const b = await context.newPage();
    await login(b, 2);
    await expect(a.locator('.account-name')).toHaveText(await b.locator('.account-name').innerText());
    await expect(a.locator('main')).not.toContainText('Địa chỉ A');
    await expect(a.getByLabel('Địa chỉ giao hàng')).toHaveCount(0);
    await expect(a.getByText('Giỏ hàng chưa có sản phẩm.')).toBeVisible();
  } finally {
    await login(a, 1);
    await cart('delete');
  }
});

for (const endpoint of ['cart', 'checkout']) {
  test('Bỏ qua 401 muộn từ ' + endpoint + ' của người mua trước', async ({ page: p }) => {
    let id = 1;
    const wait = Promise.withResolvers(),
      release = Promise.withResolvers();
    const ok = (r, data) => r.fulfill({ json: { success: true, data } });
    const cart = {
      items: [{ product_id: 1, name: 'QA', price: 1, quantity: 1, stock: 3, visible_flag: 1 }],
      count: 1,
      total: 1,
    };
    await p.route('**/api/session.php', (r) =>
      ok(r, { actor: { role: 'user', id, name: 'User ' + id }, csrf: 'qa-' + id }),
    );
    await p.route('**/api/shop/cart.php', (r) => ok(r, cart));
    await p.goto('/#/cart');
    await button(p, 'Đặt hàng').click();
    await p.getByLabel('Số điện thoại').fill('0900000000');
    await p.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ A');
    const pattern = '**/api/shop/' + endpoint + '.php';
    await p.route(
      pattern,
      async (r) => {
        wait.resolve();
        await release.promise;
        await r.fulfill({ status: 401, json: { success: false, message: 'Phiên A đã hết hạn' } });
      },
      { times: 1 },
    );
    if (endpoint === 'cart') {
      await button(p, 'Về giỏ hàng').click();
      await button(p, '+').click();
    } else await button(p, 'Xác nhận').click();
    await wait.promise;
    id = 2;
    await p.goto('/#/cart?user=2');
    await expect(p.locator('.account-name')).toHaveText('User 2');
    await expect(button(p, 'Đặt hàng')).toBeVisible();
    const done = p.waitForResponse((r) => r.status() === 401);
    release.resolve();
    await (await done).finished();
    await button(p, 'Đặt hàng').click({ timeout: 2500 });
    await expect(p.getByLabel('Người nhận')).toHaveValue('User 2');
    await expect(p.getByLabel('Địa chỉ giao hàng')).toHaveValue('');
    await expect(p).toHaveURL(/#\/cart\?user=2$/);
  });
}
