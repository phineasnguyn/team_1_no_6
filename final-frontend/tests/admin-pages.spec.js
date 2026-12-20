import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

for (const [screen, label, search] of [
  ['products', 'Tên hoặc mô tả', 'Tìm'],
  ['orders', 'Tìm đơn', 'Tìm đơn'],
  ['users', 'Email hoặc tên', 'Tìm kiếm'],
]) {
  test(screen + ' đổi điều kiện, STT, 10/20 và rỗng', async ({ page: p }) => {
    await login(p);
    if (screen === 'users' || screen === 'orders')
      await p.route(screen === 'orders' ? '**/admin/order.php*' : '**/admin/users.php*', (route) => {
        const q = new URL(route.request().url()).searchParams;
        const page = Number(q.get('page')),
          per_page = Number(q.get('per_page'));
        const total =
          q.get('q') === (screen === 'orders' ? 'OD-QA-11' : 'user1@example.test')
            ? 1
            : q.get('q')
              ? 0
              : screen === 'orders'
                ? 32
                : 18;
        const items = Array.from(
          { length: Math.max(0, Math.min(per_page, total - (page - 1) * per_page)) },
          (_, i) => ({
            id: i + 1,
            order_code: q.get('q') || 'OD-QA-' + ((page - 1) * per_page + i + 1),
            name: 'QA',
            email: 'user' + (i + 1) + '@example.test',
            created: '2026-12-01',
            status: 1,
          }),
        );
        return route.fulfill({
          json: {
            success: true,
            data: {
              items,
              pagination: {
                page,
                per_page,
                total_pages: Math.max(1, Math.ceil(total / per_page)),
                total,
              },
            },
          },
        });
      });
    await p.goto('/#/admin/' + screen);
    const input = p.getByLabel(label, { exact: true });
    if (screen === 'orders') {
      await p.getByLabel('Mới đặt').uncheck();
      await p.getByLabel('Đang giao').uncheck();
      await button(p, search).click();
      await button(p, 'Sau').click();
      await expect(p.locator('.pager span')).toContainText('2 /');
    }
    const term =
      screen === 'orders'
        ? await p.locator('tbody tr a').first().innerText()
        : screen === 'products'
          ? 'Ivory'
          : 'user1@example.test';
    await input.fill(term);
    await button(p, 'Sau').click();
    await expect(p.locator('.pager span')).toHaveText('1 / 1');
    await expect(p.locator('tbody tr')).toHaveCount(1);
    await input.fill('');
    await button(p, search).click();
    await expect(p.locator('tbody tr')).toHaveCount(10);
    await button(p, 'Sau').click();
    await expect(p.locator('.pager span')).toContainText('2 /');
    if (screen === 'products') {
      await expect(p.getByRole('columnheader', { name: 'STT' })).toBeVisible();
      await expect(p.locator('tbody tr').first().locator('td').first()).toHaveText('11');
      await expect(p.locator('tbody tr').first()).toContainText(/\d{4}-\d\d-\d\d \d\d:\d\d(?!:)/);
    }
    await p.getByLabel('Số dòng mỗi trang').selectOption('20');
    await expect(p.locator('.pager span')).toContainText('1 /');
    await input.fill('qa-not-present-98765');
    await button(p, search).click();
    await expect(p.locator('tbody tr')).toHaveCount(0);
    await expect(p.locator('.pager span')).toHaveText('1 / 1');
  });
}
test('Xóa cuối trang, tải bù một lần và bỏ qua kết quả chậm', async ({ page: p }) => {
  await login(p);
  let total = 21;
  const queries = [];
  const held = Promise.withResolvers(),
    release = Promise.withResolvers();
  await p.route('**/admin/users.php*', async (route) => {
    const req = route.request();
    if (req.method() === 'POST') {
      total--;
      return route.fulfill({ json: { success: true } });
    }
    const q = new URL(req.url()).searchParams;
    const page = Number(q.get('page')),
      name = q.get('q') || 'row';
    queries.push(page);
    if (name === 'old') {
      held.resolve();
      await release.promise;
    }
    const items = Array.from({ length: Math.max(0, Math.min(10, total - (page - 1) * 10)) }, (_, i) => ({
      id: i + 1,
      name,
      email: name + '@example.test',
      created: '2026-12-01',
      status: 1,
    }));
    return route.fulfill({
      json: {
        success: true,
        data: { items, pagination: { page, per_page: 10, total_pages: Math.ceil(total / 10), total } },
      },
    });
  });
  await p.goto('/#/admin/users');
  for (const page of [2, 3]) {
    await button(p, 'Sau').click();
    await expect(p.locator('.pager span')).toHaveText(page + ' / 3');
  }
  p.once('dialog', (d) => d.accept());
  await button(p, 'Xóa').click();
  await expect(p.locator('.pager span')).toHaveText('2 / 2');
  expect(queries).toEqual([1, 2, 3, 3, 2]);
  const input = p.getByLabel('Email hoặc tên');
  await input.fill('old');
  await button(p, 'Tìm kiếm').click();
  await held.promise;
  await input.fill('new');
  await button(p, 'Tìm kiếm').click();
  await expect(p.locator('tbody tr').first()).toContainText('new');
  const old = p.waitForResponse((r) => r.url().includes('q=old'));
  release.resolve();
  await (await old).finished();
  await expect(p.locator('tbody tr').first()).toContainText('new');
});

for (const [screen, api, label, search] of [
  ['products', 'products', 'Tên hoặc mô tả', 'Tìm'],
  ['users', 'users', 'Email hoặc tên', 'Tìm kiếm'],
]) {
  test(screen + ' xóa chậm không ghi đè lỗi tìm kiếm mới', async ({ page: p }) => {
    await login(p);
    const started = Promise.withResolvers(),
      release = Promise.withResolvers();
    await p.route('**/admin/' + api + '.php*', async (r) => {
      if (r.request().method() === 'POST') {
        started.resolve();
        await release.promise;
        return r.fulfill({ json: { success: true } });
      }
      if (r.request().url().includes('q=error'))
        return r.fulfill({ status: 500, json: { success: false, message: 'Lỗi tìm kiếm QA' } });
      await r.continue();
    });
    await p.goto('/#/admin/' + screen);
    p.once('dialog', (d) => d.accept());
    await button(p, 'Xóa').first().click();
    await started.promise;
    await p.getByLabel(label, { exact: true }).fill('error');
    await button(p, search).click();
    await expect(p.locator('.error')).toHaveText('Lỗi tìm kiếm QA');
    release.resolve();
    await expect(p.getByRole('status')).toBeVisible();
    await expect(p.locator('.error')).toHaveText('Lỗi tìm kiếm QA');
    await expect(p.locator('tbody tr')).toHaveCount(0);
  });
}
