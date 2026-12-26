import { test, expect } from '@playwright/test';
import process from 'node:process';

const mail = process.env.MAIL_URL || 'http://127.0.0.1:8025';
const adminPath = '/api/admin/order.php';
const buyerPath = '/api/shop/order_cancel.php';

async function get(request, path) {
  const r = await request.get(path, { maxRedirects: 0 });
  expect(r.status()).toBe(200);
  return (await r.json()).data;
}

async function post(request, path, data, status = 200) {
  const { csrf } = await get(request, '/api/session.php');
  const r = await request.post(path, {
    data,
    headers: { 'X-CSRF-Token': csrf },
    maxRedirects: 0,
  });
  expect(r.status(), path).toBe(status);
  return r.json();
}

async function mailbox(path = 'messages?limit=100') {
  const r = await fetch(mail + '/api/v1/' + path, {
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  expect(r.ok).toBe(true);
  return r.json();
}

async function createOrder({ page, baseURL }, admin) {
  expect(process.env.TEST_DB).toBe('isolated');
  for (const url of [baseURL, mail]) expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  const { request } = page;
  const marker = await request.get('/api/session.php', { maxRedirects: 0 });
  expect(marker.headers()['x-winter-test']).toBe('isolated');
  expect(Array.isArray((await mailbox()).messages)).toBe(true);
  await post(request, '/api/login.php', { login: 'user1@example.test', password: 'User123!' });
  expect((await get(request, '/api/shop/cart.php')).count).toBe(0);
  await post(request, '/api/shop/cart.php', { action: 'add', product_id: 14, quantity: 1 });
  const shipping = { receiver_name: 'QA', phone: '0900000000', address: 'QA No09 No18' };
  const checkout = '/api/shop/checkout.php';
  const {
    data: { version },
  } = await post(request, checkout, { ...shipping, preview: true });
  const {
    data: { id, mail_sent },
  } = await post(request, checkout, { ...shipping, version });
  expect(mail_sent).toBe(true);
  if (admin) await post(request, '/api/login.php', { login: 'admin001', password: 'Admin123!' });
  const detail = () => get(request, (admin ? adminPath : '/api/shop/orders.php') + '?id=' + id);
  return { id, detail };
}

for (const admin of [true, false]) {
  const screen = admin ? 'No09' : 'No18';
  const path = admin ? adminPath : buyerPath;
  const field = admin ? 'cancel_reason' : 'reason_detail';

  test(screen + ' · ký tự ngoài BMP, giới hạn 255 và chỉ hủy một lần', async ({ page, baseURL }) => {
    const { id, detail } = await createOrder({ page, baseURL }, admin);
    const before = await detail();
    const count = (await mailbox()).total;
    const valid = '🧣'.repeat(255);
    const invalid = valid + '🧣';
    const rejected = await post(
      page.request,
      path,
      admin
        ? { id, action: 'cancel', status: 1, cancel_reason: invalid }
        : { id, cancel_reason: 'Khác', reason_detail: invalid },
      422,
    );
    const message = 'Lý do hủy không được vượt quá 255 ký tự.';
    expect(rejected.errors[field]).toBe(message);
    const posts = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith(path)) posts.push(r.postDataJSON()[field]);
    });
    await page.goto((admin ? '/#/admin/orders' : '/#/orders') + '?id=' + id);
    await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
    const dialog = page.getByRole('dialog');
    if (!admin) await dialog.getByRole('combobox').selectOption({ label: 'Khác' });
    const input = dialog.getByRole('textbox');
    const submit = dialog.getByRole('button', { name: 'Xác nhận hủy' });
    await input.fill('🧣'.repeat(128));
    await expect(input).toHaveValue('🧣'.repeat(128));
    await input.fill(valid);
    await input.press('End');
    await page.keyboard.insertText('🧣');
    await expect(input).toHaveValue(invalid);
    await expect(dialog.getByRole('alert')).toHaveText(message);
    await submit.click();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(posts).toHaveLength(0);
    expect(await detail()).toEqual(before);
    expect((await mailbox()).total).toBe(count);
    await input.fill('\u3000' + valid + '\u200b');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await submit.evaluate((el) => {
      el.click();
      el.click();
    });
    await expect(page.locator('.status')).toHaveText('Đã hủy');
    expect(posts).toEqual([valid]);
    const after = await detail();
    expect(after.cancel_reason).toBe(valid);
    expect(after.history.at(-1).note).toBe(valid);
    expect(after.history.map((h) => h.to_status)).toEqual([1, 9]);
    expect(after.items[0].stock).toBe(before.items[0].stock + 1);
    const inbox = await mailbox();
    expect(inbox.total).toBe(count + 1);
    const messageId = inbox.messages.find(
      (m) => m.Subject === '[Mini Shop] Đơn ' + before.order_code + ' đã hủy',
    )?.ID;
    expect(messageId).toBeTruthy();
    expect((await mailbox('message/' + encodeURIComponent(messageId))).Text).toContain(valid);
  });

  test(screen + ' · API kiểm lý do trước khi hủy, hoàn kho và gửi thư', async ({ page, baseURL }) => {
    const { id, detail } = await createOrder({ page, baseURL }, admin);
    const before = await detail();
    expect(before.status).toBe(1);
    const count = (await mailbox()).total;
    const cancel = (value, status) =>
      post(
        page.request,
        path,
        admin
          ? { id, action: 'cancel', status: 1, cancel_reason: value }
          : { id, cancel_reason: 'Khác', reason_detail: value },
        status,
      );
    const valid = 'Đổi  ý ' + 'đ'.repeat(248);
    expect([...valid]).toHaveLength(255);
    for (const value of [
      '\u3000',
      '',
      '   ',
      '\u00a0',
      '\u0085',
      '\ufeff',
      '\u200b',
      '\0',
      ' \t\u00a0\u2007\u2028\u3000\n',
      null,
      [],
      42,
      undefined,
      valid + 'đ',
    ]) {
      const { errors } = await cancel(value, 422);
      expect(Object.keys(errors)).toEqual([field]);
    }
    expect(await detail()).toEqual(before);
    expect((await mailbox()).total).toBe(count);
    const { data } = await cancel('\u3000\u00a0' + valid + '\u202f\t', 200);
    expect(data).toMatchObject({ status: 9, mail_sent: true });
    await cancel(valid, 409);
    const after = await detail();
    expect(after.cancel_reason).toBe(valid);
    expect(after.cancelled_by).toBe(admin ? 2 : 1);
    expect(after.items[0].stock).toBe(before.items[0].stock + 1);
    expect(after.history.map((h) => h.to_status)).toEqual([1, 9]);
    expect(after.history.at(-1).note).toBe(valid);
    const inbox = await mailbox();
    expect(inbox.total).toBe(count + 1);
    const messages = inbox.messages.filter(
      (m) => m.Subject === '[Mini Shop] Đơn ' + before.order_code + ' đã hủy',
    );
    expect(messages).toHaveLength(1);
    expect((await mailbox('message/' + encodeURIComponent(messages[0].ID))).Text).toContain(valid);
  });

  test(
    screen + ' · sửa lý do trống ngay trong hộp thoại trước khi xác nhận',
    async ({ page, baseURL }) => {
      const { id, detail } = await createOrder({ page, baseURL }, admin);
      if (admin) await post(page.request, adminPath, { id, status: 1, action: 'next' });
      const before = await detail();
      expect(before.status).toBe(admin ? 2 : 1);
      const posts = [];
      page.on('request', (r) => {
        if (r.method() === 'POST' && r.url().endsWith(path)) posts.push(r.postDataJSON());
      });
      await page.goto((admin ? '/#/admin/orders' : '/#/orders') + '?id=' + id);
      const cancelButton = page.getByRole('button', { name: 'Hủy đơn', exact: true });
      await cancelButton.click();
      const dialog = page.getByRole('dialog');
      if (!admin) await dialog.getByRole('combobox').selectOption({ label: 'Khác' });
      const input = dialog.getByRole('textbox');
      const submit = dialog.getByRole('button', { name: 'Xác nhận hủy' });
      await input.fill('\u00a0\u3000\t');
      await submit.click();
      await expect(dialog.getByRole('alert')).toContainText('lý do hủy');
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await input.fill('\u0085\u200b');
      await submit.click();
      await expect(dialog.getByRole('alert')).toContainText('lý do hủy');
      expect(posts).toHaveLength(0);
      expect(await detail()).toEqual(before);
      const delayed = Promise.withResolvers();
      await page.route(
        '**' + path,
        async (route) => {
          if (route.request().postDataJSON()[field] === 'Phản hồi chậm') await delayed.promise;
          await route.fulfill({
            status: 422,
            json: { success: false, errors: { [field]: 'Kiểm tra lại lý do.' } },
          });
        },
        { times: 2 },
      );
      await input.fill('Đổi ý');
      await submit.click();
      await expect(dialog.getByRole('alert')).toHaveText('Kiểm tra lại lý do.');
      await expect(input).toHaveValue('Đổi ý');
      await input.fill('Phản hồi chậm');
      await submit.click();
      await expect(submit).toBeDisabled();
      await expect(input).toBeDisabled();
      if (!admin) await expect(dialog.getByRole('combobox')).toBeDisabled();
      await dialog.getByRole('button', { name: 'Quay lại' }).click();
      delayed.resolve();
      await cancelButton.click();
      await expect(dialog.getByRole('alert')).toHaveCount(0);
      if (!admin) await dialog.getByRole('combobox').selectOption({ label: 'Khác' });
      await input.fill('\u3000Đổi  địa chỉ\u00a0');
      await submit.click();
      await expect(page.locator('.status')).toHaveText('Đã hủy');
      expect(posts).toHaveLength(3);
      expect(posts[2][field]).toBe('Đổi  địa chỉ');
      expect((await detail()).cancel_reason).toBe('Đổi  địa chỉ');
    },
  );
}

test('No18 · đổi sang lý do có sẵn không gửi nháp đã ẩn', async ({ page, baseURL }) => {
  const { id, detail } = await createOrder({ page, baseURL }, false);
  const before = await detail();
  await page.goto('/#/orders?id=' + id);
  await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  const d = page.getByRole('dialog');
  const choice = d.getByRole('combobox');
  await choice.selectOption({ label: 'Khác' });
  await d.getByRole('textbox').fill('🧣'.repeat(256));
  await expect(d.getByRole('alert')).toBeVisible();
  await choice.selectOption({ label: 'Đặt nhầm' });
  await expect(d.getByRole('alert')).toHaveCount(0);
  const sent = page.waitForRequest('**' + buyerPath);
  await d.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await expect(page.locator('.status')).toHaveText('Đã hủy');
  const after = await detail();
  expect(after.items[0].stock).toBe(before.items[0].stock + 1);
  expect(after.history.map((h) => h.to_status)).toEqual([1, 9]);
  expect(after.history.at(-1).note).toBe('Đặt nhầm');
  expect((await sent).postData()).not.toContain('🧣');
});
