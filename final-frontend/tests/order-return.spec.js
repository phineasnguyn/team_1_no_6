import { test, expect } from '@playwright/test';
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function login(p, admin = true) {
  await p.goto('/#/login');
  await p.locator('[autocomplete=username]').fill(admin ? 'admin001' : 'user1@example.test');
  await p.locator('[autocomplete=current-password]').fill(admin ? 'Admin123!' : 'User123!');
  await button(p, 'Đăng nhập').click();
  await expect(p.locator('h1')).toHaveText('Xin chào');
}

async function fixture(p, conflict = false) {
  await login(p, false);
  const order = (id, status) => ({
    id,
    status,
    order_code: 'TEST-' + id,
    created: '2026-12-01',
    items: [],
    history: [],
    total_amount: 1000,
  });
  const writes = [];
  let current = 1;
  await p.route('**/shop/order_cancel.php', (r) => {
    writes.push(r.request().postDataJSON());
    current = conflict ? 2 : 9;
    return r.fulfill(
      conflict
        ? {
            status: 409,
            json: { success: false, message: 'Đơn hàng đã được cửa hàng xử lý, không thể hủy.' },
          }
        : { json: { success: true, data: { status: 9, mail_sent: true } } },
    );
  });
  await p.route('**/shop/orders.php*', (r) => {
    const q = new URL(r.request().url()).searchParams;
    const id = Number(q.get('id'));
    const page = Number(q.get('page')),
      per_page = Number(q.get('per_page'));
    const rows = Array.from({ length: 21 }, (_, i) => order(i + 1, i === 20 ? current : 1)).filter(
      (o) => q.get('status') === 'all' || String(o.status) === q.get('status'),
    );
    return r.fulfill({
      json: {
        success: true,
        data: id
          ? order(id, current)
          : {
              items: rows.slice((page - 1) * per_page, page * per_page),
              pagination: {
                page,
                per_page,
                total: rows.length,
                total_pages: Math.ceil(rows.length / per_page),
              },
              amount: rows.length * 1000,
            },
      },
    });
  });
  await p.goto('/#/orders');
  return writes;
}
for (const conflict of [false, true]) {
  test(
    'Hủy từ danh sách lọc ở trang cuối ' + (conflict ? 'khi đã giao' : 'với lý do Khác'),
    async ({ page: p }) => {
      const writes = await fixture(p, conflict);
      await p.getByLabel('Trạng thái').selectOption('1');
      await p.getByLabel('Số dòng mỗi trang').selectOption('20');
      await expect(p.locator('.pager span')).toHaveText('1 / 2');
      await button(p, 'Sau').click();
      await expect(p.locator('.pager span')).toHaveText('2 / 2');
      await button(p, 'Hủy đơn').click();
      await p.locator('dialog select').selectOption({ label: 'Khác' });
      await p.locator('dialog textarea').fill('đ'.repeat(256));
      await expect(p.locator('dialog textarea')).toHaveValue('đ'.repeat(256));
      await button(p, 'Xác nhận hủy').click();
      await expect(p.locator('dialog [role=alert]')).toHaveText(
        'Lý do hủy không được vượt quá 255 ký tự.',
      );
      expect(writes).toHaveLength(0);
      await p.locator('dialog textarea').fill('đ'.repeat(255));
      await expect(p.locator('dialog textarea')).toHaveValue('đ'.repeat(255));
      await button(p, 'Xác nhận hủy').click();
      await expect(p).toHaveURL(/#\/orders$/);
      await expect(p.locator('.pager span')).toHaveText('1 / 1');
      await expect(p.getByLabel('Trạng thái')).toHaveValue('1');
      await expect(p.getByLabel('Số dòng mỗi trang')).toHaveValue('20');
      await expect(p.locator('tbody tr')).toHaveCount(20);
      await expect(p.locator('tbody')).not.toContainText('TEST-21');
      expect(writes).toHaveLength(1);
      expect(writes[0]).toMatchObject({ id: 21, cancel_reason: 'Khác', reason_detail: 'đ'.repeat(255) });
      if (conflict) await expect(p.getByRole('status')).toContainText('đã được cửa hàng xử lý');
    },
  );
}
test('Tất cả giữ đúng trang và cập nhật dòng đã hủy', async ({ page: p }) => {
  await fixture(p);
  for (let i = 2; i <= 3; i++) {
    await button(p, 'Sau').click();
    await expect(p.locator('.pager span')).toHaveText(i + ' / 3');
  }
  await button(p, 'Hủy đơn').click();
  await p.locator('dialog select').selectOption({ label: 'Đặt nhầm' });
  await button(p, 'Xác nhận hủy').click();
  await expect(p.locator('tbody .status')).toHaveText('Đã hủy');
  await expect(p.locator('.pager span')).toHaveText('3 / 3');
  await expect(button(p, 'Hủy đơn')).toHaveCount(0);
});
test('Đóng hộp từ danh sách rồi hủy từ chi tiết giữ nguyên chi tiết', async ({ page: p }) => {
  await fixture(p);
  await button(p, 'Hủy đơn').first().click();
  await button(p, 'Quay lại').click();
  await button(p, 'Hủy đơn').click();
  await p.locator('dialog select').selectOption({ label: 'Đặt nhầm' });
  await button(p, 'Xác nhận hủy').click();
  await expect(p.locator('.status')).toHaveText('Đã hủy');
  await expect(p).toHaveURL(/#\/orders\?id=1$/);
});
test('Đơn vừa chuyển sang đang giao trước khi mở hộp', async ({ page: p }) => {
  const writes = await fixture(p);
  await p.route('**/shop/orders.php?id=1', (r) =>
    r.fulfill({
      json: { success: true, data: { id: 1, status: 2, history: [], items: [], order_code: 'TEST-1' } },
    }),
  );
  await button(p, 'Hủy đơn').first().click();
  await expect(p.getByRole('status')).toContainText('đã được cửa hàng xử lý');
  await expect(p).toHaveURL(/#\/orders$/);
  await expect(p.locator('dialog')).toHaveCount(0);
  expect(writes).toHaveLength(0);
});
