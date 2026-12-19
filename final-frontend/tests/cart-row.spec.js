import { test, expect } from '@playwright/test';
import { client } from '../../tests/api/client.mjs';

test('No16 · dòng lỗi, tồn thay đổi, xóa đúng giỏ', async ({ page: p, baseURL }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect(['localhost', '127.0.0.1']).toContain(new URL(baseURL).hostname);
  expect((await p.request.get('/api/session.php', { maxRedirects: 0 })).headers()['x-winter-test']).toBe(
    'isolated',
  );
  const [buyer, other, admin] = await Promise.all(
    Array.from({ length: 3 }, () => client(new URL('/api', baseURL).href)),
  );
  for (const [i, call] of [buyer, other].entries()) {
    await call('login.php', { login: 'user' + (i + 1) + '@example.test', password: 'User123!' });
    expect((await call('shop/cart.php')).items).toEqual([]);
  }
  await admin('login.php', { login: 'admin001', password: 'Admin123!' });
  const product = await admin('admin/products.php?id=2');
  const category = await admin('admin/categories.php?id=' + product.category_id);
  const stock = (quantity, original_quantity) =>
    admin('admin/products.php', { ...product, quantity, original_quantity });
  const cart = (call, action) => call('shop/cart.php', { action, product_id: 2, quantity: 1 });
  const count = async (call) => (await call('shop/cart.php')).count;
  const button = (name) => p.getByRole('button', { name, exact: true });
  try {
    await cart(buyer, 'add');
    await cart(other, 'add');
    await p.goto('/#/login');
    await p.locator('[autocomplete=username]').fill('user1@example.test');
    await p.locator('[autocomplete=current-password]').fill('User123!');
    await button('Đăng nhập').click();
    await expect(p.locator('h1')).toHaveText('Xin chào');
    await p.goto('/#/cart');
    const row = p.getByRole('row').filter({ hasText: product.name });
    const input = row.getByRole('spinbutton');
    const change = async (value, expected) => {
      await input.fill(String(value));
      await input.blur();
      await expect(input).toHaveValue(String(expected));
    };
    await expect(button('−')).toBeDisabled();
    await button('+').click();
    await expect(input).toHaveValue('2');
    await button('−').click();
    await expect(input).toHaveValue('1');
    await change(3, 3);
    await expect(p.getByLabel('Giỏ hàng')).toHaveText('3');
    for (const value of [0, -1, 1.5, '', product.quantity + 1]) {
      await change(value, 3);
      await expect(row.getByRole('alert')).toHaveText(
        value > product.quantity
          ? 'Chỉ còn ' + product.quantity + ' sản phẩm.'
          : 'Số lượng phải là số nguyên lớn hơn 0.',
      );
      expect(await count(buyer)).toBe(3);
    }
    await stock(0, product.quantity);
    try {
      await change(0, 3);
      await expect(row.getByRole('alert')).toHaveText('Số lượng phải là số nguyên lớn hơn 0.');
      await expect(row).toContainText('Chỉ còn 0 sản phẩm.');
      await expect(button('Đặt hàng')).toBeDisabled();
    } finally {
      await stock(product.quantity, 0);
    }
    await stock(2, product.quantity);
    try {
      // Simulate a stock change between the failed POST and the subsequent GET.
      await p.route(
        '**/api/shop/cart.php',
        async (route) => {
          const response = await route.fetch();
          const json = await response.json();
          json.message = json.errors.quantity = 'Chỉ còn 3 sản phẩm.';
          await route.fulfill({ response, json });
        },
        { times: 1 },
      );
      await change(4, 3);
      await expect(button('Đặt hàng')).toBeDisabled();
      await expect(row.getByRole('alert')).toHaveText('Chỉ còn 2 sản phẩm.');
      await button('−').click();
      await expect(input).toHaveValue('2');
      await expect(button('+')).toBeDisabled();
      await expect(button('Đặt hàng')).toBeEnabled();
    } finally {
      await stock(product.quantity, 2);
    }
    await admin('admin/categories.php', { ...category, visible_flag: 0 });
    try {
      await button('Đặt hàng').click();
      await expect(row).toContainText('Sản phẩm đã ẩn');
      await expect(button('Đặt hàng')).toBeDisabled();
    } finally {
      await admin('admin/categories.php', category);
    }
    for (const confirm of [false, true]) {
      let message;
      p.once('dialog', async (dialog) => {
        message = dialog.message();
        await (confirm ? dialog.accept() : dialog.dismiss());
      });
      await button('Xóa').click();
      expect(message).toBe('Bạn có chắc chắn muốn xóa ' + product.name + ' khỏi giỏ hàng?');
      if (confirm) await expect(p.getByText('Giỏ hàng chưa có sản phẩm.')).toBeVisible();
      expect(await count(buyer)).toBe(confirm ? 0 : 2);
      expect(await count(other)).toBe(1);
    }
  } finally {
    await cart(buyer, 'delete');
    await cart(other, 'delete');
  }
});
