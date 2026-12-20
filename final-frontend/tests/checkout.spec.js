import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

async function isolated(p) {
  expect(process.env.TEST_DB).toBe('isolated');
  const check = await p.request.get('/api/session.php', { maxRedirects: 0 });
  expect(['localhost', '127.0.0.1']).toContain(new URL(check.url()).hostname);
  expect(check.headers()['x-winter-test']).toBe('isolated');
}
test('Nhập và sửa địa chỉ, lỗi từng ô, biên và giữ dữ liệu', async ({ page: p }) => {
  await isolated(p);
  await login(p, false);
  const api = async (path, body) => {
    const { data } = await (await p.request.get('/api/session.php')).json();
    return p.request.post('/api/shop/' + path + '.php', {
      data: body,
      headers: { 'X-CSRF-Token': data.csrf },
    });
  };
  const read = async () => (await (await p.request.get('/api/shop/cart.php')).json()).data.items;
  expect(await read()).toEqual([]);
  expect((await api('cart', { action: 'add', product_id: 2, quantity: 1 })).ok()).toBe(true);
  try {
    await p.goto('/#/cart');
    await button(p, 'Đặt hàng').click();
    const name = p.getByLabel('Người nhận'),
      phone = p.getByLabel('Số điện thoại'),
      address = p.getByLabel('Địa chỉ giao hàng'),
      note = p.getByLabel('Ghi chú');
    await expect(name).toHaveValue('Minh Anh');
    await name.fill('');
    const submit = () => button(p, 'Xác nhận').click();
    await submit();
    await expect(p.getByRole('alert')).toHaveCount(3);
    await expect(name).toHaveAccessibleDescription('Hãy nhập tên người nhận.');
    await expect(phone).toHaveAccessibleDescription('Hãy nhập số điện thoại.');
    await expect(address).toHaveAccessibleDescription('Hãy nhập địa chỉ giao hàng.');
    await name.fill('đ'.repeat(51));
    await phone.fill('090000000');
    await address.fill('đ'.repeat(251));
    await note.fill('đ'.repeat(501));
    await submit();
    await expect(p.getByRole('alert')).toHaveCount(4);
    await expect(note).toHaveAccessibleDescription('Không nhập quá 500 ký tự.');
    await expect(address).toHaveValue('đ'.repeat(251));
    for (const v of ['1111111111', '090000000a', '090000000000']) {
      const r = await api('checkout', { preview: true, receiver_name: 'QA', phone: v, address: 'QA' });
      expect(r.status()).toBe(422);
      expect((await r.json()).errors.phone).toBe('Số điện thoại không đúng định dạng.');
    }
    await name.fill('đ'.repeat(50));
    await phone.fill('09000000000');
    await address.fill('đ'.repeat(250));
    await note.fill('đ'.repeat(500));
    await submit();
    await expect(p.locator('dl')).toContainText('đ'.repeat(500));
    await expect(p.locator('form input:visible,form textarea:visible')).toHaveCount(0);
    await button(p, 'Sửa lại').click();
    await expect(phone).toHaveValue('09000000000');
    await expect(name).toHaveValue('đ'.repeat(50));
    await expect(note).toHaveValue('đ'.repeat(500));
    await phone.fill('0900000000');
    await note.fill('');
    await submit();
    await expect(p.locator('dl')).toContainText('0900000000');
    await p.route(
      '**/api/shop/checkout.php',
      (r) =>
        r.fulfill({
          status: 500,
          json: { success: false, message: 'Đặt hàng không thành công, vui lòng thử lại.' },
        }),
      { times: 1 },
    );
    await button(p, 'Đặt hàng ngay').click();
    await expect(p.getByRole('alert')).toHaveText('Đặt hàng không thành công, vui lòng thử lại.');
    await expect(p.locator('dl')).toContainText('0900000000');
    expect(await read()).toHaveLength(1);
    await p.route('**/api/shop/checkout.php', (r) =>
      r.fulfill({
        json: { success: true, data: { id: 1, order_code: 'QA-1', total: 1000, mail_sent: false } },
      }),
    );
    await button(p, 'Đặt hàng ngay').click();
    await expect(p.getByText('Chưa gửi được email xác nhận.')).toBeVisible();
    await expect(button(p, 'Đặt hàng ngay')).toHaveCount(0);
  } finally {
    expect((await api('cart', { action: 'delete', product_id: 2 })).ok()).toBe(true);
  }
});
for (const paid of [false, true]) {
  test('Đổi người mua xóa ' + (paid ? 'biên nhận' : 'địa chỉ'), async ({ page: p }) => {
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
          : { order_code: 'QA-1', email: 'old@example.test', total: 1000, mail_sent: true },
      ),
    );
    await p.goto('/#/cart');
    await button(p, 'Đặt hàng').click();
    await p.getByLabel('Số điện thoại').fill('0900000000');
    await p.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ cũ');
    await button(p, 'Xác nhận').click();
    await expect(p.locator('dl')).toContainText('Địa chỉ cũ');
    if (paid) {
      await button(p, 'Đặt hàng ngay').click();
      await expect(p.locator('.panel')).toContainText('old@example.test');
    }
    id = 2;
    await p.goto('/#/cart?other=1');
    await expect(p.locator('.account-name')).toHaveText('User 2');
    await expect(p.getByText('Giỏ hàng chưa có sản phẩm.')).toBeVisible();
    await expect(p.locator('main')).not.toContainText(/old@example|Địa chỉ cũ/);
  });
}
